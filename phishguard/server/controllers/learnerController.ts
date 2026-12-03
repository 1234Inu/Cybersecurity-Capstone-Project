import type { Response } from 'express';
import { z } from 'zod';
import { getDb } from '../db/database.ts';
import type { AuthenticatedRequest } from '../middleware/auth.ts';
import { getLearnerProgressSummary } from '../services/analyticsService.ts';
import {
  classifyLearnerCampaignOutcome,
  isInboxDecisionLocked,
} from '../../src/utils/learnerCampaigns.ts';

const quizSubmitSchema = z.object({
  selected_option: z.number().int().min(0).max(3),
});

function getOwnedRecipient(recipientId: number, userId: number) {
  const db = getDb();
  return db
    .prepare(
      `SELECT
         cr.*,
         c.title AS campaign_title,
         c.status AS campaign_status,
         t.id AS template_id,
         t.title AS template_title,
         t.template_type,
         t.category,
         t.difficulty,
         t.scenario,
         t.sender_name,
         t.sender_address,
         t.email_subject,
         t.email_body,
         t.has_link,
         t.has_attachment,
         t.collects_credentials,
         t.red_flags,
         t.teachable_content,
         t.correct_action
       FROM campaign_recipients cr
       JOIN campaigns c ON c.id = cr.campaign_id
       JOIN phishing_templates t ON t.id = c.template_id
       WHERE cr.id = ? AND cr.user_id = ?`
    )
    .get(recipientId, userId) as Record<string, unknown> | undefined;
}

export function getDashboard(req: AuthenticatedRequest, res: Response): void {
  const progress = getLearnerProgressSummary(req.user!.id);
  res.json(progress);
}

