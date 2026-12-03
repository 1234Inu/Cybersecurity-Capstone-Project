import bcrypt from 'bcryptjs';
import type { Response } from 'express';
import { z } from 'zod';
import { getDb } from '../db/database.ts';
import type { AuthenticatedRequest } from '../middleware/auth.ts';
import {
  getCampaignAnalyticsDetail,
  getDepartmentAnalytics,
  getOverallDashboardStats,
} from '../services/analyticsService.ts';
import { launchCampaignSimulation, resolveAudienceUsers } from '../services/campaignService.ts';
import { computeMetrics } from '../utils/analytics.ts';

const createCampaignSchema = z.object({
  title: z.string().min(3, 'Campaign title must be at least 3 characters'),
  description: z.string().optional().nullable(),
  template_id: z.number().int().positive('Please select a phishing template'),
  audience_type: z.enum(['all', 'department', 'role', 'custom_list']),
  audience_filter: z
    .object({
      department: z.string().optional(),
      user_type: z.string().optional(),
      user_ids: z.array(z.number().int().positive()).optional(),
    })
    .optional()
    .nullable(),
  scheduled_at: z.string().optional().nullable(),
  deadline_at: z.string().optional().nullable(),
  status: z.enum(['draft', 'scheduled']).optional().default('draft'),
});

const updateCampaignSchema = z.object({
  title: z.string().min(3).optional(),
  description: z.string().optional().nullable(),
  status: z.enum(['draft', 'scheduled', 'active', 'completed', 'cancelled']).optional(),
  scheduled_at: z.string().optional().nullable(),
  deadline_at: z.string().optional().nullable(),
});

const templateSchema = z.object({
  title: z.string().min(3, 'Template title is required'),
  template_type: z.enum(['phishing', 'non_phishing']).optional().default('phishing'),
  category: z.string().min(2, 'Category is required'),
  difficulty: z.enum(['easy', 'medium', 'hard']),
  scenario: z.string().min(5, 'Scenario description is required'),
  sender_name: z.string().min(2, 'Sender name is required'),
  sender_address: z.string().email('Valid fictional sender email is required'),
  email_subject: z.string().min(3, 'Email subject is required'),
  email_body: z.string().min(10, 'Email body is required'),
  has_link: z.boolean().optional().default(true),
  has_attachment: z.boolean().optional().default(false),
  collects_credentials: z.boolean().optional().default(false),
  red_flags: z.array(z.string().min(3)).min(1, 'Provide at least 1 indicator or verification cue'),
  teachable_content: z.string().min(10, 'Teachable explanation is required'),
  correct_action: z.string().min(5, 'Correct action recommendation is required'),
  is_active: z.boolean().optional().default(true),
  quiz: z
    .object({
      question_text: z.string().min(5),
      options: z.array(z.string().min(1)).length(4),
      correct_option_index: z.number().int().min(0).max(3),
      explanation: z.string().min(5),
    })
    .optional(),
});

