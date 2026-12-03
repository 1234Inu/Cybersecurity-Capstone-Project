export interface MetricCounts {
  deliveredCount: number;
  openedCount: number;
  clickedCount: number;
  reportedCount: number;
  lessonCompletedCount: number;
  quizTotalCount: number;
  quizCorrectCount: number;
}

export interface ComputedMetrics extends MetricCounts {
  clickRate: number;
  reportRate: number;
  lessonCompletionRate: number;
  quizAccuracy: number;
  securityScore: number;
}

function roundToOne(value: number): number {
  return Math.round(value * 10) / 10;
}

export function computeMetrics(counts: MetricCounts): ComputedMetrics {
  const delivered = Math.max(0, counts.deliveredCount);
  const clicked = Math.max(0, counts.clickedCount);
  const reported = Math.max(0, counts.reportedCount);
  const lessonCompleted = Math.max(0, counts.lessonCompletedCount);
  const quizTotal = Math.max(0, counts.quizTotalCount);
  const quizCorrect = Math.max(0, counts.quizCorrectCount);

  const clickRate = delivered > 0 ? roundToOne((clicked / delivered) * 100) : 0;
  const reportRate = delivered > 0 ? roundToOne((reported / delivered) * 100) : 0;
  const lessonCompletionRate =
    clicked > 0 ? roundToOne((lessonCompleted / clicked) * 100) : 0;
  const quizAccuracy =
    quizTotal > 0 ? roundToOne((quizCorrect / quizTotal) * 100) : 0;

  const rawScore =
    reportRate * 0.5 + lessonCompletionRate * 0.3 + quizAccuracy * 0.2;
  const securityScore = roundToOne(Math.min(100, Math.max(0, rawScore)));

  return {
    ...counts,
    clickRate,
    reportRate,
    lessonCompletionRate,
    quizAccuracy,
    securityScore,
  };
}

export type BadgeTier = 'bronze' | 'silver' | 'gold' | 'platinum';

export interface LearnerBadge {
  id: string;
  name: string;
  description: string;
  criteria: string;
  tier: BadgeTier;
  progressCurrent: number;
  progressTarget: number;
  progressLabel: string;
  earned: boolean;
}

export interface LearnerBadgeInput {
  deliveredCount: number;
  reportedCount: number;
  clickedCount: number;
  lessonCompletedCount: number;
  quizCorrectCount: number;
  reportedWithoutClickingCount: number;
  consecutiveZeroClickCount: number;
  hardReportedWithoutClickCount?: number;
}

function clampProgress(value: number, target: number): number {
  return Math.max(0, Math.min(target, value));
}

