import { getDb } from '../db/database.ts';
import { computeLearnerBadges, computeMetrics } from '../utils/analytics.ts';

export function getOverallDashboardStats() {
  const db = getDb();

  const campaignSummary = db
    .prepare(
      `SELECT
         COUNT(*) AS totalCampaigns,
         SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) AS activeCampaigns
       FROM campaigns`
    )
    .get() as { totalCampaigns: number; activeCampaigns: number | null };

  const counts = db
    .prepare(
      `SELECT
         COUNT(*) AS totalRecipients,
         SUM(CASE WHEN delivery_status = 'delivered' THEN 1 ELSE 0 END) AS deliveredCount,
         SUM(CASE WHEN first_opened_at IS NOT NULL THEN 1 ELSE 0 END) AS openedCount,
         SUM(CASE WHEN first_clicked_at IS NOT NULL THEN 1 ELSE 0 END) AS clickedCount,
         SUM(CASE WHEN reported_at IS NOT NULL THEN 1 ELSE 0 END) AS reportedCount,
         SUM(CASE WHEN lesson_completed_at IS NOT NULL THEN 1 ELSE 0 END) AS lessonCompletedCount
       FROM campaign_recipients`
    )
    .get() as {
    totalRecipients: number;
    deliveredCount: number | null;
    openedCount: number | null;
    clickedCount: number | null;
    reportedCount: number | null;
    lessonCompletedCount: number | null;
  };

  const quizCounts = db
    .prepare(
      `SELECT
         COUNT(*) AS quizTotalCount,
         SUM(CASE WHEN is_correct = 1 THEN 1 ELSE 0 END) AS quizCorrectCount
       FROM quiz_responses`
    )
    .get() as { quizTotalCount: number; quizCorrectCount: number | null };

  const metrics = computeMetrics({
    deliveredCount: counts.deliveredCount || 0,
    openedCount: counts.openedCount || 0,
    clickedCount: counts.clickedCount || 0,
    reportedCount: counts.reportedCount || 0,
    lessonCompletedCount: counts.lessonCompletedCount || 0,
    quizTotalCount: quizCounts.quizTotalCount || 0,
    quizCorrectCount: quizCounts.quizCorrectCount || 0,
  });

  const campaignTrends = db
    .prepare(
      `SELECT
         c.id,
         c.title,
         c.status,
         c.started_at,
         c.created_at,
         t.difficulty,
         t.category,
         COUNT(cr.id) AS recipients,
         SUM(CASE WHEN cr.delivery_status = 'delivered' THEN 1 ELSE 0 END) AS delivered,
         SUM(CASE WHEN cr.first_clicked_at IS NOT NULL THEN 1 ELSE 0 END) AS clicks,
         SUM(CASE WHEN cr.reported_at IS NOT NULL THEN 1 ELSE 0 END) AS reports,
         SUM(CASE WHEN cr.lesson_completed_at IS NOT NULL THEN 1 ELSE 0 END) AS lessonsCompleted
       FROM campaigns c
       JOIN phishing_templates t ON t.id = c.template_id
       LEFT JOIN campaign_recipients cr ON cr.campaign_id = c.id
       GROUP BY c.id
       ORDER BY c.id ASC`
    )
    .all() as Array<{
    id: number;
    title: string;
    status: string;
    started_at: string | null;
    created_at: string;
    difficulty: string;
    category: string;
    recipients: number;
    delivered: number | null;
    clicks: number | null;
    reports: number | null;
    lessonsCompleted: number | null;
  }>;

  const formattedTrends = campaignTrends.map((row) => {
    const delivered = row.delivered || 0;
    const clicks = row.clicks || 0;
    const reports = row.reports || 0;
    const lessons = row.lessonsCompleted || 0;
    const m = computeMetrics({
      deliveredCount: delivered,
      openedCount: 0,
      clickedCount: clicks,
      reportedCount: reports,
      lessonCompletedCount: lessons,
      quizTotalCount: 0,
      quizCorrectCount: 0,
    });
    return {
      id: row.id,
      title: row.title,
      shortTitle: row.title.length > 22 ? row.title.slice(0, 20) + '…' : row.title,
      status: row.status,
      difficulty: row.difficulty,
      category: row.category,
      recipients: row.recipients,
      delivered,
      clicks,
      reports,
      lessonsCompleted: lessons,
      clickRate: m.clickRate,
      reportRate: m.reportRate,
      completionRate: m.lessonCompletionRate,
      created_at: row.created_at,
      started_at: row.started_at,
    };
  });

  const difficultyRows = db
    .prepare(
      `SELECT
         t.difficulty,
         SUM(CASE WHEN cr.delivery_status = 'delivered' THEN 1 ELSE 0 END) AS delivered,
         SUM(CASE WHEN cr.first_clicked_at IS NOT NULL THEN 1 ELSE 0 END) AS clicks,
         SUM(CASE WHEN cr.reported_at IS NOT NULL THEN 1 ELSE 0 END) AS reports,
         SUM(CASE WHEN cr.lesson_completed_at IS NOT NULL THEN 1 ELSE 0 END) AS lessonsCompleted
       FROM phishing_templates t
       JOIN campaigns c ON c.template_id = t.id
       JOIN campaign_recipients cr ON cr.campaign_id = c.id
       GROUP BY t.difficulty`
    )
    .all() as Array<{
    difficulty: string;
    delivered: number | null;
    clicks: number | null;
    reports: number | null;
    lessonsCompleted: number | null;
  }>;

  const difficultyStats = ['easy', 'medium', 'hard'].map((diff) => {
    const found = difficultyRows.find((r) => r.difficulty === diff);
    const m = computeMetrics({
      deliveredCount: found?.delivered || 0,
      openedCount: 0,
      clickedCount: found?.clicks || 0,
      reportedCount: found?.reports || 0,
      lessonCompletedCount: found?.lessonsCompleted || 0,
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
      totalCampaigns: campaignSummary.totalCampaigns || 0,
      activeCampaigns: campaignSummary.activeCampaigns || 0,
      totalRecipients: counts.totalRecipients || 0,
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
    departmentStats: getDepartmentAnalytics(),
    difficultyStats,
    recentCampaigns: [...formattedTrends].reverse().slice(0, 6),
  };
}

export function getDepartmentAnalytics(campaignId?: number) {
  const db = getDb();

  const whereClause = campaignId ? 'WHERE cr.campaign_id = ?' : '';
  const params = campaignId ? [campaignId] : [];

  const rows = db
    .prepare(
      `SELECT
         COALESCE(u.department, 'Unassigned') AS department,
         COUNT(cr.id) AS totalRecipients,
         SUM(CASE WHEN cr.delivery_status = 'delivered' THEN 1 ELSE 0 END) AS deliveredCount,
         SUM(CASE WHEN cr.first_opened_at IS NOT NULL THEN 1 ELSE 0 END) AS openedCount,
         SUM(CASE WHEN cr.first_clicked_at IS NOT NULL THEN 1 ELSE 0 END) AS clickedCount,
         SUM(CASE WHEN cr.reported_at IS NOT NULL THEN 1 ELSE 0 END) AS reportedCount,
         SUM(CASE WHEN cr.lesson_completed_at IS NOT NULL THEN 1 ELSE 0 END) AS lessonCompletedCount
       FROM campaign_recipients cr
       JOIN users u ON u.id = cr.user_id
       ${whereClause}
       GROUP BY COALESCE(u.department, 'Unassigned')
       ORDER BY department ASC`
    )
    .all(...params) as Array<{
    department: string;
    totalRecipients: number;
    deliveredCount: number | null;
    openedCount: number | null;
    clickedCount: number | null;
    reportedCount: number | null;
    lessonCompletedCount: number | null;
  }>;

  const quizRows = db
    .prepare(
      `SELECT
         COALESCE(u.department, 'Unassigned') AS department,
         COUNT(qr.id) AS quizTotalCount,
         SUM(CASE WHEN qr.is_correct = 1 THEN 1 ELSE 0 END) AS quizCorrectCount
       FROM quiz_responses qr
       JOIN campaign_recipients cr ON cr.id = qr.recipient_id
       JOIN users u ON u.id = cr.user_id
       ${whereClause}
       GROUP BY COALESCE(u.department, 'Unassigned')`
    )
    .all(...params) as Array<{
    department: string;
    quizTotalCount: number;
    quizCorrectCount: number | null;
  }>;

  return rows.map((row) => {
    const q = quizRows.find((qr) => qr.department === row.department);
    const metrics = computeMetrics({
      deliveredCount: row.deliveredCount || 0,
      openedCount: row.openedCount || 0,
      clickedCount: row.clickedCount || 0,
      reportedCount: row.reportedCount || 0,
      lessonCompletedCount: row.lessonCompletedCount || 0,
      quizTotalCount: q?.quizTotalCount || 0,
      quizCorrectCount: q?.quizCorrectCount || 0,
    });
    return {
      department: row.department,
      totalRecipients: row.totalRecipients,
      ...metrics,
    };
  });
}

export function getCampaignAnalyticsDetail(campaignId: number) {
  const db = getDb();

  const campaign = db
    .prepare(
      `SELECT c.*, t.title AS template_title, t.category, t.difficulty, t.sender_name, t.sender_address, t.email_subject
       FROM campaigns c
       JOIN phishing_templates t ON t.id = c.template_id
       WHERE c.id = ?`
    )
    .get(campaignId) as Record<string, unknown> | undefined;

  if (!campaign) return null;

  const counts = db
    .prepare(
      `SELECT
         COUNT(*) AS totalRecipients,
         SUM(CASE WHEN delivery_status = 'delivered' THEN 1 ELSE 0 END) AS deliveredCount,
         SUM(CASE WHEN first_opened_at IS NOT NULL THEN 1 ELSE 0 END) AS openedCount,
         SUM(CASE WHEN first_clicked_at IS NOT NULL THEN 1 ELSE 0 END) AS clickedCount,
         SUM(CASE WHEN reported_at IS NOT NULL THEN 1 ELSE 0 END) AS reportedCount,
         SUM(CASE WHEN lesson_completed_at IS NOT NULL THEN 1 ELSE 0 END) AS lessonCompletedCount
       FROM campaign_recipients WHERE campaign_id = ?`
    )
    .get(campaignId) as {
    totalRecipients: number;
    deliveredCount: number | null;
    openedCount: number | null;
    clickedCount: number | null;
    reportedCount: number | null;
    lessonCompletedCount: number | null;
  };

  const quizCounts = db
    .prepare(
      `SELECT
         COUNT(qr.id) AS quizTotalCount,
         SUM(CASE WHEN qr.is_correct = 1 THEN 1 ELSE 0 END) AS quizCorrectCount
       FROM quiz_responses qr
       JOIN campaign_recipients cr ON cr.id = qr.recipient_id
       WHERE cr.campaign_id = ?`
    )
    .get(campaignId) as { quizTotalCount: number; quizCorrectCount: number | null };

  const metrics = computeMetrics({
    deliveredCount: counts.deliveredCount || 0,
    openedCount: counts.openedCount || 0,
    clickedCount: counts.clickedCount || 0,
    reportedCount: counts.reportedCount || 0,
    lessonCompletedCount: counts.lessonCompletedCount || 0,
    quizTotalCount: quizCounts.quizTotalCount || 0,
    quizCorrectCount: quizCounts.quizCorrectCount || 0,
  });

  const recipients = db
    .prepare(
      `SELECT
         cr.id AS recipient_id,
         cr.user_id,
         u.full_name,
         u.email,
         u.department,
         u.user_type,
         cr.delivery_status,
         cr.delivered_at,
         cr.first_opened_at,
         cr.first_clicked_at,
         cr.reported_at,
         cr.lesson_completed_at,
         cr.current_state,
         qr.is_correct AS quiz_is_correct
       FROM campaign_recipients cr
       JOIN users u ON u.id = cr.user_id
       LEFT JOIN quiz_responses qr ON qr.recipient_id = cr.id
       WHERE cr.campaign_id = ?
       ORDER BY u.department, u.full_name`
    )
    .all(campaignId) as Array<{
    recipient_id: number;
    user_id: number;
    full_name: string;
    email: string;
    department: string | null;
    user_type: string | null;
    delivery_status: string;
    delivered_at: string | null;
    first_opened_at: string | null;
    first_clicked_at: string | null;
    reported_at: string | null;
    lesson_completed_at: string | null;
    current_state: string;
    quiz_is_correct: number | null;
  }>;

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
    campaign,
    metrics,
    departmentComparison: getDepartmentAnalytics(campaignId),
    outcomeDistribution,
    recipients: recipients.map((r) => ({
      ...r,
      quiz_score:
        r.quiz_is_correct === null ? null : r.quiz_is_correct === 1 ? '100%' : '0%',
    })),
  };
}

export function getLearnerProgressSummary(userId: number) {
  const db = getDb();

  const recipients = db
    .prepare(
      `SELECT
         cr.id AS recipient_id,
         cr.campaign_id,
         c.title AS campaign_title,
         t.title AS template_title,
         t.category,
         t.difficulty,
         cr.delivery_status,
         cr.delivered_at,
         cr.first_opened_at,
         cr.first_clicked_at,
         cr.reported_at,
         cr.lesson_completed_at,
         cr.current_state,
         qr.is_correct AS quiz_is_correct,
         qr.answered_at
       FROM campaign_recipients cr
       JOIN campaigns c ON c.id = cr.campaign_id
       JOIN phishing_templates t ON t.id = c.template_id
       LEFT JOIN quiz_responses qr ON qr.recipient_id = cr.id
       WHERE cr.user_id = ? AND cr.delivery_status = 'delivered'
       ORDER BY COALESCE(cr.delivered_at, cr.created_at) ASC`
    )
    .all(userId) as Array<{
    recipient_id: number;
    campaign_id: number;
    campaign_title: string;
    template_title: string;
    category: string;
    difficulty: string;
    delivery_status: string;
    delivered_at: string | null;
    first_opened_at: string | null;
    first_clicked_at: string | null;
    reported_at: string | null;
    lesson_completed_at: string | null;
    current_state: string;
    quiz_is_correct: number | null;
    answered_at: string | null;
  }>;

  const deliveredCount = recipients.length;
  const openedCount = recipients.filter((r) => r.first_opened_at !== null).length;
  const clickedCount = recipients.filter((r) => r.first_clicked_at !== null).length;
  const reportedCount = recipients.filter((r) => r.reported_at !== null).length;
  const lessonCompletedCount = recipients.filter((r) => r.lesson_completed_at !== null).length;
  const quizRows = recipients.filter((r) => r.quiz_is_correct !== null);
  const quizTotalCount = quizRows.length;
  const quizCorrectCount = quizRows.filter((r) => r.quiz_is_correct === 1).length;

  const metrics = computeMetrics({
    deliveredCount,
    openedCount,
    clickedCount,
    reportedCount,
    lessonCompletedCount,
    quizTotalCount,
    quizCorrectCount,
  });

  const reportedWithoutClickingCount = recipients.filter(
    (r) => r.reported_at !== null && r.first_clicked_at === null
  ).length;
  const hardReportedWithoutClickCount = recipients.filter(
    (r) =>
      r.difficulty === 'hard' &&
      r.reported_at !== null &&
      r.first_clicked_at === null
  ).length;

  // Compute max consecutive zero-click streak (excluding unopened simulations that haven't been interacted with yet)
  let currentStreak = 0;
  let maxStreak = 0;
  for (const r of recipients) {
    const interacted =
      r.first_opened_at !== null ||
      r.reported_at !== null ||
      r.first_clicked_at !== null;
    if (!interacted) continue;
    if (r.first_clicked_at === null) {
      currentStreak++;
      if (currentStreak > maxStreak) maxStreak = currentStreak;
    } else {
      currentStreak = 0;
    }
  }

  const badges = computeLearnerBadges({
    deliveredCount,
    reportedCount,
    clickedCount,
    lessonCompletedCount,
    quizCorrectCount,
    reportedWithoutClickingCount,
    consecutiveZeroClickCount: maxStreak,
    hardReportedWithoutClickCount,
  });

  // Build cumulative score trend across simulations
  let runningDelivered = 0;
  let runningReported = 0;
  let runningClicked = 0;
  let runningLesson = 0;
  let runningQuizTotal = 0;
  let runningQuizCorrect = 0;

  const performanceTrend = recipients.map((r, index) => {
    runningDelivered++;
    if (r.reported_at) runningReported++;
    if (r.first_clicked_at) runningClicked++;
    if (r.lesson_completed_at) runningLesson++;
    if (r.quiz_is_correct !== null) {
      runningQuizTotal++;
      if (r.quiz_is_correct === 1) runningQuizCorrect++;
    }
    const pointMetrics = computeMetrics({
      deliveredCount: runningDelivered,
      openedCount: 0,
      clickedCount: runningClicked,
      reportedCount: runningReported,
      lessonCompletedCount: runningLesson,
      quizTotalCount: runningQuizTotal,
      quizCorrectCount: runningQuizCorrect,
    });
    return {
      label: `Sim ${index + 1}`,
      campaignTitle: r.campaign_title,
      securityScore: pointMetrics.securityScore,
      reportRate: pointMetrics.reportRate,
    };
  });

  const recentActivity = db
    .prepare(
      `SELECT ie.id, ie.event_type, ie.event_time, c.title AS campaign_title, t.email_subject, cr.id AS recipient_id
       FROM interaction_events ie
       JOIN campaign_recipients cr ON cr.id = ie.recipient_id
       JOIN campaigns c ON c.id = cr.campaign_id
       JOIN phishing_templates t ON t.id = c.template_id
       WHERE cr.user_id = ?
       ORDER BY ie.event_time DESC, ie.id DESC
       LIMIT 10`
    )
    .all(userId);

  return {
    metrics,
    badges,
    performanceTrend,
    completedSimulations: recipients.filter(
      (r) => r.lesson_completed_at !== null || r.reported_at !== null
    ),
    allSimulations: recipients,
    recentActivity,
  };
}