const createUserSchema = z.object({
  full_name: z.string().min(2, 'Full name is required'),
  email: z.string().email('Valid email is required'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  role: z.enum(['admin', 'learner']),
  department: z.string().optional().nullable(),
  user_type: z.enum(['student', 'faculty', 'staff', 'employee']).optional().nullable(),
  batch_or_grade: z.string().optional().nullable(),
});

const updateUserSchema = z.object({
  full_name: z.string().min(2).optional(),
  role: z.enum(['admin', 'learner']).optional(),
  department: z.string().optional().nullable(),
  user_type: z.enum(['student', 'faculty', 'staff', 'employee']).optional().nullable(),
  batch_or_grade: z.string().optional().nullable(),
  is_active: z.boolean().optional(),
  password: z.string().min(6).optional(),
});

function csvCell(val: string | number | null | undefined): string {
  const s = val === null || val === undefined ? '' : String(val);
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function getDashboard(_req: AuthenticatedRequest, res: Response): void {
  const stats = getOverallDashboardStats();
  res.json(stats);
}

export function listCampaigns(req: AuthenticatedRequest, res: Response): void {
  const db = getDb();
  const { status, template_id, department, date_from, date_to } = req.query;

  const conditions: string[] = [];
  const params: unknown[] = [];

  if (typeof status === 'string' && status && status !== 'all') {
    conditions.push('c.status = ?');
    params.push(status);
  }
  if (typeof template_id === 'string' && template_id && template_id !== 'all') {
    conditions.push('c.template_id = ?');
    params.push(Number(template_id));
  }
  if (typeof date_from === 'string' && date_from) {
    conditions.push('date(c.created_at) >= date(?)');
    params.push(date_from);
  }
  if (typeof date_to === 'string' && date_to) {
    conditions.push('date(c.created_at) <= date(?)');
    params.push(date_to);
  }
  if (typeof department === 'string' && department && department !== 'all') {
    conditions.push(`(
      EXISTS (
        SELECT 1 FROM campaign_recipients cr2
        JOIN users u2 ON u2.id = cr2.user_id
        WHERE cr2.campaign_id = c.id AND u2.department = ?
      )
      OR (c.audience_type = 'department' AND c.audience_filter LIKE ?)
    )`);
    params.push(department, `%${department}%`);
  }

  const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const rows = db
    .prepare(
      `SELECT
         c.*,
         t.title AS template_title,
         t.template_type AS template_type,
         t.category AS template_category,
         t.difficulty AS template_difficulty,
         u.full_name AS admin_name,
         COUNT(cr.id) AS recipient_count,
         SUM(CASE WHEN cr.delivery_status = 'delivered' THEN 1 ELSE 0 END) AS delivered_count,
         SUM(CASE WHEN cr.first_opened_at IS NOT NULL THEN 1 ELSE 0 END) AS opened_count,
         SUM(CASE WHEN cr.first_clicked_at IS NOT NULL THEN 1 ELSE 0 END) AS clicked_count,
         SUM(CASE WHEN cr.reported_at IS NOT NULL THEN 1 ELSE 0 END) AS reported_count,
         SUM(CASE WHEN cr.lesson_completed_at IS NOT NULL THEN 1 ELSE 0 END) AS lesson_completed_count
       FROM campaigns c
       JOIN phishing_templates t ON t.id = c.template_id
       JOIN users u ON u.id = c.admin_id
       LEFT JOIN campaign_recipients cr ON cr.campaign_id = c.id
       ${whereSql}
       GROUP BY c.id
       ORDER BY c.id DESC`
    )
    .all(...params) as Array<Record<string, unknown>>;

  const campaigns = rows.map((row) => {
    const delivered = Number(row.delivered_count || 0);
    const clicked = Number(row.clicked_count || 0);
    const reported = Number(row.reported_count || 0);
    const lessonCompleted = Number(row.lesson_completed_count || 0);
    const m = computeMetrics({
      deliveredCount: delivered,
      openedCount: Number(row.opened_count || 0),
      clickedCount: clicked,
      reportedCount: reported,
      lessonCompletedCount: lessonCompleted,
      quizTotalCount: 0,
      quizCorrectCount: 0,
    });
    return {
      ...row,
      audience_filter: row.audience_filter ? JSON.parse(String(row.audience_filter)) : null,
      click_rate: m.clickRate,
      report_rate: m.reportRate,
      lesson_completion_rate: m.lessonCompletionRate,
    };
  });

  res.json({ campaigns });
}

export function previewAudience(req: AuthenticatedRequest, res: Response): void {
  const { audience_type, audience_filter } = req.body as {
    audience_type?: 'all' | 'department' | 'role' | 'custom_list';
    audience_filter?: { department?: string; user_type?: string; user_ids?: number[] };
  };

  if (!audience_type) {
    res.status(400).json({ error: 'audience_type is required' });
    return;
  }

  const users = resolveAudienceUsers(audience_type, audience_filter || null);
  res.json({ count: users.length, users });
}

export function createCampaign(req: AuthenticatedRequest, res: Response): void {
  const parsed = createCampaignSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid campaign payload' });
    return;
  }

  const data = parsed.data;
  const db = getDb();

  const template = db
    .prepare(`SELECT id, is_active FROM phishing_templates WHERE id = ?`)
    .get(data.template_id) as { id: number; is_active: number } | undefined;

  if (!template) {
    res.status(404).json({ error: 'Selected phishing template not found' });
    return;
  }

  const matchedUsers = resolveAudienceUsers(data.audience_type, data.audience_filter || null);
  if (matchedUsers.length === 0) {
    res.status(400).json({ error: 'No active learners matched the selected audience' });
    return;
  }

  const info = db
    .prepare(
      `INSERT INTO campaigns (
         admin_id, title, description, template_id, audience_type, audience_filter,
         scheduled_at, deadline_at, status
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      req.user!.id,
      data.title.trim(),
      data.description?.trim() || null,
      data.template_id,
      data.audience_type,
      JSON.stringify(data.audience_filter || {}),
      data.scheduled_at || null,
      data.deadline_at || null,
      data.status
    );

  const campaign = db
    .prepare(`SELECT * FROM campaigns WHERE id = ?`)
    .get(info.lastInsertRowid);

  res.status(201).json({ campaign, matchedRecipients: matchedUsers.length });
}

export function getCampaignById(req: AuthenticatedRequest, res: Response): void {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'Invalid campaign ID' });
    return;
  }

  const detail = getCampaignAnalyticsDetail(id);
  if (!detail) {
    res.status(404).json({ error: 'Campaign not found' });
    return;
  }

  res.json(detail);
}

export function updateCampaign(req: AuthenticatedRequest, res: Response): void {
  const id = Number(req.params.id);
  const parsed = updateCampaignSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid update payload' });
    return;
  }

  const db = getDb();
  const existing = db.prepare(`SELECT * FROM campaigns WHERE id = ?`).get(id) as
    | Record<string, unknown>
    | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Campaign not found' });
    return;
  }

  const data = parsed.data;
  db.prepare(
    `UPDATE campaigns
     SET title = COALESCE(?, title),
         description = COALESCE(?, description),
         status = COALESCE(?, status),
         scheduled_at = COALESCE(?, scheduled_at),
         deadline_at = COALESCE(?, deadline_at)
     WHERE id = ?`
  ).run(
    data.title ?? null,
    data.description ?? null,
    data.status ?? null,
    data.scheduled_at ?? null,
    data.deadline_at ?? null,
    id
  );

  const updated = db.prepare(`SELECT * FROM campaigns WHERE id = ?`).get(id);
  res.json({ campaign: updated });
}

export function launchCampaign(req: AuthenticatedRequest, res: Response): void {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'Invalid campaign ID' });
    return;
  }

  try {
    const result = launchCampaignSimulation(id);
    const db = getDb();
    const campaign = db.prepare(`SELECT * FROM campaigns WHERE id = ?`).get(id);
    res.json({
      message: `Campaign launched to ${result.deliveredCount} simulated inboxes.`,
      deliveredCount: result.deliveredCount,
      campaign,
    });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to launch campaign' });
  }
}

export function completeCampaign(req: AuthenticatedRequest, res: Response): void {
  const id = Number(req.params.id);
  const db = getDb();
  const existing = db.prepare(`SELECT id, status FROM campaigns WHERE id = ?`).get(id) as
    | { id: number; status: string }
    | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Campaign not found' });
    return;
  }

  const nowIso = new Date().toISOString();
  db.prepare(
    `UPDATE campaigns SET status = 'completed', completed_at = ? WHERE id = ?`
  ).run(nowIso, id);

  const updated = db.prepare(`SELECT * FROM campaigns WHERE id = ?`).get(id);
  res.json({ message: 'Campaign marked as completed', campaign: updated });
}

export function deleteCampaign(req: AuthenticatedRequest, res: Response): void {
  const id = Number(req.params.id);
  const db = getDb();
  const existing = db.prepare(`SELECT id FROM campaigns WHERE id = ?`).get(id);
  if (!existing) {
    res.status(404).json({ error: 'Campaign not found' });
    return;
  }
  db.prepare(`DELETE FROM campaigns WHERE id = ?`).run(id);
  res.json({ message: 'Campaign deleted' });
}

export function listTemplates(req: AuthenticatedRequest, res: Response): void {
  const db = getDb();
  const { category, difficulty, active, template_type } = req.query;

  const conditions: string[] = [];
  const params: unknown[] = [];

  if (typeof template_type === 'string' && template_type && template_type !== 'all') {
    conditions.push('t.template_type = ?');
    params.push(template_type);
  }
  if (typeof category === 'string' && category && category !== 'all') {
    conditions.push('t.category = ?');
    params.push(category);
  }
  if (typeof difficulty === 'string' && difficulty && difficulty !== 'all') {
    conditions.push('t.difficulty = ?');
    params.push(difficulty);
  }
  if (active === 'true') {
    conditions.push('t.is_active = 1');
  } else if (active === 'false') {
    conditions.push('t.is_active = 0');
  }

  const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const rows = db
    .prepare(
      `SELECT t.*, q.id AS quiz_id, q.question_text, q.options, q.correct_option_index, q.explanation
       FROM phishing_templates t
       LEFT JOIN quiz_questions q ON q.template_id = t.id
       ${whereSql}
       ORDER BY t.id ASC`
    )
    .all(...params) as Array<Record<string, unknown>>;

  const templates = rows.map((r) => ({
    ...r,
    red_flags: JSON.parse(String(r.red_flags || '[]')),
    quiz: r.quiz_id
      ? {
          id: r.quiz_id,
          question_text: r.question_text,
          options: JSON.parse(String(r.options || '[]')),
          correct_option_index: r.correct_option_index,
          explanation: r.explanation,
        }
      : null,
  }));

  res.json({ templates });
}

export function getTemplateById(req: AuthenticatedRequest, res: Response): void {
  const id = Number(req.params.id);
  const db = getDb();
  const row = db
    .prepare(
      `SELECT t.*, q.id AS quiz_id, q.question_text, q.options, q.correct_option_index, q.explanation
       FROM phishing_templates t
       LEFT JOIN quiz_questions q ON q.template_id = t.id
       WHERE t.id = ?`
    )
    .get(id) as Record<string, unknown> | undefined;

  if (!row) {
    res.status(404).json({ error: 'Template not found' });
    return;
  }

  res.json({
    template: {
      ...row,
      red_flags: JSON.parse(String(row.red_flags || '[]')),
      quiz: row.quiz_id
        ? {
            id: row.quiz_id,
            question_text: row.question_text,
            options: JSON.parse(String(row.options || '[]')),
            correct_option_index: row.correct_option_index,
            explanation: row.explanation,
          }
        : null,
    },
  });
}

export function createTemplate(req: AuthenticatedRequest, res: Response): void {
  const parsed = templateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid template data' });
    return;
  }

  const d = parsed.data;
  const db = getDb();

  const templateId = db.transaction(() => {
    const info = db
      .prepare(
        `INSERT INTO phishing_templates (
           title, template_type, category, difficulty, scenario, sender_name, sender_address,
           email_subject, email_body, has_link, has_attachment, collects_credentials,
           red_flags, teachable_content, correct_action, is_active, created_by
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        d.title.trim(),
        d.template_type,
        d.category.trim(),
        d.difficulty,
        d.scenario.trim(),
        d.sender_name.trim(),
        d.sender_address.trim(),
        d.email_subject.trim(),
        d.email_body.trim(),
        d.has_link ? 1 : 0,
        d.has_attachment ? 1 : 0,
        d.collects_credentials ? 1 : 0,
        JSON.stringify(d.red_flags),
        d.teachable_content.trim(),
        d.correct_action.trim(),
        d.is_active ? 1 : 0,
        req.user!.id
      );

    const newId = Number(info.lastInsertRowid);
    const quizData = d.quiz || {
      question_text: `What is the safest response to "${d.email_subject}"?`,
      options:
        d.template_type === 'non_phishing'
          ? [
              'Report it immediately without reading the sender address',
              'Verify the official sender domain and absence of credential requests, then mark safe',
              'Send your password via reply email to double check',
              'Forward it to external personal accounts',
            ]
          : [
              'Click the embedded link to inspect the page',
              'Report the email using the phishing report action and verify independently',
              'Reply to the sender asking if it is genuine',
              'Forward the email to colleagues',
            ],
      correct_option_index: 1,
      explanation: d.teachable_content.trim(),
    };

    db.prepare(
      `INSERT INTO quiz_questions (template_id, question_text, options, correct_option_index, explanation)
       VALUES (?, ?, ?, ?, ?)`
    ).run(
      newId,
      quizData.question_text,
      JSON.stringify(quizData.options),
      quizData.correct_option_index,
      quizData.explanation
    );

    return newId;
  })();

  const created = db.prepare(`SELECT * FROM phishing_templates WHERE id = ?`).get(templateId);
  res.status(201).json({ template: created });
}