export function getInbox(req: AuthenticatedRequest, res: Response): void {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT
         cr.id AS recipient_id,
         cr.campaign_id,
         cr.delivery_status,
         cr.delivered_at,
         cr.first_opened_at,
         cr.first_clicked_at,
         cr.reported_at,
         cr.marked_safe_at,
         cr.lesson_completed_at,
         cr.current_state,
         c.title AS campaign_title,
         t.template_type,
         t.category,
         t.difficulty,
         t.sender_name,
         t.sender_address,
         t.email_subject,
         t.email_body,
         t.has_link,
         t.has_attachment,
         t.collects_credentials
       FROM campaign_recipients cr
       JOIN campaigns c ON c.id = cr.campaign_id
       JOIN phishing_templates t ON t.id = c.template_id
       WHERE cr.user_id = ? AND cr.delivery_status = 'delivered' AND cr.is_deleted = 0
       ORDER BY COALESCE(cr.delivered_at, cr.created_at) DESC, cr.id DESC`
    )
    .all(req.user!.id) as Array<Record<string, unknown>>;

  const emails = rows.map((row) => ({
    ...row,
    is_unread: row.first_opened_at === null,
    preview: String(row.email_body || '').replace(/\s+/g, ' ').slice(0, 120) + '…',
  }));

  res.json({ emails });
}

export function getInboxItem(req: AuthenticatedRequest, res: Response): void {
  const recipientId = Number(req.params.recipientId);
  const item = getOwnedRecipient(recipientId, req.user!.id);
  if (!item) {
    res.status(404).json({ error: 'Simulated email not found in your inbox' });
    return;
  }

  const db = getDb();
  const quiz = db
    .prepare(
      `SELECT id, question_text, options, correct_option_index, explanation
       FROM quiz_questions WHERE template_id = ?`
    )
    .get(Number(item.template_id)) as
    | {
        id: number;
        question_text: string;
        options: string;
        correct_option_index: number;
        explanation: string;
      }
    | undefined;

  const existingResponse = quiz
    ? (db
        .prepare(
          `SELECT selected_option, is_correct, answered_at
           FROM quiz_responses WHERE recipient_id = ? AND question_id = ?`
        )
        .get(recipientId, quiz.id) as
        | { selected_option: number; is_correct: number; answered_at: string }
        | undefined)
    : undefined;

  res.json({
    email: {
      ...item,
      red_flags: JSON.parse(String(item.red_flags || '[]')),
    },
    quiz: quiz
      ? {
          id: quiz.id,
          question_text: quiz.question_text,
          options: JSON.parse(quiz.options),
          ...(existingResponse
            ? {
                answered: true,
                selected_option: existingResponse.selected_option,
                is_correct: existingResponse.is_correct === 1,
                correct_option_index: quiz.correct_option_index,
                explanation: quiz.explanation,
                answered_at: existingResponse.answered_at,
              }
            : { answered: false }),
        }
      : null,
  });
}

export function openEmail(req: AuthenticatedRequest, res: Response): void {
  const recipientId = Number(req.params.recipientId);
  const item = getOwnedRecipient(recipientId, req.user!.id);
  if (!item) {
    res.status(404).json({ error: 'Simulated email not found' });
    return;
  }

  const db = getDb();
  const nowIso = new Date().toISOString();

  if (!item.first_opened_at) {
    const nextState =
      item.current_state === 'delivered' ? 'opened' : String(item.current_state);
    db.prepare(
      `UPDATE campaign_recipients
       SET first_opened_at = ?, current_state = ?
       WHERE id = ?`
    ).run(nowIso, nextState, recipientId);

    db.prepare(
      `INSERT INTO interaction_events (recipient_id, event_type, event_time, metadata)
       VALUES (?, 'email_opened', ?, ?)`
    ).run(recipientId, nowIso, JSON.stringify({ simulated: true }));
  }

  const updated = getOwnedRecipient(recipientId, req.user!.id);
  res.json({ recipient: updated });
}

export function clickLink(req: AuthenticatedRequest, res: Response): void {
  const recipientId = Number(req.params.recipientId);
  const item = getOwnedRecipient(recipientId, req.user!.id);
  if (!item) {
    res.status(404).json({ error: 'Simulated email not found' });
    return;
  }

  if (item.reported_at || item.marked_safe_at) {
    res.status(409).json({
      error: 'This task is already completed and locked. You cannot change your response.',
    });
    return;
  }

  const db = getDb();
  const nowIso = new Date().toISOString();

  db.transaction(() => {
    if (!item.first_opened_at) {
      db.prepare(
        `UPDATE campaign_recipients SET first_opened_at = ? WHERE id = ?`
      ).run(nowIso, recipientId);
      db.prepare(
        `INSERT INTO interaction_events (recipient_id, event_type, event_time, metadata)
         VALUES (?, 'email_opened', ?, ?)`
      ).run(recipientId, nowIso, JSON.stringify({ auto_opened_on_click: true }));
    }

    if (!item.first_clicked_at || !item.lesson_completed_at) {
      db.prepare(
        `UPDATE campaign_recipients
         SET first_clicked_at = COALESCE(first_clicked_at, ?),
             lesson_completed_at = COALESCE(lesson_completed_at, ?),
             current_state = 'lesson_completed'
         WHERE id = ?`
      ).run(nowIso, nowIso, recipientId);
    }

    if (!item.first_clicked_at) {
      db.prepare(
        `INSERT INTO interaction_events (recipient_id, event_type, event_time, metadata)
         VALUES (?, 'link_clicked', ?, ?)`
      ).run(recipientId, nowIso, JSON.stringify({ simulated: true }));

      if (Number(item.collects_credentials) === 1) {
        db.prepare(
          `INSERT INTO interaction_events (recipient_id, event_type, event_time, metadata)
           VALUES (?, 'credential_form_opened', ?, ?)`
        ).run(
          recipientId,
          nowIso,
          JSON.stringify({ simulated: true, collected_real_data: false })
        );
      }

      db.prepare(
        `INSERT INTO interaction_events (recipient_id, event_type, event_time, metadata)
         VALUES (?, 'lesson_viewed', ?, ?)`
      ).run(recipientId, nowIso, JSON.stringify({ trigger: 'link_clicked' }));
    }

    if (!item.lesson_completed_at) {
      db.prepare(
        `INSERT INTO interaction_events (recipient_id, event_type, event_time, metadata)
         VALUES (?, 'lesson_completed', ?, ?)`
      ).run(recipientId, nowIso, JSON.stringify({ trigger: 'link_clicked' }));
    }
  })();

  res.json({
    redirectTo: `/simulation/teachable/${recipientId}`,
    message: 'Simulated phishing link recorded. Task marked complete.',
  });
}

export function openAttachment(req: AuthenticatedRequest, res: Response): void {
  const recipientId = Number(req.params.recipientId);
  const item = getOwnedRecipient(recipientId, req.user!.id);
  if (!item) {
    res.status(404).json({ error: 'Simulated email not found' });
    return;
  }

  if (item.reported_at || item.marked_safe_at) {
    res.status(409).json({
      error: 'This task is already completed and locked. You cannot change your response.',
    });
    return;
  }

  const db = getDb();
  const nowIso = new Date().toISOString();

  db.transaction(() => {
    if (!item.first_opened_at) {
      db.prepare(`UPDATE campaign_recipients SET first_opened_at = ? WHERE id = ?`).run(
        nowIso,
        recipientId
      );
    }
    if (!item.first_clicked_at || !item.lesson_completed_at) {
      db.prepare(
        `UPDATE campaign_recipients
         SET first_clicked_at = COALESCE(first_clicked_at, ?),
             lesson_completed_at = COALESCE(lesson_completed_at, ?),
             current_state = 'lesson_completed'
         WHERE id = ?`
      ).run(nowIso, nowIso, recipientId);
    }
    if (!item.first_clicked_at) {
      db.prepare(
        `INSERT INTO interaction_events (recipient_id, event_type, event_time, metadata)
         VALUES (?, 'attachment_opened', ?, ?)`
      ).run(recipientId, nowIso, JSON.stringify({ simulated: true }));
      db.prepare(
        `INSERT INTO interaction_events (recipient_id, event_type, event_time, metadata)
         VALUES (?, 'lesson_viewed', ?, ?)`
      ).run(recipientId, nowIso, JSON.stringify({ trigger: 'attachment_opened' }));
    }
    if (!item.lesson_completed_at) {
      db.prepare(
        `INSERT INTO interaction_events (recipient_id, event_type, event_time, metadata)
         VALUES (?, 'lesson_completed', ?, ?)`
      ).run(recipientId, nowIso, JSON.stringify({ trigger: 'attachment_opened' }));
    }
  })();

  res.json({
    redirectTo: `/simulation/teachable/${recipientId}`,
    message: 'Simulated attachment interaction recorded. Task marked complete.',
  });
}

const reportPhishingSchema = z.object({
  selected_option: z.number().int().min(0).max(3).optional(),
});

export function reportPhishing(req: AuthenticatedRequest, res: Response): void {
  const recipientId = Number(req.params.recipientId);
  const parsed = reportPhishingSchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    res.status(400).json({ error: 'Please select a valid quiz answer option' });
    return;
  }

  const item = getOwnedRecipient(recipientId, req.user!.id);
  if (!item) {
    res.status(404).json({ error: 'Simulated email not found' });
    return;
  }

  if (
    isInboxDecisionLocked({
      first_clicked_at: item.first_clicked_at as string | null,
      reported_at: item.reported_at as string | null,
      marked_safe_at: item.marked_safe_at as string | null,
      lesson_completed_at: item.lesson_completed_at as string | null,
    })
  ) {
    res.status(409).json({
      error: 'This task is already completed and locked. You cannot change your response.',
    });
    return;
  }

  const db = getDb();
  const quiz = db
    .prepare(
      `SELECT id, question_text, options, correct_option_index, explanation
       FROM quiz_questions WHERE template_id = ?`
    )
    .get(Number(item.template_id)) as
    | {
        id: number;
        question_text: string;
        options: string;
        correct_option_index: number;
        explanation: string;
      }
    | undefined;

  const existingResponse = quiz
    ? (db
        .prepare(
          `SELECT selected_option, is_correct
           FROM quiz_responses WHERE recipient_id = ? AND question_id = ?`
        )
        .get(recipientId, quiz.id) as
        | { selected_option: number; is_correct: number }
        | undefined)
    : undefined;

  const { selected_option } = parsed.data;

  if (quiz && selected_option === undefined && !existingResponse) {
    res.status(400).json({
      error: 'Please select an answer in the Quick Micro-Quiz before submitting your report.',
    });
    return;
  }

  const nowIso = new Date().toISOString();
  const reportedBeforeClick = item.first_clicked_at === null;
  const resolvedOption =
    selected_option !== undefined ? selected_option : existingResponse?.selected_option;
  const isCorrect =
    quiz && resolvedOption !== undefined
      ? resolvedOption === quiz.correct_option_index
        ? 1
        : 0
      : null;

  db.transaction(() => {
    if (!item.first_opened_at) {
      db.prepare(`UPDATE campaign_recipients SET first_opened_at = ? WHERE id = ?`).run(
        nowIso,
        recipientId
      );
    }

    if (quiz && selected_option !== undefined && isCorrect !== null) {
      db.prepare(
        `INSERT INTO quiz_responses (recipient_id, question_id, selected_option, is_correct, answered_at)
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(recipient_id, question_id) DO UPDATE SET
           selected_option = excluded.selected_option,
           is_correct = excluded.is_correct,
           answered_at = excluded.answered_at`
      ).run(recipientId, quiz.id, selected_option, isCorrect, nowIso);
    }

    if (!reportedBeforeClick && quiz && resolvedOption !== undefined && !item.lesson_completed_at) {
      db.prepare(
        `UPDATE campaign_recipients
         SET lesson_completed_at = COALESCE(lesson_completed_at, ?)
         WHERE id = ?`
      ).run(nowIso, recipientId);
      db.prepare(
        `INSERT INTO interaction_events (recipient_id, event_type, event_time, metadata)
         VALUES (?, 'lesson_completed', ?, ?)`
      ).run(recipientId, nowIso, JSON.stringify({ is_correct: isCorrect === 1, via_report: true }));
    }

    if (!item.reported_at) {
      const nextState =
        item.lesson_completed_at || (!reportedBeforeClick && quiz && resolvedOption !== undefined)
          ? 'lesson_completed'
          : 'reported';
      db.prepare(
        `UPDATE campaign_recipients SET reported_at = ?, current_state = ? WHERE id = ?`
      ).run(nowIso, nextState, recipientId);
      db.prepare(
        `INSERT INTO interaction_events (recipient_id, event_type, event_time, metadata)
         VALUES (?, 'reported_phishing', ?, ?)`
      ).run(
        recipientId,
        nowIso,
        JSON.stringify({
          reported_before_click: reportedBeforeClick,
          quiz_answered: Boolean(quiz && resolvedOption !== undefined),
        })
      );
    }
  })();

  const isNonPhishing = item.template_type === 'non_phishing';

  res.json({
    reportedBeforeClick,
    isNonPhishing,
    message: isNonPhishing
      ? 'Report recorded. Note: This was a legitimate Non-Phishing example—review the verification cues to spot safe messages.'
      : 'Great job — you identified this as a phishing simulation.',
    redirectTo: `/simulation/reported/${recipientId}`,
    quizResult:
      quiz && resolvedOption !== undefined
        ? {
            selected_option: resolvedOption,
            is_correct: isCorrect === 1,
            correct_option_index: quiz.correct_option_index,
            explanation: quiz.explanation,
          }
        : null,
  });
}

export function markSafe(req: AuthenticatedRequest, res: Response): void {
  const recipientId = Number(req.params.recipientId);
  const parsed = reportPhishingSchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    res.status(400).json({ error: 'Please select a valid quiz answer option' });
    return;
  }

  const item = getOwnedRecipient(recipientId, req.user!.id);
  if (!item) {
    res.status(404).json({ error: 'Simulated email not found' });
    return;
  }

  if (
    isInboxDecisionLocked({
      first_clicked_at: item.first_clicked_at as string | null,
      reported_at: item.reported_at as string | null,
      marked_safe_at: item.marked_safe_at as string | null,
      lesson_completed_at: item.lesson_completed_at as string | null,
    })
  ) {
    res.status(409).json({
      error: 'This task is already completed and locked. You cannot change your response.',
    });
    return;
  }

  const db = getDb();
  const quiz = db
    .prepare(
      `SELECT id, question_text, options, correct_option_index, explanation
       FROM quiz_questions WHERE template_id = ?`
    )
    .get(Number(item.template_id)) as
    | {
        id: number;
        question_text: string;
        options: string;
        correct_option_index: number;
        explanation: string;
      }
    | undefined;

  const existingResponse = quiz
    ? (db
        .prepare(
          `SELECT selected_option, is_correct
           FROM quiz_responses WHERE recipient_id = ? AND question_id = ?`
        )
        .get(recipientId, quiz.id) as
        | { selected_option: number; is_correct: number }
        | undefined)
    : undefined;

  const { selected_option } = parsed.data;

  if (quiz && selected_option === undefined && !existingResponse) {
    res.status(400).json({
      error: 'Please select an answer in the Quick Micro-Quiz before marking this email as safe.',
    });
    return;
  }

  const nowIso = new Date().toISOString();
  const resolvedOption =
    selected_option !== undefined ? selected_option : existingResponse?.selected_option;
  const isCorrect =
    quiz && resolvedOption !== undefined
      ? resolvedOption === quiz.correct_option_index
        ? 1
        : 0
      : null;

  db.transaction(() => {
    db.prepare(
      `UPDATE campaign_recipients
       SET first_opened_at = COALESCE(first_opened_at, ?),
           marked_safe_at = ?
       WHERE id = ?`
    ).run(nowIso, nowIso, recipientId);

    if (quiz && selected_option !== undefined && isCorrect !== null) {
      db.prepare(
        `INSERT INTO quiz_responses (recipient_id, question_id, selected_option, is_correct, answered_at)
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(recipient_id, question_id) DO UPDATE SET
           selected_option = excluded.selected_option,
           is_correct = excluded.is_correct,
           answered_at = excluded.answered_at`
      ).run(recipientId, quiz.id, selected_option, isCorrect, nowIso);
    }
  })();

  const isNonPhishing = item.template_type === 'non_phishing';

  res.json({
    isNonPhishing,
    message: isNonPhishing
      ? 'Great judgment — this was a legitimate Non-Phishing email with verified sender details and no risky credential requests.'
      : 'Marked as safe. Note: This message is actually a controlled phishing simulation — inspect the sender address and urgency cues carefully!',
    teachableUrl: `/simulation/teachable/${recipientId}`,
    quizResult:
      quiz && resolvedOption !== undefined
        ? {
            selected_option: resolvedOption,
            is_correct: isCorrect === 1,
            correct_option_index: quiz.correct_option_index,
            explanation: quiz.explanation,
          }
        : null,
  });
}

export function deleteInboxItem(req: AuthenticatedRequest, res: Response): void {
  const recipientId = Number(req.params.recipientId);
  const item = getOwnedRecipient(recipientId, req.user!.id);
  if (!item) {
    res.status(404).json({ error: 'Simulated email not found' });
    return;
  }

  const db = getDb();
  db.prepare(`UPDATE campaign_recipients SET is_deleted = 1 WHERE id = ?`).run(
    recipientId
  );
  res.json({ message: 'Email removed from inbox' });
}

export function submitQuiz(req: AuthenticatedRequest, res: Response): void {
  const recipientId = Number(req.params.recipientId);
  const parsed = quizSubmitSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please select a valid answer option' });
    return;
  }

  const item = getOwnedRecipient(recipientId, req.user!.id);
  if (!item) {
    res.status(404).json({ error: 'Simulated email not found' });
    return;
  }

  const db = getDb();
  const quiz = db
    .prepare(
      `SELECT id, question_text, options, correct_option_index, explanation
       FROM quiz_questions WHERE template_id = ?`
    )
    .get(Number(item.template_id)) as
    | {
        id: number;
        question_text: string;
        options: string;
        correct_option_index: number;
        explanation: string;
      }
    | undefined;

  if (!quiz) {
    res.status(404).json({ error: 'Quiz question not found for this simulation' });
    return;
  }

  const { selected_option } = parsed.data;
  const isCorrect = selected_option === quiz.correct_option_index ? 1 : 0;
  const nowIso = new Date().toISOString();

  db.transaction(() => {
    db.prepare(
      `INSERT INTO quiz_responses (recipient_id, question_id, selected_option, is_correct, answered_at)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(recipient_id, question_id) DO UPDATE SET
         selected_option = excluded.selected_option,
         is_correct = excluded.is_correct,
         answered_at = excluded.answered_at`
    ).run(recipientId, quiz.id, selected_option, isCorrect, nowIso);

    db.prepare(
      `UPDATE campaign_recipients
       SET lesson_completed_at = COALESCE(lesson_completed_at, ?),
           current_state = 'lesson_completed'
       WHERE id = ?`
    ).run(nowIso, recipientId);

    db.prepare(
      `INSERT INTO interaction_events (recipient_id, event_type, event_time, metadata)
       VALUES (?, 'lesson_completed', ?, ?)`
    ).run(recipientId, nowIso, JSON.stringify({ is_correct: isCorrect === 1 }));
  })();

  res.json({
    selected_option,
    is_correct: isCorrect === 1,
    correct_option_index: quiz.correct_option_index,
    explanation: quiz.explanation,
  });
}

export function getProgress(req: AuthenticatedRequest, res: Response): void {
  const progress = getLearnerProgressSummary(req.user!.id);
  res.json(progress);
}

export function getCampaignResults(req: AuthenticatedRequest, res: Response): void {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT
         cr.id AS recipient_id,
         cr.campaign_id,
         cr.delivery_status,
         cr.delivered_at,
         cr.first_opened_at,
         cr.first_clicked_at,
         cr.reported_at,
         cr.marked_safe_at,
         cr.lesson_completed_at,
         cr.current_state,
         c.title AS campaign_title,
         c.status AS campaign_status,
         t.id AS template_id,
         t.title AS template_title,
         t.template_type,
         t.category,
         t.difficulty,
         t.scenario,
         t.sender_name,
         t.sender_address,
         t.email_subject,
         t.red_flags,
         t.teachable_content,
         t.correct_action,
         q.id AS quiz_id,
         q.question_text,
         q.options,
         q.correct_option_index,
         q.explanation,
         qr.selected_option,
         qr.is_correct
       FROM campaign_recipients cr
       JOIN campaigns c ON c.id = cr.campaign_id
       JOIN phishing_templates t ON t.id = c.template_id
       LEFT JOIN quiz_questions q ON q.template_id = t.id
       LEFT JOIN quiz_responses qr ON qr.recipient_id = cr.id AND qr.question_id = q.id
       WHERE cr.user_id = ? AND cr.delivery_status = 'delivered'
       ORDER BY COALESCE(cr.lesson_completed_at, cr.reported_at, cr.first_clicked_at, cr.marked_safe_at, cr.delivered_at, cr.created_at) DESC, cr.id DESC`
    )
    .all(req.user!.id) as Array<Record<string, unknown>>;

  const campaigns = rows.map((row) => {
    const firstClicked = (row.first_clicked_at as string | null) || null;
    const reportedAt = (row.reported_at as string | null) || null;
    const markedSafeAt = (row.marked_safe_at as string | null) || null;
    const lessonCompletedAt = (row.lesson_completed_at as string | null) || null;

    const { outcome, isSubmitted } = classifyLearnerCampaignOutcome({
      first_clicked_at: firstClicked,
      reported_at: reportedAt,
      marked_safe_at: markedSafeAt,
      lesson_completed_at: lessonCompletedAt,
    });

    let redFlags: string[] = [];
    try {
      redFlags = JSON.parse(String(row.red_flags || '[]'));
    } catch {
      redFlags = [];
    }

    let quizOptions: string[] = [];
    try {
      quizOptions = row.options ? JSON.parse(String(row.options)) : [];
    } catch {
      quizOptions = [];
    }

    return {
      recipient_id: Number(row.recipient_id),
      campaign_id: Number(row.campaign_id),
      campaign_title: String(row.campaign_title || ''),
      campaign_status: String(row.campaign_status || 'active'),
      template_title: String(row.template_title || ''),
      template_type: row.template_type === 'non_phishing' ? ('non_phishing' as const) : ('phishing' as const),
      category: String(row.category || ''),
      difficulty: (row.difficulty as 'easy' | 'medium' | 'hard') || 'easy',
      scenario: String(row.scenario || ''),
      sender_name: String(row.sender_name || ''),
      sender_address: String(row.sender_address || ''),
      email_subject: String(row.email_subject || ''),
      delivered_at: (row.delivered_at as string | null) || null,
      first_opened_at: (row.first_opened_at as string | null) || null,
      first_clicked_at: firstClicked,
      reported_at: reportedAt,
      marked_safe_at: markedSafeAt,
      lesson_completed_at: lessonCompletedAt,
      current_state: String(row.current_state || 'delivered'),
      is_submitted: isSubmitted,
      outcome,
      red_flags: redFlags,
      teachable_content: String(row.teachable_content || ''),
      correct_action: String(row.correct_action || ''),
      quiz: row.quiz_id
        ? {
            question_text: String(row.question_text || ''),
            options: quizOptions,
            selected_option:
              row.selected_option !== null && row.selected_option !== undefined
                ? Number(row.selected_option)
                : null,
            correct_option_index: Number(row.correct_option_index ?? 0),
            is_correct:
              row.is_correct !== null && row.is_correct !== undefined
                ? Number(row.is_correct) === 1
                : null,
            explanation: String(row.explanation || ''),
          }
        : null,
    };
  });

  res.json({ campaigns });
}
