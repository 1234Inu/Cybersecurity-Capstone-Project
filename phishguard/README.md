# PhishGuard — Phishing Awareness & Simulation Platform

PhishGuard is a controlled educational phishing awareness and simulation platform built for universities and organizations. It trains students, faculty, and employees to spot social-engineering attacks inside a safe, in-app simulated inbox with instant teachable moments, micro-quizzes, and department-level analytics.

## Features

- **Role-Based Portals**: Separate JWT-authenticated workflows for **Admins** (`/admin/*`) and **Learners** (`/learner/dashboard`, `/inbox`, `/simulation/*`, `/progress`).
- **4-Step Campaign Wizard**: Select from 8 prebuilt safe phishing templates, target audiences (`All`, `Department`, `User Type`, or `Custom List`), confirm the safety attestation, preview the simulated email, and save as draft, schedule, or launch immediately.
- **Simulated In-App Inbox**: Learners inspect realistic campus/HR lures inside an isolated inbox displaying a constant educational-simulation safety banner. Supports `Open Link`, `Download Attachment`, `Report Phishing`, `Mark as Safe`, and `Delete`.
- **Instant Teachable Moment & Micro-Quiz**: Clicking a simulated link or attachment redirects internally to an educational breakdown of missed red flags, the correct security action, and a 1-question micro-quiz with immediate explanation.
- **Gamified Learner Progress**: Personal security score, historical score trend chart, completed simulation log, and 4 achievement badges (*First Report*, *Phishing Detective*, *Zero-Click Streak*, *Security Scholar*).
- **Admin Analytics & CSV Export**: Platform-wide KPIs, click-rate trends, department-wise click and report comparisons, difficulty performance charts, recipient-level tracking, and one-click CSV export.

## Tech Stack

- **Frontend**: React, Vite, Tailwind CSS v4, React Router, Recharts, Lucide React
- **Backend**: Node.js, Express, TypeScript (`tsx`)
- **Database**: SQLite (`better-sqlite3`) with foreign keys and indexes
- **Auth & Validation**: JWT (`jsonwebtoken`), `bcryptjs` password hashing, `zod` input validation

## Database Schema

Defined in `server/db/schema.sql`:

- `users`: `id`, `full_name`, `email`, `password_hash`, `role`, `department`, `user_type`, `batch_or_grade`, `is_active`, `created_at`
- `phishing_templates`: `id`, `title`, `category`, `difficulty`, `scenario`, `sender_name`, `sender_address`, `email_subject`, `email_body`, `has_link`, `has_attachment`, `collects_credentials`, `red_flags`, `teachable_content`, `correct_action`, `is_active`, `created_by`, `created_at`
- `campaigns`: `id`, `admin_id`, `title`, `description`, `template_id`, `audience_type`, `audience_filter`, `scheduled_at`, `deadline_at`, `started_at`, `completed_at`, `status`, `created_at`
- `campaign_recipients`: `id`, `campaign_id`, `user_id`, `delivery_status`, `delivered_at`, `first_opened_at`, `first_clicked_at`, `reported_at`, `marked_safe_at`, `lesson_completed_at`, `is_deleted`, `current_state`, `created_at`
- `interaction_events`: `id`, `recipient_id`, `event_type`, `event_time`, `metadata`
- `quiz_questions`: `id`, `template_id`, `question_text`, `options`, `correct_option_index`, `explanation`, `created_at`
- `quiz_responses`: `id`, `recipient_id`, `question_id`, `selected_option`, `is_correct`, `answered_at`

## API Documentation

### Auth
- `POST /api/auth/login` — Authenticate user and issue JWT
- `POST /api/auth/register` — Admin-only account creation
- `GET /api/auth/me` — Fetch authenticated user profile
- `POST /api/auth/logout` — End session

### Admin (`/api/admin/*`, requires `admin` role)
- `GET /api/admin/dashboard` — KPIs, click-rate trends, department stats, difficulty stats, recent campaigns
- `GET /api/admin/campaigns` — List/filter campaigns (`status`, `department`, `template_id`, `date_from`)
- `POST /api/admin/campaigns` — Create campaign
- `POST /api/admin/campaigns/audience-preview` — Preview matched learner count
- `GET /api/admin/campaigns/:id` — Campaign detail & analytics
- `PATCH /api/admin/campaigns/:id` — Update campaign
- `DELETE /api/admin/campaigns/:id` — Delete campaign
- `POST /api/admin/campaigns/:id/launch` — Deliver simulated emails to target learners
- `POST /api/admin/campaigns/:id/complete` — Mark campaign completed
- `GET /api/admin/templates` — List/filter templates
- `POST /api/admin/templates` — Create template + quiz
- `GET /api/admin/templates/:id` — Get template details
- `PATCH /api/admin/templates/:id` — Update or toggle active status
- `DELETE /api/admin/templates/:id` — Deactivate or delete template
- `GET /api/admin/users` — List/filter users
- `POST /api/admin/users` — Create user
- `PATCH /api/admin/users/:id` — Update user or toggle `is_active`
- `GET /api/admin/analytics/department` — Department comparison metrics
- `GET /api/admin/analytics/campaign/:id` — Full campaign analytics payload
- `GET /api/admin/analytics/export/:campaignId` — Download CSV report

### Learner (`/api/learner/*`, requires `learner` role)
- `GET /api/learner/dashboard` — Personal score, counts, badges, recent activity
- `GET /api/learner/inbox` — List delivered simulated emails
- `GET /api/learner/inbox/:recipientId` — Email, red flags, lesson, and quiz state
- `POST /api/learner/inbox/:recipientId/open` — Record email opened
- `POST /api/learner/inbox/:recipientId/click` — Record simulated link click and route to Teachable Moment
- `POST /api/learner/inbox/:recipientId/attachment` — Record simulated attachment open
- `POST /api/learner/inbox/:recipientId/report` — Report email as phishing
- `POST /api/learner/inbox/:recipientId/mark-safe` — Mark email safe with educational reminder
- `DELETE /api/learner/inbox/:recipientId` — Remove email from inbox view
- `POST /api/learner/inbox/:recipientId/quiz` — Submit micro-quiz response and complete lesson
- `GET /api/learner/progress` — Personal score, trend chart, badges, and completed simulations

## Local Setup

1. Copy environment variables:
   ```bash
   cp .env.example .env
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Seed the SQLite database (auto-runs on first server start, or run manually to reset):
   ```bash
   npm run seed
   ```
4. Start the full-stack server (Express API + Vite frontend on port 3000):
   ```bash
   npm run dev
   ```

## Demo Credentials

- **Admin**: `admin@phishguard.demo` / `Admin@123`
- **CSE Learner**: `aarav.cse@university.example` / `Learner@123`
- **ECE Learner**: `priya.ece@university.example` / `Learner@123`
- **Faculty Learner**: `prof.sen@university.example` / `Learner@123`

## Safety & Ethical-Use Notes

- PhishGuard is strictly an educational simulation platform.
- No real emails are transmitted and no external phishing pages are hosted.
- All simulation domains use reserved `.example` TLDs (e.g. `campus-secure-login.example`, `university-it-support.example`).
- No real passwords, OTPs, bank details, or sensitive credentials are ever collected, transmitted, or stored.

## Future Roadmap

- Scheduled background campaign runner for future `scheduled_at` timestamps.
- Multi-language template localization for international campuses.
- Single Sign-On (SAML/OIDC) integration for institutional rosters.
- Adaptive difficulty progression based on individual learner score trends.