export function updateTemplate(req: AuthenticatedRequest, res: Response): void {
  const id = Number(req.params.id);
  const partialSchema = templateSchema.partial();
  const parsed = partialSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid template update' });
    return;
  }

  const db = getDb();
  const existing = db.prepare(`SELECT * FROM phishing_templates WHERE id = ?`).get(id);
  if (!existing) {
    res.status(404).json({ error: 'Template not found' });
    return;
  }

  const d = parsed.data;
  db.transaction(() => {
    db.prepare(
      `UPDATE phishing_templates SET
         title = COALESCE(?, title),
         template_type = COALESCE(?, template_type),
         category = COALESCE(?, category),
         difficulty = COALESCE(?, difficulty),
         scenario = COALESCE(?, scenario),
         sender_name = COALESCE(?, sender_name),
         sender_address = COALESCE(?, sender_address),
         email_subject = COALESCE(?, email_subject),
         email_body = COALESCE(?, email_body),
         has_link = COALESCE(?, has_link),
         has_attachment = COALESCE(?, has_attachment),
         collects_credentials = COALESCE(?, collects_credentials),
         red_flags = COALESCE(?, red_flags),
         teachable_content = COALESCE(?, teachable_content),
         correct_action = COALESCE(?, correct_action),
         is_active = COALESCE(?, is_active)
       WHERE id = ?`
    ).run(
      d.title ?? null,
      d.template_type ?? null,
      d.category ?? null,
      d.difficulty ?? null,
      d.scenario ?? null,
      d.sender_name ?? null,
      d.sender_address ?? null,
      d.email_subject ?? null,
      d.email_body ?? null,
      d.has_link !== undefined ? (d.has_link ? 1 : 0) : null,
      d.has_attachment !== undefined ? (d.has_attachment ? 1 : 0) : null,
      d.collects_credentials !== undefined ? (d.collects_credentials ? 1 : 0) : null,
      d.red_flags ? JSON.stringify(d.red_flags) : null,
      d.teachable_content ?? null,
      d.correct_action ?? null,
      d.is_active !== undefined ? (d.is_active ? 1 : 0) : null,
      id
    );

    if (d.quiz) {
      const existingQuiz = db
        .prepare(`SELECT id FROM quiz_questions WHERE template_id = ?`)
        .get(id) as { id: number } | undefined;
      if (existingQuiz) {
        db.prepare(
          `UPDATE quiz_questions
           SET question_text = ?, options = ?, correct_option_index = ?, explanation = ?
           WHERE id = ?`
        ).run(
          d.quiz.question_text,
          JSON.stringify(d.quiz.options),
          d.quiz.correct_option_index,
          d.quiz.explanation,
          existingQuiz.id
        );
      } else {
        db.prepare(
          `INSERT INTO quiz_questions (template_id, question_text, options, correct_option_index, explanation)
           VALUES (?, ?, ?, ?, ?)`
        ).run(
          id,
          d.quiz.question_text,
          JSON.stringify(d.quiz.options),
          d.quiz.correct_option_index,
          d.quiz.explanation
        );
      }
    }
  })();

  const updated = db.prepare(`SELECT * FROM phishing_templates WHERE id = ?`).get(id);
  res.json({ template: updated });
}

