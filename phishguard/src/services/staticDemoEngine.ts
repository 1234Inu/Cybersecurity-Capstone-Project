import { SEED_TEMPLATES, SEED_USERS } from '../../server/seed/seedData';
import { computeLearnerBadges, computeMetrics } from '../../server/utils/analytics';
import { buildCsvContent } from '../utils/formatting';
import {
  classifyLearnerCampaignOutcome,
  isInboxDecisionLocked,
} from '../utils/learnerCampaigns';

const STORE_KEY = 'phishguard_static_demo_db_v4';

interface StoredUser {
  id: number;
  full_name: string;
  email: string;
  password: string;
  role: 'admin' | 'learner';
  department: string | null;
  user_type: string | null;
  batch_or_grade: string | null;
  is_active: number;
  created_at: string;
}

interface StoredTemplate {
  id: number;
  title: string;
  template_type: 'phishing' | 'non_phishing';
  category: string;
  difficulty: 'easy' | 'medium' | 'hard';
  scenario: string;
  sender_name: string;
  sender_address: string;
  email_subject: string;
  email_body: string;
  has_link: number;
  has_attachment: number;
  collects_credentials: number;
  red_flags: string[];
  teachable_content: string;
  correct_action: string;
  is_active: number;
  created_at: string;
  quiz: {
    id: number;
    question_text: string;
    options: string[];
    correct_option_index: number;
    explanation: string;
  };
}

interface StoredCampaign {
  id: number;
  admin_id: number;
  title: string;
  description: string | null;
  template_id: number;
  audience_type: 'all' | 'department' | 'role' | 'custom_list';
  audience_filter: string | null;
  scheduled_at: string | null;
  started_at: string | null;
  completed_at: string | null;
  status: 'draft' | 'scheduled' | 'active' | 'completed' | 'cancelled';
  created_at: string;
}

interface StoredRecipient {
  id: number;
  campaign_id: number;
  user_id: number;
  delivery_status: string;
  delivered_at: string | null;
  first_opened_at: string | null;
  first_clicked_at: string | null;
  reported_at: string | null;
  lesson_completed_at: string | null;
  current_state: string;
  deleted_by_learner?: boolean;
  marked_safe_at?: string | null;
  created_at: string;
}

interface StoredEvent {
  id: number;
  recipient_id: number;
  event_type: string;
  event_time: string;
  metadata: string | null;
}

interface StoredQuizResponse {
  id: number;
  recipient_id: number;
  question_id: number;
  selected_option: number;
  is_correct: number;
  answered_at: string;
}

interface StaticStore {
  nextUserId: number;
  nextTemplateId: number;
  nextCampaignId: number;
  nextRecipientId: number;
  nextEventId: number;
  nextQuizResponseId: number;
  users: StoredUser[];
  templates: StoredTemplate[];
  campaigns: StoredCampaign[];
  recipients: StoredRecipient[];
  events: StoredEvent[];
  quizResponses: StoredQuizResponse[];
}

export class StaticHttpError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

function createInitialStore(): StaticStore {
  const users: StoredUser[] = SEED_USERS.map((u, idx) => ({
    id: idx + 1,
    full_name: u.full_name,
    email: u.email,
    password: u.role === 'admin' ? 'Admin@123' : 'Learner@123',
    role: u.role,
    department: u.department,
    user_type: u.user_type,
    batch_or_grade: u.batch_or_grade,
    is_active: 1,
    created_at: '2026-10-01T09:00:00.000Z',
  }));

  const templates: StoredTemplate[] = SEED_TEMPLATES.map((t, idx) => ({
    id: idx + 1,
    title: t.title,
    template_type: t.template_type,
    category: t.category,
    difficulty: t.difficulty,
    scenario: t.scenario,
    sender_name: t.sender_name,
    sender_address: t.sender_address,
    email_subject: t.email_subject,
    email_body: t.email_body,
    has_link: t.has_link,
    has_attachment: t.has_attachment,
    collects_credentials: t.collects_credentials,
    red_flags: [...t.red_flags],
    teachable_content: t.teachable_content,
    correct_action: t.correct_action,
    is_active: 1,
    created_at: '2026-10-01T09:00:00.000Z',
    quiz: {
      id: idx + 1,
      question_text: t.quiz.question_text,
      options: [...t.quiz.options],
      correct_option_index: t.quiz.correct_option_index,
      explanation: t.quiz.explanation,
    },
  }));

  return {
    nextUserId: users.length + 1,
    nextTemplateId: templates.length + 1,
    nextCampaignId: 1,
    nextRecipientId: 1,
    nextEventId: 1,
    nextQuizResponseId: 1,
    users,
    templates,
    campaigns: [],
    recipients: [],
    events: [],
    quizResponses: [],
  };
}

function loadStore(): StaticStore {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StaticStore>;
      if (
        parsed &&
        Array.isArray(parsed.users) &&
        Array.isArray(parsed.templates) &&
        Array.isArray(parsed.campaigns) &&
        Array.isArray(parsed.recipients) &&
        Array.isArray(parsed.events) &&
        Array.isArray(parsed.quizResponses)
      ) {
        return parsed as StaticStore;
      }
    }
    localStorage.removeItem('phishguard_static_demo_db_v3');
    localStorage.removeItem('phishguard_static_demo_db_v2');
    localStorage.removeItem('phishguard_static_demo_db_v1');
  } catch {
    // Ignore storage read errors and reset cleanly
  }
  const initial = createInitialStore();
  saveStore(initial);
  return initial;
}

function saveStore(store: StaticStore): void {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(store));
  } catch {
    // Ignore quota errors
  }
}

function sanitizeUser(u: StoredUser) {
  return {
    id: u.id,
    full_name: u.full_name,
    email: u.email,
    role: u.role,
    department: u.department,
    user_type: u.user_type,
    batch_or_grade: u.batch_or_grade,
    is_active: u.is_active,
    created_at: u.created_at,
  };
}

function encodeStaticToken(user: StoredUser): string {
  return `static-demo.${btoa(JSON.stringify({ userId: user.id, email: user.email, role: user.role }))}`;
}

function resolveUserFromToken(store: StaticStore, token: string | null): StoredUser {
  if (!token || !token.startsWith('static-demo.')) {
    throw new StaticHttpError('Authentication required', 401);
  }
  try {
    const parsed = JSON.parse(atob(token.slice('static-demo.'.length))) as { userId: number };
    const found = store.users.find((u) => u.id === parsed.userId);
    if (!found || found.is_active !== 1) {
      throw new StaticHttpError('Account is inactive or no longer exists', 401);
    }
    return found;
  } catch (err) {
    if (err instanceof StaticHttpError) throw err;
    throw new StaticHttpError('Invalid or expired authentication token', 401);
  }
}

