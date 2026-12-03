import bcrypt from 'bcryptjs';
import { getDb } from '../db/database.ts';
import { SEED_TEMPLATES, SEED_USERS } from './seedData.ts';

export function seedDatabase(forceReset = false): void {
  const db = getDb();

  if (forceReset) {
    db.exec(`
      DELETE FROM quiz_responses;
      DELETE FROM interaction_events;
      DELETE FROM campaign_recipients;
      DELETE FROM campaigns;
      DELETE FROM quiz_questions;
      DELETE FROM phishing_templates;
      DELETE FROM users;
    `);
  }

  const userCountRow = db.prepare(`SELECT COUNT(*) AS count FROM users`).get() as {
    count: number;
  };
  if (userCountRow.count > 0 && !forceReset) {
    return;
  }

  const adminPasswordHash = bcrypt.hashSync('Admin@123', 10);
  const learnerPasswordHash = bcrypt.hashSync('Learner@123', 10);

  const insertUser = db.prepare(
    `INSERT INTO users (full_name, email, password_hash, role, department, user_type, batch_or_grade, is_active)
     VALUES (?, ?, ?, ?, ?, ?, ?, 1)`
  );

  const userIdsByEmail = new Map<string, number>();

  for (const u of SEED_USERS) {
    const hash = u.role === 'admin' ? adminPasswordHash : learnerPasswordHash;
    const res = insertUser.run(
      u.full_name,
      u.email,
      hash,
      u.role,
      u.department,
      u.user_type,
      u.batch_or_grade
    );
    userIdsByEmail.set(u.email, Number(res.lastInsertRowid));
  }

  const adminId = userIdsByEmail.get('admin@phishguard.demo')!;

  const insertTemplate = db.prepare(
    `INSERT INTO phishing_templates (
       title, template_type, category, difficulty, scenario, sender_name, sender_address,
       email_subject, email_body, has_link, has_attachment, collects_credentials,
       red_flags, teachable_content, correct_action, is_active, created_by
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`
  );

  const insertQuiz = db.prepare(
    `INSERT INTO quiz_questions (template_id, question_text, options, correct_option_index, explanation)
     VALUES (?, ?, ?, ?, ?)`
  );

  const templateMap = new Map<string, { templateId: number; quizId: number; correctIndex: number }>();

  for (const t of SEED_TEMPLATES) {
    const tRes = insertTemplate.run(
      t.title,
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
      JSON.stringify(t.red_flags),
      t.teachable_content,
      t.correct_action,
      adminId
    );
    const templateId = Number(tRes.lastInsertRowid);
    const qRes = insertQuiz.run(
      templateId,
      t.quiz.question_text,
      JSON.stringify(t.quiz.options),
      t.quiz.correct_option_index,
      t.quiz.explanation
    );
    templateMap.set(t.title, {
      templateId,
      quizId: Number(qRes.lastInsertRowid),
      correctIndex: t.quiz.correct_option_index,
    });
  }
}

// Allow running directly via `npm run seed`
const isDirectRun =
  typeof process !== 'undefined' &&
  process.argv[1] &&
  process.argv[1].endsWith('seed.ts');

if (isDirectRun) {
  const forceReset = process.argv.includes('--reset');
  seedDatabase(true || forceReset);
  console.log('PhishGuard database seeded successfully.');
}