export function deleteTemplate(req: AuthenticatedRequest, res: Response): void {
  const id = Number(req.params.id);
  const db = getDb();
  const existing = db.prepare(`SELECT id FROM phishing_templates WHERE id = ?`).get(id);
  if (!existing) {
    res.status(404).json({ error: 'Template not found' });
    return;
  }

  const usedInCampaigns = db
    .prepare(`SELECT COUNT(*) AS cnt FROM campaigns WHERE template_id = ?`)
    .get(id) as { cnt: number };

  if (usedInCampaigns.cnt > 0) {
    db.prepare(`UPDATE phishing_templates SET is_active = 0 WHERE id = ?`).run(id);
    res.json({ message: 'Template deactivated because it is linked to historical campaigns' });
    return;
  }

  db.prepare(`DELETE FROM phishing_templates WHERE id = ?`).run(id);
  res.json({ message: 'Template deleted' });
}

export function listUsers(req: AuthenticatedRequest, res: Response): void {
  const db = getDb();
  const { role, department, user_type, search } = req.query;

  const conditions: string[] = [];
  const params: unknown[] = [];

  if (typeof role === 'string' && role && role !== 'all') {
    conditions.push('role = ?');
    params.push(role);
  }
  if (typeof department === 'string' && department && department !== 'all') {
    conditions.push('department = ?');
    params.push(department);
  }
  if (typeof user_type === 'string' && user_type && user_type !== 'all') {
    conditions.push('user_type = ?');
    params.push(user_type);
  }
  if (typeof search === 'string' && search.trim()) {
    conditions.push('(LOWER(full_name) LIKE LOWER(?) OR LOWER(email) LIKE LOWER(?))');
    params.push(`%${search.trim()}%`, `%${search.trim()}%`);
  }

  const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const users = db
    .prepare(
      `SELECT id, full_name, email, role, department, user_type, batch_or_grade, is_active, created_at
       FROM users ${whereSql}
       ORDER BY role ASC, department ASC, full_name ASC`
    )
    .all(...params);

  const departments = db
    .prepare(
      `SELECT DISTINCT department FROM users WHERE department IS NOT NULL AND department != '' ORDER BY department`
    )
    .all() as Array<{ department: string }>;

  res.json({ users, departments: departments.map((d) => d.department) });
}