function resolveAudienceUsers(
  store: StaticStore,
  audienceType: string,
  filter: { department?: string; user_type?: string; user_ids?: number[] } | null
): StoredUser[] {
  const activeLearners = store.users.filter((u) => u.role === 'learner' && u.is_active === 1);
  if (audienceType === 'all') return activeLearners;
  if (audienceType === 'department' && filter?.department) {
    return activeLearners.filter((u) => u.department === filter.department);
  }
  if (audienceType === 'role' && filter?.user_type) {
    return activeLearners.filter((u) => u.user_type === filter.user_type);
  }
  if (audienceType === 'custom_list' && Array.isArray(filter?.user_ids)) {
    const set = new Set(filter.user_ids);
    return activeLearners.filter((u) => set.has(u.id));
  }
  return [];
}

function buildDepartmentStats(store: StaticStore, campaignId?: number) {
  const recs = campaignId
    ? store.recipients.filter((r) => r.campaign_id === campaignId)
    : store.recipients;

  const depts = new Map<string, StoredRecipient[]>();
  for (const r of recs) {
    const u = store.users.find((usr) => usr.id === r.user_id);
    const dept = u?.department || 'Unassigned';
    const arr = depts.get(dept) || [];
    arr.push(r);
    depts.set(dept, arr);
  }

  return Array.from(depts.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([department, list]) => {
      const qList = list
        .map((r) => store.quizResponses.find((q) => q.recipient_id === r.id))
        .filter((q): q is StoredQuizResponse => Boolean(q));
      const metrics = computeMetrics({
        deliveredCount: list.filter((r) => r.delivery_status === 'delivered').length,
        openedCount: list.filter((r) => r.first_opened_at !== null).length,
        clickedCount: list.filter((r) => r.first_clicked_at !== null).length,
        reportedCount: list.filter((r) => r.reported_at !== null).length,
        lessonCompletedCount: list.filter((r) => r.lesson_completed_at !== null).length,
        quizTotalCount: qList.length,
        quizCorrectCount: qList.filter((q) => q.is_correct === 1).length,
      });
      return {
        department,
        totalRecipients: list.length,
        ...metrics,
      };
    });
}

function buildLearnerSummary(store: StaticStore, userId: number) {
  const recipients = store.recipients
    .filter((r) => r.user_id === userId && r.delivery_status === 'delivered')
    .sort((a, b) => (a.delivered_at || a.created_at).localeCompare(b.delivered_at || b.created_at))
    .map((r) => {
      const c = store.campaigns.find((camp) => camp.id === r.campaign_id)!;
      const t = store.templates.find((tpl) => tpl.id === c.template_id)!;
      const qr = store.quizResponses.find((q) => q.recipient_id === r.id);
      return {
        recipient_id: r.id,
        campaign_id: r.campaign_id,
        campaign_title: c.title,
        template_title: t.title,
        category: t.category,
        difficulty: t.difficulty,
        delivery_status: r.delivery_status,
        delivered_at: r.delivered_at,
        first_opened_at: r.first_opened_at,
        first_clicked_at: r.first_clicked_at,
        reported_at: r.reported_at,
        lesson_completed_at: r.lesson_completed_at,
        current_state: r.current_state,
        quiz_is_correct: qr ? qr.is_correct : null,
        answered_at: qr ? qr.answered_at : null,
      };
    });

  const quizRows = recipients.filter((r) => r.quiz_is_correct !== null);
  const metrics = computeMetrics({
    deliveredCount: recipients.length,
    openedCount: recipients.filter((r) => r.first_opened_at !== null).length,
    clickedCount: recipients.filter((r) => r.first_clicked_at !== null).length,
    reportedCount: recipients.filter((r) => r.reported_at !== null).length,
    lessonCompletedCount: recipients.filter((r) => r.lesson_completed_at !== null).length,
    quizTotalCount: quizRows.length,
    quizCorrectCount: quizRows.filter((r) => r.quiz_is_correct === 1).length,
  });

  const reportedWithoutClickingCount = recipients.filter(
    (r) => r.reported_at !== null && r.first_clicked_at === null
  ).length;
  const hardReportedWithoutClickCount = recipients.filter(
    (r) => r.difficulty === 'hard' && r.reported_at !== null && r.first_clicked_at === null
  ).length;

  let streak = 0;
  let maxStreak = 0;
  for (const r of recipients) {
    const interacted = r.first_opened_at !== null || r.reported_at !== null || r.first_clicked_at !== null;
    if (!interacted) continue;
    if (r.first_clicked_at === null) {
      streak++;
      if (streak > maxStreak) maxStreak = streak;
    } else {
      streak = 0;
    }
  }

  const badges = computeLearnerBadges({
    deliveredCount: recipients.length,
    reportedCount: metrics.reportedCount,
    clickedCount: metrics.clickedCount,
    lessonCompletedCount: metrics.lessonCompletedCount,
    quizCorrectCount: metrics.quizCorrectCount,
    reportedWithoutClickingCount,
    consecutiveZeroClickCount: maxStreak,
    hardReportedWithoutClickCount,
  });

  let rd = 0;
  let rr = 0;
  let rc = 0;
  let rl = 0;
  let rqt = 0;
  let rqc = 0;
  const performanceTrend = recipients.map((r, index) => {
    rd++;
    if (r.reported_at) rr++;
    if (r.first_clicked_at) rc++;
    if (r.lesson_completed_at) rl++;
    if (r.quiz_is_correct !== null) {
      rqt++;
      if (r.quiz_is_correct === 1) rqc++;
    }
    const pm = computeMetrics({
      deliveredCount: rd,
      openedCount: 0,
      clickedCount: rc,
      reportedCount: rr,
      lessonCompletedCount: rl,
      quizTotalCount: rqt,
      quizCorrectCount: rqc,
    });
    return {
      label: `Sim ${index + 1}`,
      campaignTitle: r.campaign_title,
      securityScore: pm.securityScore,
      reportRate: pm.reportRate,
    };
  });

  const userRecipientIds = new Set(recipients.map((r) => r.recipient_id));
  const recentActivity = store.events
    .filter((ev) => userRecipientIds.has(ev.recipient_id))
    .sort((a, b) => b.event_time.localeCompare(a.event_time) || b.id - a.id)
    .slice(0, 10)
    .map((ev) => {
      const r = store.recipients.find((rec) => rec.id === ev.recipient_id)!;
      const c = store.campaigns.find((camp) => camp.id === r.campaign_id)!;
      const t = store.templates.find((tpl) => tpl.id === c.template_id)!;
      return {
        id: ev.id,
        event_type: ev.event_type,
        event_time: ev.event_time,
        campaign_title: c.title,
        email_subject: t.email_subject,
        recipient_id: r.id,
      };
    });

  return {
    metrics,
    badges,
    performanceTrend,
    completedSimulations: recipients.filter((r) => r.lesson_completed_at !== null || r.reported_at !== null),
    allSimulations: recipients,
    recentActivity,
  };
}

