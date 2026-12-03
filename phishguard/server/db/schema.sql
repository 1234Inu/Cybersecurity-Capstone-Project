PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK(role IN ('admin', 'learner')),
  department TEXT,
  user_type TEXT CHECK(user_type IN ('student', 'faculty', 'staff', 'employee') OR user_type IS NULL),
  batch_or_grade TEXT,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS phishing_templates (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  template_type TEXT NOT NULL DEFAULT 'phishing' CHECK(template_type IN ('phishing', 'non_phishing')),
  category TEXT NOT NULL,
  difficulty TEXT NOT NULL CHECK(difficulty IN ('easy', 'medium', 'hard')),
  scenario TEXT NOT NULL,
  sender_name TEXT NOT NULL,
  sender_address TEXT NOT NULL,
  email_subject TEXT NOT NULL,
  email_body TEXT NOT NULL,
  has_link INTEGER NOT NULL DEFAULT 1,
  has_attachment INTEGER NOT NULL DEFAULT 0,
  collects_credentials INTEGER NOT NULL DEFAULT 0,
  red_flags TEXT NOT NULL,
  teachable_content TEXT NOT NULL,
  correct_action TEXT NOT NULL,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS campaigns (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  admin_id INTEGER NOT NULL REFERENCES users(id),
  title TEXT NOT NULL,
  description TEXT,
  template_id INTEGER NOT NULL REFERENCES phishing_templates(id),
  audience_type TEXT NOT NULL CHECK(audience_type IN ('all', 'department', 'role', 'custom_list')),
  audience_filter TEXT,
  scheduled_at TEXT,
  deadline_at TEXT,
  started_at TEXT,
  completed_at TEXT,
  status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft', 'scheduled', 'active', 'completed', 'cancelled')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS campaign_recipients (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  campaign_id INTEGER NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  delivery_status TEXT NOT NULL DEFAULT 'pending' CHECK(delivery_status IN ('pending', 'delivered', 'failed')),
  delivered_at TEXT,
  first_opened_at TEXT,
  first_clicked_at TEXT,
  reported_at TEXT,
  marked_safe_at TEXT,
  lesson_completed_at TEXT,
  is_deleted INTEGER NOT NULL DEFAULT 0,
  current_state TEXT NOT NULL DEFAULT 'delivered' CHECK(current_state IN ('delivered', 'opened', 'clicked', 'reported', 'lesson_completed')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(campaign_id, user_id)
);

CREATE TABLE IF NOT EXISTS interaction_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  recipient_id INTEGER NOT NULL REFERENCES campaign_recipients(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL CHECK(event_type IN (
    'email_delivered',
    'email_opened',
    'link_clicked',
    'attachment_opened',
    'credential_form_opened',
    'reported_phishing',
    'lesson_viewed',
    'lesson_completed'
  )),
  event_time TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  metadata TEXT
);

CREATE TABLE IF NOT EXISTS quiz_questions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  template_id INTEGER NOT NULL REFERENCES phishing_templates(id) ON DELETE CASCADE,
  question_text TEXT NOT NULL,
  options TEXT NOT NULL,
  correct_option_index INTEGER NOT NULL,
  explanation TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS quiz_responses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  recipient_id INTEGER NOT NULL REFERENCES campaign_recipients(id) ON DELETE CASCADE,
  question_id INTEGER NOT NULL REFERENCES quiz_questions(id),
  selected_option INTEGER NOT NULL,
  is_correct INTEGER NOT NULL CHECK(is_correct IN (0, 1)),
  answered_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(recipient_id, question_id)
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_department ON users(department);
CREATE INDEX IF NOT EXISTS idx_campaigns_status ON campaigns(status);
CREATE INDEX IF NOT EXISTS idx_campaigns_admin_id ON campaigns(admin_id);
CREATE INDEX IF NOT EXISTS idx_campaign_recipients_campaign_id ON campaign_recipients(campaign_id);
CREATE INDEX IF NOT EXISTS idx_campaign_recipients_user_id ON campaign_recipients(user_id);
CREATE INDEX IF NOT EXISTS idx_interaction_events_recipient_id ON interaction_events(recipient_id);
CREATE INDEX IF NOT EXISTS idx_interaction_events_event_type ON interaction_events(event_type);
CREATE INDEX IF NOT EXISTS idx_quiz_responses_recipient_id ON quiz_responses(recipient_id);