export function createUser(req: AuthenticatedRequest, res: Response): void {
  const parsed = createUserSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid user data' });
    return;
  }

  const d = parsed.data;
  const db = getDb();

  const exists = db
    .prepare(`SELECT id FROM users WHERE LOWER(email) = LOWER(?)`)
    .get(d.email.trim());
  if (exists) {
    res.status(409).json({ error: 'A user with this email already exists' });
    return;
  }

  const hash = bcrypt.hashSync(d.password, 10);
  const info = db
    .prepare(
      `INSERT INTO users (full_name, email, password_hash, role, department, user_type, batch_or_grade, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, 1)`
    )
    .run(
      d.full_name.trim(),
      d.email.trim().toLowerCase(),
      hash,
      d.role,
      d.department?.trim() || null,
      d.user_type || null,
      d.batch_or_grade?.trim() || null
    );

  const created = db
    .prepare(
      `SELECT id, full_name, email, role, department, user_type, batch_or_grade, is_active, created_at
       FROM users WHERE id = ?`
    )
    .get(info.lastInsertRowid);

  res.status(201).json({ user: created });
}

export function updateUser(req: AuthenticatedRequest, res: Response): void {
  const id = Number(req.params.id);
  const parsed = updateUserSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid user update' });
    return;
  }

  const db = getDb();
  const existing = db.prepare(`SELECT id FROM users WHERE id = ?`).get(id);
  if (!existing) {
    res.status(404).json({ error: 'User not found' });
    return;
  }

  const d = parsed.data;
  if (d.password) {
    const hash = bcrypt.hashSync(d.password, 10);
    db.prepare(`UPDATE users SET password_hash = ? WHERE id = ?`).run(hash, id);
  }

  db.prepare(
    `UPDATE users SET
       full_name = COALESCE(?, full_name),
       role = COALESCE(?, role),
       department = COALESCE(?, department),
       user_type = COALESCE(?, user_type),
       batch_or_grade = COALESCE(?, batch_or_grade),
       is_active = COALESCE(?, is_active)
     WHERE id = ?`
  ).run(
    d.full_name?.trim() ?? null,
    d.role ?? null,
    d.department !== undefined ? d.department?.trim() || null : null,
    d.user_type !== undefined ? d.user_type : null,
    d.batch_or_grade !== undefined ? d.batch_or_grade?.trim() || null : null,
    d.is_active !== undefined ? (d.is_active ? 1 : 0) : null,
    id
  );

  const updated = db
    .prepare(
      `SELECT id, full_name, email, role, department, user_type, batch_or_grade, is_active, created_at
       FROM users WHERE id = ?`
    )
    .get(id);

  res.json({ user: updated });
}