export async function handleStaticDemoRequest<T>(
  pathWithQuery: string,
  options: RequestInit = {},
  token: string | null
): Promise<T> {
  const store = loadStore();
  const method = (options.method || 'GET').toUpperCase();
  const url = new URL(pathWithQuery, 'https://phishguard.local');
  const pathname = url.pathname;
  const params = url.searchParams;
  const body =
    typeof options.body === 'string' && options.body.trim().length > 0
      ? (JSON.parse(options.body) as Record<string, any>)
      : {};

  // Auth routes
  if (pathname === '/api/auth/login' && method === 'POST') {
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    const user = store.users.find((u) => u.email.toLowerCase() === email);
    if (!user || user.password !== password) {
      throw new StaticHttpError('Invalid email or password', 401);
    }
    if (user.is_active !== 1) {
      throw new StaticHttpError('This account has been deactivated. Contact your administrator.', 403);
    }
    return { token: encodeStaticToken(user), user: sanitizeUser(user) } as T;
  }

  if (pathname === '/api/auth/me' && method === 'GET') {
    const user = resolveUserFromToken(store, token);
    return { user: sanitizeUser(user) } as T;
  }

  if (pathname === '/api/auth/logout' && method === 'POST') {
    return { message: 'Logged out successfully' } as T;
  }

  const currentUser = resolveUserFromToken(store, token);

  // Admin routes
  if (pathname.startsWith('/api/admin')) {
    if (currentUser.role !== 'admin') {
      throw new StaticHttpError('Forbidden: insufficient permissions', 403);
    }

    if (pathname === '/api/admin/dashboard' && method === 'GET') {
      const metrics = computeMetrics({
        deliveredCount: store.recipients.filter((r) => r.delivery_status === 'delivered').length,
        openedCount: store.recipients.filter((r) => r.first_opened_at !== null).length,
        clickedCount: store.recipients.filter((r) => r.first_clicked_at !== null).length,
        reportedCount: store.recipients.filter((r) => r.reported_at !== null).length,
        lessonCompletedCount: store.recipients.filter((r) => r.lesson_completed_at !== null).length,
        quizTotalCount: store.quizResponses.length,
        quizCorrectCount: store.quizResponses.filter((q) => q.is_correct === 1).length,
      });

      const formattedTrends = store.campaigns.map((c) => {
        const t = store.templates.find((tpl) => tpl.id === c.template_id);
        const cRecs = store.recipients.filter((r) => r.campaign_id === c.id);
        const delivered = cRecs.filter((r) => r.delivery_status === 'delivered').length;
        const clicks = cRecs.filter((r) => r.first_clicked_at !== null).length;
        const reports = cRecs.filter((r) => r.reported_at !== null).length;
        const lessonsCompleted = cRecs.filter((r) => r.lesson_completed_at !== null).length;
        const m = computeMetrics({
          deliveredCount: delivered,
          openedCount: 0,
          clickedCount: clicks,
          reportedCount: reports,
          lessonCompletedCount: lessonsCompleted,
          quizTotalCount: 0,
          quizCorrectCount: 0,
        });
        return {
          id: c.id,
          title: c.title,
          shortTitle: c.title.length > 22 ? c.title.slice(0, 20) + '…' : c.title,
          status: c.status,
          difficulty: t?.difficulty || 'easy',
          category: t?.category || 'General',
          recipients: cRecs.length,
          delivered,
          clicks,
          reports,
          lessonsCompleted,
          clickRate: m.clickRate,
          reportRate: m.reportRate,
          completionRate: m.lessonCompletionRate,
          created_at: c.created_at,
          started_at: c.started_at,
        };
      });

      const difficultyStats = (['easy', 'medium', 'hard'] as const).map((diff) => {
        const matchingIds = new Set(
          store.campaigns
            .filter((c) => store.templates.find((t) => t.id === c.template_id)?.difficulty === diff)
            .map((c) => c.id)
        );
        const recs = store.recipients.filter((r) => matchingIds.has(r.campaign_id));
        const m = computeMetrics({
          deliveredCount: recs.filter((r) => r.delivery_status === 'delivered').length,
          openedCount: 0,
          clickedCount: recs.filter((r) => r.first_clicked_at !== null).length,
          reportedCount: recs.filter((r) => r.reported_at !== null).length,
          lessonCompletedCount: recs.filter((r) => r.lesson_completed_at !== null).length,
          quizTotalCount: 0,
          quizCorrectCount: 0,
        });
        return {
          difficulty: diff.charAt(0).toUpperCase() + diff.slice(1),
          clickRate: m.clickRate,
          reportRate: m.reportRate,
          delivered: m.deliveredCount,
        };
      });

      return {
        kpis: {
          totalCampaigns: store.campaigns.length,
          activeCampaigns: store.campaigns.filter((c) => c.status === 'active').length,
          totalRecipients: store.recipients.length,
          emailsDelivered: metrics.deliveredCount,
          totalClicks: metrics.clickedCount,
          clickRate: metrics.clickRate,
          reportsSubmitted: metrics.reportedCount,
          reportRate: metrics.reportRate,
          lessonsCompleted: metrics.lessonCompletedCount,
          lessonCompletionRate: metrics.lessonCompletionRate,
          quizAccuracy: metrics.quizAccuracy,
          averageSecurityScore: metrics.securityScore,
        },
        clickRateTrend: formattedTrends.filter((c) => c.delivered > 0),
        departmentStats: buildDepartmentStats(store),
        difficultyStats,
        recentCampaigns: [...formattedTrends].reverse().slice(0, 6),
      } as T;
    }

    if (pathname === '/api/admin/campaigns' && method === 'GET') {
      const status = params.get('status');
      const templateId = params.get('template_id');
      const department = params.get('department');
      const dateFrom = params.get('date_from');

      let list = [...store.campaigns].sort((a, b) => b.id - a.id);
      if (status && status !== 'all') list = list.filter((c) => c.status === status);
      if (templateId && templateId !== 'all') list = list.filter((c) => c.template_id === Number(templateId));
      if (dateFrom) list = list.filter((c) => c.created_at.slice(0, 10) >= dateFrom);
      if (department && department !== 'all') {
        list = list.filter((c) =>
          store.recipients.some(
            (r) =>
              r.campaign_id === c.id &&
              store.users.find((u) => u.id === r.user_id)?.department === department
          )
        );
      }

      const campaigns = list.map((c) => {
        const t = store.templates.find((tpl) => tpl.id === c.template_id);
        const admin = store.users.find((u) => u.id === c.admin_id);
        const recs = store.recipients.filter((r) => r.campaign_id === c.id);
        const delivered = recs.filter((r) => r.delivery_status === 'delivered').length;
        const opened = recs.filter((r) => r.first_opened_at !== null).length;
        const clicks = recs.filter((r) => r.first_clicked_at !== null).length;
        const reports = recs.filter((r) => r.reported_at !== null).length;
        const lessons = recs.filter((r) => r.lesson_completed_at !== null).length;
        const m = computeMetrics({
          deliveredCount: delivered,
          openedCount: opened,
          clickedCount: clicks,
          reportedCount: reports,
          lessonCompletedCount: lessons,
          quizTotalCount: 0,
          quizCorrectCount: 0,
        });
        let parsedFilter = null;
        if (c.audience_filter) {
          try {
            parsedFilter = JSON.parse(c.audience_filter);
          } catch {
            parsedFilter = null;
          }
        }
        return {
          ...c,
          audience_filter: parsedFilter,
          template_title: t?.title || 'Simulation Template',
          template_type: t?.template_type || 'phishing',
          template_category: t?.category || 'General',
          template_difficulty: t?.difficulty || 'easy',
          admin_name: admin?.full_name || 'Administrator',
          recipient_count: recs.length,
          delivered_count: delivered,
          opened_count: opened,
          clicked_count: clicks,
          reported_count: reports,
          lesson_completed_count: lessons,
          click_rate: m.clickRate,
          report_rate: m.reportRate,
          lesson_completion_rate: m.lessonCompletionRate,
        };
      });
      return { campaigns } as T;
    }

    if (pathname === '/api/admin/campaigns/audience-preview' && method === 'POST') {
      const matched = resolveAudienceUsers(store, body.audience_type, body.audience_filter || null);
      return { count: matched.length, users: matched.map(sanitizeUser) } as T;
    }

    if (pathname === '/api/admin/campaigns' && method === 'POST') {
      const nowIso = new Date().toISOString();
      const newCampaign: StoredCampaign = {
        id: store.nextCampaignId++,
        admin_id: currentUser.id,
        title: String(body.title || '').trim(),
        description: body.description || null,
        template_id: Number(body.template_id),
        audience_type: body.audience_type,
        audience_filter: body.audience_filter ? JSON.stringify(body.audience_filter) : null,
        scheduled_at: body.scheduled_at || null,
        started_at: null,
        completed_at: null,
        status: body.status === 'scheduled' ? 'scheduled' : 'draft',
        created_at: nowIso,
      };
      store.campaigns.push(newCampaign);
      saveStore(store);
      return { campaign: newCampaign } as T;
    }

    const campLaunchMatch = pathname.match(/^\/api\/admin\/campaigns\/(\d+)\/launch$/);
    if (campLaunchMatch && method === 'POST') {
      const id = Number(campLaunchMatch[1]);
      const camp = store.campaigns.find((c) => c.id === id);
      if (!camp) throw new StaticHttpError('Campaign not found', 404);
      const filter = camp.audience_filter ? JSON.parse(camp.audience_filter) : null;
      const targets = resolveAudienceUsers(store, camp.audience_type, filter);
      if (targets.length === 0) throw new StaticHttpError('No active learners matched', 400);
      const nowIso = new Date().toISOString();
      camp.status = 'active';
      camp.started_at = nowIso;
      let count = 0;
      for (const target of targets) {
        if (!store.recipients.some((r) => r.campaign_id === id && r.user_id === target.id)) {
          const rId = store.nextRecipientId++;
          store.recipients.push({
            id: rId,
            campaign_id: id,
            user_id: target.id,
            delivery_status: 'delivered',
            delivered_at: nowIso,
            first_opened_at: null,
            first_clicked_at: null,
            reported_at: null,
            lesson_completed_at: null,
            current_state: 'delivered',
            created_at: nowIso,
          });
          store.events.push({
            id: store.nextEventId++,
            recipient_id: rId,
            event_type: 'email_delivered',
            event_time: nowIso,
            metadata: JSON.stringify({ simulated: true }),
          });
          count++;
        }
      }
      saveStore(store);
      return { message: `Simulated campaign launched to ${count} learners`, deliveredCount: count } as T;
    }

    const campCompleteMatch = pathname.match(/^\/api\/admin\/campaigns\/(\d+)\/complete$/);
    if (campCompleteMatch && method === 'POST') {
      const id = Number(campCompleteMatch[1]);
      const camp = store.campaigns.find((c) => c.id === id);
      if (!camp) throw new StaticHttpError('Campaign not found', 404);
      camp.status = 'completed';
      camp.completed_at = new Date().toISOString();
      saveStore(store);
      return { message: 'Campaign marked as completed' } as T;
    }

    const campIdMatch = pathname.match(/^\/api\/admin\/campaigns\/(\d+)$/);
    if (campIdMatch && method === 'PATCH') {
      const id = Number(campIdMatch[1]);
      const camp = store.campaigns.find((c) => c.id === id);
      if (!camp) throw new StaticHttpError('Campaign not found', 404);
      Object.assign(camp, {
        ...(body.title !== undefined ? { title: body.title } : {}),
        ...(body.description !== undefined ? { description: body.description } : {}),
        ...(body.status !== undefined ? { status: body.status } : {}),
        ...(body.scheduled_at !== undefined ? { scheduled_at: body.scheduled_at } : {}),
      });
      saveStore(store);
      return { campaign: camp } as T;
    }
    if (campIdMatch && method === 'DELETE') {
      const id = Number(campIdMatch[1]);
      store.campaigns = store.campaigns.filter((c) => c.id !== id);
      const removedRecs = new Set(store.recipients.filter((r) => r.campaign_id === id).map((r) => r.id));
      store.recipients = store.recipients.filter((r) => r.campaign_id !== id);
      store.events = store.events.filter((e) => !removedRecs.has(e.recipient_id));
      store.quizResponses = store.quizResponses.filter((q) => !removedRecs.has(q.recipient_id));
      saveStore(store);
      return { message: 'Campaign deleted' } as T;
    }

    if (pathname === '/api/admin/templates' && method === 'GET') {
      let list = [...store.templates];
      const tplType = params.get('template_type');
      const cat = params.get('category');
      const diff = params.get('difficulty');
      const active = params.get('active');
      if (tplType && tplType !== 'all') list = list.filter((t) => (t.template_type || 'phishing') === tplType);
      if (cat && cat !== 'all') list = list.filter((t) => t.category === cat);
      if (diff && diff !== 'all') list = list.filter((t) => t.difficulty === diff);
      if (active === 'true') list = list.filter((t) => t.is_active === 1);
      return {
        templates: list.map((t) => ({
          ...t,
          template_type: t.template_type || 'phishing',
        })),
      } as T;
    }

    if (pathname === '/api/admin/templates' && method === 'POST') {
      const tplId = store.nextTemplateId++;
      const newTpl: StoredTemplate = {
        id: tplId,
        title: body.title,
        template_type: body.template_type === 'non_phishing' ? 'non_phishing' : 'phishing',
        category: body.category,
        difficulty: body.difficulty,
        scenario: body.scenario,
        sender_name: body.sender_name,
        sender_address: body.sender_address,
        email_subject: body.email_subject,
        email_body: body.email_body,
        has_link: body.has_link ? 1 : 0,
        has_attachment: body.has_attachment ? 1 : 0,
        collects_credentials: body.collects_credentials ? 1 : 0,
        red_flags: body.red_flags || [],
        teachable_content: body.teachable_content,
        correct_action: body.correct_action,
        is_active: 1,
        created_at: new Date().toISOString(),
        quiz: {
          id: tplId,
          question_text: body.quiz.question_text,
          options: body.quiz.options,
          correct_option_index: Number(body.quiz.correct_option_index),
          explanation: body.quiz.explanation,
        },
      };
      store.templates.unshift(newTpl);
      saveStore(store);
      return { template: newTpl } as T;
    }

    const tplMatch = pathname.match(/^\/api\/admin\/templates\/(\d+)$/);
    if (tplMatch && method === 'PATCH') {
      const id = Number(tplMatch[1]);
      const tpl = store.templates.find((t) => t.id === id);
      if (!tpl) throw new StaticHttpError('Template not found', 404);
      Object.assign(tpl, {
        ...(body.title !== undefined ? { title: body.title } : {}),
        ...(body.template_type !== undefined
          ? { template_type: body.template_type === 'non_phishing' ? 'non_phishing' : 'phishing' }
          : {}),
        ...(body.category !== undefined ? { category: body.category } : {}),
        ...(body.difficulty !== undefined ? { difficulty: body.difficulty } : {}),
        ...(body.scenario !== undefined ? { scenario: body.scenario } : {}),
        ...(body.sender_name !== undefined ? { sender_name: body.sender_name } : {}),
        ...(body.sender_address !== undefined ? { sender_address: body.sender_address } : {}),
        ...(body.email_subject !== undefined ? { email_subject: body.email_subject } : {}),
        ...(body.email_body !== undefined ? { email_body: body.email_body } : {}),
        ...(body.has_link !== undefined ? { has_link: body.has_link ? 1 : 0 } : {}),
        ...(body.has_attachment !== undefined ? { has_attachment: body.has_attachment ? 1 : 0 } : {}),
        ...(body.red_flags !== undefined ? { red_flags: body.red_flags } : {}),
        ...(body.teachable_content !== undefined ? { teachable_content: body.teachable_content } : {}),
        ...(body.correct_action !== undefined ? { correct_action: body.correct_action } : {}),
        ...(body.is_active !== undefined ? { is_active: body.is_active ? 1 : 0 } : {}),
      });
      if (body.quiz) {
        Object.assign(tpl.quiz, body.quiz);
      }
      saveStore(store);
      return { template: tpl } as T;
    }

    if (pathname === '/api/admin/users' && method === 'GET') {
      let users = [...store.users];
      const role = params.get('role');
      const dept = params.get('department');
      const userType = params.get('user_type');
      const search = params.get('search')?.toLowerCase();
      if (role && role !== 'all') users = users.filter((u) => u.role === role);
      if (dept && dept !== 'all') users = users.filter((u) => u.department === dept);
      if (userType && userType !== 'all') users = users.filter((u) => u.user_type === userType);
      if (search) {
        users = users.filter(
          (u) => u.full_name.toLowerCase().includes(search) || u.email.toLowerCase().includes(search)
        );
      }
      const departments = Array.from(
        new Set(store.users.map((u) => u.department).filter((d): d is string => Boolean(d)))
      ).sort();
      return { users: users.map(sanitizeUser), departments } as T;
    }

    if (pathname === '/api/admin/users' && method === 'POST') {
      const email = String(body.email || '').trim().toLowerCase();
      if (store.users.some((u) => u.email.toLowerCase() === email)) {
        throw new StaticHttpError('An account with this email already exists', 409);
      }
      const newUser: StoredUser = {
        id: store.nextUserId++,
        full_name: String(body.full_name).trim(),
        email,
        password: String(body.password || 'Learner@123'),
        role: body.role || 'learner',
        department: body.department || null,
        user_type: body.user_type || null,
        batch_or_grade: body.batch_or_grade || null,
        is_active: 1,
        created_at: new Date().toISOString(),
      };
      store.users.push(newUser);
      saveStore(store);
      return { user: sanitizeUser(newUser) } as T;
    }

    const userMatch = pathname.match(/^\/api\/admin\/users\/(\d+)$/);
    if (userMatch && method === 'PATCH') {
      const id = Number(userMatch[1]);
      const user = store.users.find((u) => u.id === id);
      if (!user) throw new StaticHttpError('User not found', 404);
      Object.assign(user, {
        ...(body.full_name !== undefined ? { full_name: body.full_name } : {}),
        ...(body.role !== undefined ? { role: body.role } : {}),
        ...(body.department !== undefined ? { department: body.department } : {}),
        ...(body.user_type !== undefined ? { user_type: body.user_type } : {}),
        ...(body.batch_or_grade !== undefined ? { batch_or_grade: body.batch_or_grade } : {}),
        ...(body.is_active !== undefined ? { is_active: body.is_active ? 1 : 0 } : {}),
      });
      saveStore(store);
      return { user: sanitizeUser(user) } as T;
    }

    const campAnalyticsMatch = pathname.match(/^\/api\/admin\/(?:analytics\/campaign|campaigns)\/(\d+)$/);
    if (campAnalyticsMatch && method === 'GET') {
      const id = Number(campAnalyticsMatch[1]);
      const c = store.campaigns.find((camp) => camp.id === id);
      if (!c) throw new StaticHttpError('Campaign not found', 404);
      const t = store.templates.find((tpl) => tpl.id === c.template_id);
      const recs = store.recipients.filter((r) => r.campaign_id === id);
      const qRows = recs
        .map((r) => store.quizResponses.find((q) => q.recipient_id === r.id))
        .filter((q): q is StoredQuizResponse => Boolean(q));
      const metrics = computeMetrics({
        deliveredCount: recs.filter((r) => r.delivery_status === 'delivered').length,
        openedCount: recs.filter((r) => r.first_opened_at !== null).length,
        clickedCount: recs.filter((r) => r.first_clicked_at !== null).length,
        reportedCount: recs.filter((r) => r.reported_at !== null).length,
        lessonCompletedCount: recs.filter((r) => r.lesson_completed_at !== null).length,
        quizTotalCount: qRows.length,
        quizCorrectCount: qRows.filter((q) => q.is_correct === 1).length,
      });
      const recipients = recs.map((r) => {
        const u = store.users.find((usr) => usr.id === r.user_id)!;
        const qr = store.quizResponses.find((q) => q.recipient_id === r.id);
        return {
          recipient_id: r.id,
          user_id: u.id,
          full_name: u.full_name,
          email: u.email,
          department: u.department,
          user_type: u.user_type,
          delivery_status: r.delivery_status,
          delivered_at: r.delivered_at,
          first_opened_at: r.first_opened_at,
          first_clicked_at: r.first_clicked_at,
          reported_at: r.reported_at,
          lesson_completed_at: r.lesson_completed_at,
          current_state: r.current_state,
          quiz_score: qr ? (qr.is_correct === 1 ? '100%' : '0%') : null,
        };
      });
      const outcomeDistribution = [
        {
          name: 'Reported (Safe)',
          value: recipients.filter((r) => r.reported_at !== null && r.first_clicked_at === null).length,
          color: '#16A34A',
        },
        {
          name: 'Lesson Completed',
          value: recipients.filter((r) => r.lesson_completed_at !== null).length,
          color: '#2563EB',
        },
        {
          name: 'Clicked (Pending Quiz)',
          value: recipients.filter((r) => r.first_clicked_at !== null && r.lesson_completed_at === null).length,
          color: '#DC2626',
        },
        {
          name: 'Opened Only',
          value: recipients.filter(
            (r) => r.first_opened_at !== null && r.first_clicked_at === null && r.reported_at === null
          ).length,
          color: '#D97706',
        },
        {
          name: 'Unopened',
          value: recipients.filter(
            (r) => r.first_opened_at === null && r.first_clicked_at === null && r.reported_at === null
          ).length,
          color: '#64748B',
        },
      ].filter((item) => item.value > 0);

      return {
        campaign: {
          ...c,
          template_title: t?.title || 'Simulation Template',
          category: t?.category || 'General',
          difficulty: t?.difficulty || 'easy',
          sender_name: t?.sender_name || 'Campus Security',
          sender_address: t?.sender_address || 'security@campus.example',
          email_subject: t?.email_subject || c.title,
        },
        metrics,
        departmentComparison: buildDepartmentStats(store, id),
        outcomeDistribution,
        recipients,
      } as T;
    }

    const csvMatch = pathname.match(/^\/api\/admin\/analytics\/export\/(\d+)$/);
    if (csvMatch && method === 'GET') {
      const id = Number(csvMatch[1]);
      const c = store.campaigns.find((camp) => camp.id === id);
      if (!c) throw new StaticHttpError('Campaign not found', 404);
      const recs = store.recipients.filter((r) => r.campaign_id === id);
      const headers = [
        'Campaign',
        'Learner Name',
        'Email',
        'Department',
        'User Type',
        'Delivery Status',
        'Delivered At',
        'First Opened At',
        'Clicked At',
        'Reported At',
        'Lesson Completed At',
        'Quiz Result',
        'Current State',
      ];
      const rows = recs.map((r) => {
        const u = store.users.find((usr) => usr.id === r.user_id)!;
        const qr = store.quizResponses.find((q) => q.recipient_id === r.id);
        return [
          c.title,
          u.full_name,
          u.email,
          u.department || '',
          u.user_type || '',
          r.delivery_status,
          r.delivered_at || '',
          r.first_opened_at || '',
          r.first_clicked_at || '',
          r.reported_at || '',
          r.lesson_completed_at || '',
          qr ? (qr.is_correct === 1 ? 'Correct' : 'Incorrect') : 'Pending',
          r.current_state,
        ];
      });
      return buildCsvContent(headers, rows) as T;
    }
  }

  // Learner routes
  if (pathname.startsWith('/api/learner')) {
    if (currentUser.role !== 'learner') {
      throw new StaticHttpError('Forbidden: insufficient permissions', 403);
    }

    if (pathname === '/api/learner/dashboard' && method === 'GET') {
      const summary = buildLearnerSummary(store, currentUser.id);
      return {
        metrics: summary.metrics,
        badges: summary.badges,
        recentActivity: summary.recentActivity,
      } as T;
    }

    if (pathname === '/api/learner/progress' && method === 'GET') {
      return buildLearnerSummary(store, currentUser.id) as T;
    }

    if (pathname === '/api/learner/campaigns' && method === 'GET') {
      const campaigns = store.recipients
        .filter((r) => r.user_id === currentUser.id && r.delivery_status === 'delivered')
        .sort((a, b) => {
          const aKey = a.lesson_completed_at || a.reported_at || a.first_clicked_at || a.marked_safe_at || a.delivered_at || a.created_at;
          const bKey = b.lesson_completed_at || b.reported_at || b.first_clicked_at || b.marked_safe_at || b.delivered_at || b.created_at;
          return bKey.localeCompare(aKey) || b.id - a.id;
        })
        .map((r) => {
          const c = store.campaigns.find((camp) => camp.id === r.campaign_id);
          const t = c ? store.templates.find((tpl) => tpl.id === c.template_id) : undefined;
          const qr = store.quizResponses.find((q) => q.recipient_id === r.id);
          const { outcome, isSubmitted } = classifyLearnerCampaignOutcome({
            first_clicked_at: r.first_clicked_at,
            reported_at: r.reported_at,
            marked_safe_at: r.marked_safe_at ?? null,
            lesson_completed_at: r.lesson_completed_at,
          });
          return {
            recipient_id: r.id,
            campaign_id: r.campaign_id,
            campaign_title: c?.title || 'Simulation Campaign',
            campaign_status: c?.status || 'active',
            template_title: t?.title || 'Simulation Template',
            template_type: t?.template_type || 'phishing',
            category: t?.category || 'General',
            difficulty: t?.difficulty || 'easy',
            scenario: t?.scenario || '',
            sender_name: t?.sender_name || 'Campus Security',
            sender_address: t?.sender_address || 'security@campus.example',
            email_subject: t?.email_subject || c?.title || 'Simulation Email',
            delivered_at: r.delivered_at,
            first_opened_at: r.first_opened_at,
            first_clicked_at: r.first_clicked_at,
            reported_at: r.reported_at,
            marked_safe_at: r.marked_safe_at ?? null,
            lesson_completed_at: r.lesson_completed_at,
            current_state: r.current_state,
            is_submitted: isSubmitted,
            outcome,
            red_flags: t?.red_flags || [],
            teachable_content: t?.teachable_content || '',
            correct_action: t?.correct_action || '',
            quiz: t?.quiz
              ? {
                  question_text: t.quiz.question_text,
                  options: t.quiz.options,
                  selected_option: qr ? qr.selected_option : null,
                  correct_option_index: t.quiz.correct_option_index,
                  is_correct: qr ? qr.is_correct === 1 : null,
                  explanation: t.quiz.explanation,
                }
              : null,
          };
        });
      return { campaigns } as T;
    }

    if (pathname === '/api/learner/inbox' && method === 'GET') {
      const emails = store.recipients
        .filter((r) => r.user_id === currentUser.id && !r.deleted_by_learner)
        .sort((a, b) => (b.delivered_at || b.created_at).localeCompare(a.delivered_at || a.created_at))
        .map((r) => {
          const c = store.campaigns.find((camp) => camp.id === r.campaign_id)!;
          const t = store.templates.find((tpl) => tpl.id === c.template_id)!;
          return {
            recipient_id: r.id,
            campaign_id: r.campaign_id,
            campaign_title: c.title,
            template_type: t.template_type || 'phishing',
            sender_name: t.sender_name,
            sender_address: t.sender_address,
            email_subject: t.email_subject,
            email_body: t.email_body,
            preview: t.email_body.replace(/\s+/g, ' ').slice(0, 110) + '…',
            category: t.category,
            difficulty: t.difficulty,
            has_link: t.has_link,
            has_attachment: t.has_attachment,
            collects_credentials: t.collects_credentials,
            delivery_status: r.delivery_status,
            delivered_at: r.delivered_at,
            first_opened_at: r.first_opened_at,
            first_clicked_at: r.first_clicked_at,
            reported_at: r.reported_at,
            marked_safe_at: r.marked_safe_at ?? null,
            lesson_completed_at: r.lesson_completed_at,
            current_state: r.current_state,
            is_unread: r.first_opened_at === null,
          };
        });
      return { emails } as T;
    }

    const inboxMatch = pathname.match(/^\/api\/learner\/inbox\/(\d+)(?:\/([a-z-]+))?$/);
    if (inboxMatch) {
      const recipientId = Number(inboxMatch[1]);
      const action = inboxMatch[2] || '';
      const rec = store.recipients.find((r) => r.id === recipientId && r.user_id === currentUser.id);
      if (!rec) throw new StaticHttpError('Simulation email not found', 404);
      const camp = store.campaigns.find((c) => c.id === rec.campaign_id)!;
      const tpl = store.templates.find((t) => t.id === camp.template_id)!;
      const nowIso = new Date().toISOString();

      if (!action && method === 'GET') {
        const qr = store.quizResponses.find((q) => q.recipient_id === rec.id) || null;
        return {
          email: {
            recipient_id: rec.id,
            campaign_id: rec.campaign_id,
            campaign_title: camp.title,
            template_title: tpl.title,
            template_type: tpl.template_type || 'phishing',
            category: tpl.category,
            difficulty: tpl.difficulty,
            scenario: tpl.scenario,
            sender_name: tpl.sender_name,
            sender_address: tpl.sender_address,
            email_subject: tpl.email_subject,
            email_body: tpl.email_body,
            has_link: tpl.has_link,
            has_attachment: tpl.has_attachment,
            collects_credentials: tpl.collects_credentials,
            red_flags: tpl.red_flags,
            teachable_content: tpl.teachable_content,
            correct_action: tpl.correct_action,
            delivered_at: rec.delivered_at,
            first_opened_at: rec.first_opened_at,
            first_clicked_at: rec.first_clicked_at,
            reported_at: rec.reported_at,
            marked_safe_at: rec.marked_safe_at ?? null,
            lesson_completed_at: rec.lesson_completed_at,
            current_state: rec.current_state,
          },
          quiz: {
            id: tpl.quiz.id,
            question_text: tpl.quiz.question_text,
            options: tpl.quiz.options,
            ...(qr
              ? {
                  answered: true,
                  selected_option: qr.selected_option,
                  is_correct: qr.is_correct === 1,
                  correct_option_index: tpl.quiz.correct_option_index,
                  explanation: tpl.quiz.explanation,
                  answered_at: qr.answered_at,
                }
              : { answered: false }),
          },
        } as T;
      }

      if (!action && method === 'DELETE') {
        rec.deleted_by_learner = true;
        store.events.push({
          id: store.nextEventId++,
          recipient_id: rec.id,
          event_type: 'deleted_email',
          event_time: nowIso,
          metadata: null,
        });
        saveStore(store);
        return { message: 'Email removed from inbox' } as T;
      }

      if (action === 'open' && method === 'POST') {
        if (!rec.first_opened_at) rec.first_opened_at = nowIso;
        if (rec.current_state === 'delivered') rec.current_state = 'opened';
        store.events.push({
          id: store.nextEventId++,
          recipient_id: rec.id,
          event_type: 'email_opened',
          event_time: nowIso,
          metadata: null,
        });
        saveStore(store);
        return { ok: true } as T;
      }

      if ((action === 'click' || action === 'attachment') && method === 'POST') {
        if (rec.reported_at || rec.marked_safe_at) {
          throw new StaticHttpError(
            'This task is already completed and locked. You cannot change your response.',
            409
          );
        }
        if (!rec.first_opened_at) rec.first_opened_at = nowIso;
        const firstClick = !rec.first_clicked_at;
        const firstComplete = !rec.lesson_completed_at;
        if (firstClick) rec.first_clicked_at = nowIso;
        if (firstComplete) rec.lesson_completed_at = nowIso;
        rec.current_state = 'lesson_completed';

        if (firstClick) {
          store.events.push({
            id: store.nextEventId++,
            recipient_id: rec.id,
            event_type: action === 'click' ? 'link_clicked' : 'attachment_opened',
            event_time: nowIso,
            metadata: null,
          });
          store.events.push({
            id: store.nextEventId++,
            recipient_id: rec.id,
            event_type: 'lesson_viewed',
            event_time: nowIso,
            metadata: null,
          });
        }
        if (firstComplete) {
          store.events.push({
            id: store.nextEventId++,
            recipient_id: rec.id,
            event_type: 'lesson_completed',
            event_time: nowIso,
            metadata: JSON.stringify({ trigger: action === 'click' ? 'link_clicked' : 'attachment_opened' }),
          });
        }
        saveStore(store);
        return { redirectTo: `/simulation/teachable/${rec.id}` } as T;
      }

      if (action === 'report' && method === 'POST') {
        if (
          isInboxDecisionLocked({
            first_clicked_at: rec.first_clicked_at,
            reported_at: rec.reported_at,
            marked_safe_at: rec.marked_safe_at,
            lesson_completed_at: rec.lesson_completed_at,
          })
        ) {
          throw new StaticHttpError(
            'This task is already completed and locked. You cannot change your response.',
            409
          );
        }
        const existingQuiz = store.quizResponses.find((q) => q.recipient_id === rec.id) || null;
        const hasBodyOption =
          body.selected_option !== undefined &&
          body.selected_option !== null &&
          Number.isInteger(Number(body.selected_option)) &&
          Number(body.selected_option) >= 0 &&
          Number(body.selected_option) <= 3;

        if (tpl.quiz && !hasBodyOption && !existingQuiz) {
          throw new StaticHttpError(
            'Please select an answer in the Quick Micro-Quiz before submitting your report.',
            400
          );
        }

        const reportedBeforeClick = rec.first_clicked_at === null;
        if (!rec.first_opened_at) rec.first_opened_at = nowIso;

        const resolvedOption = hasBodyOption
          ? Number(body.selected_option)
          : existingQuiz?.selected_option;
        const isCorrect =
          tpl.quiz && resolvedOption !== undefined
            ? resolvedOption === tpl.quiz.correct_option_index
            : null;

        if (tpl.quiz && hasBodyOption && resolvedOption !== undefined && isCorrect !== null) {
          if (existingQuiz) {
            existingQuiz.selected_option = resolvedOption;
            existingQuiz.is_correct = isCorrect ? 1 : 0;
            existingQuiz.answered_at = nowIso;
          } else {
            store.quizResponses.push({
              id: store.nextQuizResponseId++,
              recipient_id: rec.id,
              question_id: tpl.quiz.id,
              selected_option: resolvedOption,
              is_correct: isCorrect ? 1 : 0,
              answered_at: nowIso,
            });
          }
        }

        if (!reportedBeforeClick && tpl.quiz && resolvedOption !== undefined && !rec.lesson_completed_at) {
          rec.lesson_completed_at = nowIso;
          store.events.push({
            id: store.nextEventId++,
            recipient_id: rec.id,
            event_type: 'lesson_completed',
            event_time: nowIso,
            metadata: JSON.stringify({ is_correct: Boolean(isCorrect), via_report: true }),
          });
        }

        if (!rec.reported_at) {
          rec.reported_at = nowIso;
          rec.current_state =
            rec.lesson_completed_at || (!reportedBeforeClick && tpl.quiz && resolvedOption !== undefined)
              ? 'lesson_completed'
              : 'reported';
          store.events.push({
            id: store.nextEventId++,
            recipient_id: rec.id,
            event_type: 'reported_phishing',
            event_time: nowIso,
            metadata: JSON.stringify({
              reported_before_click: reportedBeforeClick,
              quiz_answered: Boolean(tpl.quiz && resolvedOption !== undefined),
            }),
          });
        }

        saveStore(store);
        const isNonPhishing = tpl.template_type === 'non_phishing';
        return {
          reportedBeforeClick,
          isNonPhishing,
          message: isNonPhishing
            ? 'Report recorded. Note: This was a legitimate Non-Phishing example—review the verification cues to spot safe messages.'
            : 'Great job — you identified this as a phishing simulation.',
          redirectTo: `/simulation/reported/${rec.id}`,
          quizResult:
            tpl.quiz && resolvedOption !== undefined
              ? {
                  selected_option: resolvedOption,
                  is_correct: Boolean(isCorrect),
                  correct_option_index: tpl.quiz.correct_option_index,
                  explanation: tpl.quiz.explanation,
                }
              : null,
        } as T;
      }

      if (action === 'mark-safe' && method === 'POST') {
        if (
          isInboxDecisionLocked({
            first_clicked_at: rec.first_clicked_at,
            reported_at: rec.reported_at,
            marked_safe_at: rec.marked_safe_at,
            lesson_completed_at: rec.lesson_completed_at,
          })
        ) {
          throw new StaticHttpError(
            'This task is already completed and locked. You cannot change your response.',
            409
          );
        }

        const existingQuiz = store.quizResponses.find((q) => q.recipient_id === rec.id) || null;
        const hasBodyOption =
          body.selected_option !== undefined &&
          body.selected_option !== null &&
          Number.isInteger(Number(body.selected_option)) &&
          Number(body.selected_option) >= 0 &&
          Number(body.selected_option) <= 3;

        if (tpl.quiz && !hasBodyOption && !existingQuiz) {
          throw new StaticHttpError(
            'Please select an answer in the Quick Micro-Quiz before marking this email as safe.',
            400
          );
        }

        const resolvedOption = hasBodyOption
          ? Number(body.selected_option)
          : existingQuiz?.selected_option;
        const isCorrect =
          tpl.quiz && resolvedOption !== undefined
            ? resolvedOption === tpl.quiz.correct_option_index
            : null;

        if (tpl.quiz && hasBodyOption && resolvedOption !== undefined && isCorrect !== null) {
          if (existingQuiz) {
            existingQuiz.selected_option = resolvedOption;
            existingQuiz.is_correct = isCorrect ? 1 : 0;
            existingQuiz.answered_at = nowIso;
          } else {
            store.quizResponses.push({
              id: store.nextQuizResponseId++,
              recipient_id: rec.id,
              question_id: tpl.quiz.id,
              selected_option: resolvedOption,
              is_correct: isCorrect ? 1 : 0,
              answered_at: nowIso,
            });
          }
        }

        if (!rec.first_opened_at) rec.first_opened_at = nowIso;
        rec.marked_safe_at = nowIso;
        store.events.push({
          id: store.nextEventId++,
          recipient_id: rec.id,
          event_type: 'marked_safe',
          event_time: nowIso,
          metadata: JSON.stringify({
            quiz_answered: Boolean(tpl.quiz && resolvedOption !== undefined),
          }),
        });
        saveStore(store);
        const isNonPhishing = tpl.template_type === 'non_phishing';
        return {
          isNonPhishing,
          message: isNonPhishing
            ? 'Great judgment — this was a legitimate Non-Phishing email with verified sender details and no risky credential requests.'
            : 'Marked as safe. Note: This message is actually a controlled phishing simulation — inspect the sender address and urgency cues carefully!',
          teachableUrl: `/simulation/teachable/${rec.id}`,
          quizResult:
            tpl.quiz && resolvedOption !== undefined
              ? {
                  selected_option: resolvedOption,
                  is_correct: Boolean(isCorrect),
                  correct_option_index: tpl.quiz.correct_option_index,
                  explanation: tpl.quiz.explanation,
                }
              : null,
        } as T;
      }

      if (action === 'quiz' && method === 'POST') {
        const selectedOption = Number(body.selected_option);
        const isCorrect = selectedOption === tpl.quiz.correct_option_index;
        const existing = store.quizResponses.find((q) => q.recipient_id === rec.id);
        if (existing) {
          existing.selected_option = selectedOption;
          existing.is_correct = isCorrect ? 1 : 0;
          existing.answered_at = nowIso;
        } else {
          store.quizResponses.push({
            id: store.nextQuizResponseId++,
            recipient_id: rec.id,
            question_id: tpl.quiz.id,
            selected_option: selectedOption,
            is_correct: isCorrect ? 1 : 0,
            answered_at: nowIso,
          });
        }
        if (!rec.lesson_completed_at) rec.lesson_completed_at = nowIso;
        rec.current_state = 'lesson_completed';
        store.events.push({
          id: store.nextEventId++,
          recipient_id: rec.id,
          event_type: 'lesson_completed',
          event_time: nowIso,
          metadata: JSON.stringify({ is_correct: isCorrect }),
        });
        saveStore(store);
        return {
          selected_option: selectedOption,
          is_correct: isCorrect,
          correct_option_index: tpl.quiz.correct_option_index,
          explanation: tpl.quiz.explanation,
        } as T;
      }
    }
  }

  throw new StaticHttpError(`Endpoint not handled: ${method} ${pathname}`, 404);
}