export function computeLearnerBadges(input: LearnerBadgeInput): LearnerBadge[] {
  const hardCleanReports = input.hardReportedWithoutClickCount ?? 0;
  const scholarProgress =
    clampProgress(input.lessonCompletedCount, 2) + clampProgress(input.quizCorrectCount, 2);

  return [
    {
      id: 'first-report',
      name: 'First Line of Defense',
      description: 'Reported your first simulated phishing email to protect the organization.',
      criteria: 'Accurately report 1 phishing simulation.',
      tier: 'bronze',
      progressCurrent: clampProgress(input.reportedCount, 1),
      progressTarget: 1,
      progressLabel: `${clampProgress(input.reportedCount, 1)} / 1 report`,
      earned: input.reportedCount >= 1,
    },
    {
      id: 'phishing-detective',
      name: 'Phishing Detective',
      description: 'Identified and reported multiple phishing lures without clicking any links.',
      criteria: 'Report 2 simulations before clicking any link or attachment.',
      tier: 'silver',
      progressCurrent: clampProgress(input.reportedWithoutClickingCount, 2),
      progressTarget: 2,
      progressLabel: `${clampProgress(input.reportedWithoutClickingCount, 2)} / 2 clean reports`,
      earned: input.reportedWithoutClickingCount >= 2,
    },
    {
      id: 'zero-click-streak',
      name: 'Zero-Click Streak',
      description: 'Demonstrated steady caution across consecutive phishing simulations.',
      criteria: 'Handle 3 consecutive simulations without clicking a phishing link.',
      tier: 'silver',
      progressCurrent: clampProgress(input.consecutiveZeroClickCount, 3),
      progressTarget: 3,
      progressLabel: `${clampProgress(input.consecutiveZeroClickCount, 3)} / 3 streak`,
      earned: input.consecutiveZeroClickCount >= 3,
    },
    {
      id: 'rapid-spotter',
      name: 'Precision Reporter',
      description: 'Consistently caught suspicious emails before interacting with risky links.',
      criteria: 'Report 3 simulations accurately without clicking.',
      tier: 'gold',
      progressCurrent: clampProgress(input.reportedWithoutClickingCount, 3),
      progressTarget: 3,
      progressLabel: `${clampProgress(input.reportedWithoutClickingCount, 3)} / 3 clean reports`,
      earned: input.reportedWithoutClickingCount >= 3,
    },
    {
      id: 'security-scholar',
      name: 'Security Scholar',
      description: 'Paired real reporting instincts with sharp Quick Micro-Quiz accuracy.',
      criteria: 'Complete 2 lessons and answer 2 micro-quizzes correctly.',
      tier: 'gold',
      progressCurrent: scholarProgress,
      progressTarget: 4,
      progressLabel: `${clampProgress(input.quizCorrectCount, 2)}/2 quizzes · ${clampProgress(input.lessonCompletedCount, 2)}/2 lessons`,
      earned: input.lessonCompletedCount >= 2 && input.quizCorrectCount >= 2,
    },
    {
      id: 'resilience-champion',
      name: 'Resilience Sentinel',
      description: 'Detected and reported an advanced Hard-difficulty spear-phishing simulation.',
      criteria: 'Accurately report 1 Hard-difficulty phishing email without clicking.',
      tier: 'platinum',
      progressCurrent: clampProgress(hardCleanReports, 1),
      progressTarget: 1,
      progressLabel: `${clampProgress(hardCleanReports, 1)} / 1 hard simulation`,
      earned: hardCleanReports >= 1,
    },
  ];
}

export interface ResilienceProfile {
  rankTitle: string;
  nextRankTitle: string | null;
  earnedCount: number;
  totalCount: number;
  completionPercent: number;
  nextBadge: LearnerBadge | null;
}

export function computeResilienceProfile(badges: LearnerBadge[]): ResilienceProfile {
  const totalCount = badges.length;
  const earnedCount = badges.filter((b) => b.earned).length;
  const completionPercent = totalCount > 0 ? Math.round((earnedCount / totalCount) * 100) : 0;

  let rankTitle = 'Resilience Novice';
  let nextRankTitle: string | null = 'Threat Spotter';
  if (earnedCount >= 6) {
    rankTitle = 'Phishing Sentinel';
    nextRankTitle = null;
  } else if (earnedCount >= 4) {
    rankTitle = 'Cyber Guardian';
    nextRankTitle = 'Phishing Sentinel';
  } else if (earnedCount >= 2) {
    rankTitle = 'Phishing Defender';
    nextRankTitle = 'Cyber Guardian';
  } else if (earnedCount >= 1) {
    rankTitle = 'Threat Spotter';
    nextRankTitle = 'Phishing Defender';
  }

  const unearned = badges.filter((b) => !b.earned);
  const nextBadge =
    unearned.length > 0
      ? [...unearned].sort((a, b) => {
          const ratioA = a.progressTarget > 0 ? a.progressCurrent / a.progressTarget : 0;
          const ratioB = b.progressTarget > 0 ? b.progressCurrent / b.progressTarget : 0;
          return ratioB - ratioA;
        })[0]
      : null;

  return {
    rankTitle,
    nextRankTitle,
    earnedCount,
    totalCount,
    completionPercent,
    nextBadge,
  };
}