export function getDepartmentStats(_req: AuthenticatedRequest, res: Response): void {
  const departments = getDepartmentAnalytics();
  res.json({ departments });
}

export function getCampaignAnalytics(req: AuthenticatedRequest, res: Response): void {
  const id = Number(req.params.id);
  const detail = getCampaignAnalyticsDetail(id);
  if (!detail) {
    res.status(404).json({ error: 'Campaign not found' });
    return;
  }
  res.json(detail);
}

export function exportCampaignCsv(req: AuthenticatedRequest, res: Response): void {
  const campaignId = Number(req.params.campaignId);
  const detail = getCampaignAnalyticsDetail(campaignId);
  if (!detail) {
    res.status(404).json({ error: 'Campaign not found' });
    return;
  }

  const headers = [
    'Campaign ID',
    'Campaign Title',
    'Recipient Name',
    'Email',
    'Department',
    'User Type',
    'Delivery Status',
    'Current State',
    'Delivered At',
    'First Opened At',
    'First Clicked At',
    'Reported At',
    'Lesson Completed At',
    'Quiz Score',
  ];

  const rows = detail.recipients.map((r) => [
    campaignId,
    String(detail.campaign.title || ''),
    r.full_name,
    r.email,
    r.department || '',
    r.user_type || '',
    r.delivery_status,
    r.current_state,
    r.delivered_at || '',
    r.first_opened_at || '',
    r.first_clicked_at || '',
    r.reported_at || '',
    r.lesson_completed_at || '',
    r.quiz_score || 'Not Taken',
  ]);

  const csvContent = [
    headers.map(csvCell).join(','),
    ...rows.map((row) => row.map(csvCell).join(',')),
  ].join('\n');

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="phishguard-campaign-${campaignId}-results.csv"`
  );
  res.send(csvContent);
}
