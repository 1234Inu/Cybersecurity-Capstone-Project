export type LearnerCampaignOutcome =
  | 'reported_safely'
  | 'lesson_completed'
  | 'clicked_pending'
  | 'marked_safe'
  | 'pending';

export interface LearnerCampaignQuizInfo {
  question_text: string;
  options: string[];
  selected_option: number | null;
  correct_option_index: number;
  is_correct: boolean | null;
  explanation: string;
}

export interface LearnerCampaignItem {
  recipient_id: number;
  campaign_id: number;
  campaign_title: string;
  campaign_status: string;
  template_title: string;
  template_type?: 'phishing' | 'non_phishing';
  category: string;
  difficulty: 'easy' | 'medium' | 'hard';
  scenario: string;
  sender_name: string;
  sender_address: string;
  email_subject: string;
  delivered_at: string | null;
  first_opened_at: string | null;
  first_clicked_at: string | null;
  reported_at: string | null;
  marked_safe_at: string | null;
  lesson_completed_at: string | null;
  current_state: string;
  is_submitted: boolean;
  outcome: LearnerCampaignOutcome;
  red_flags: string[];
  teachable_content: string;
  correct_action: string;
  quiz: LearnerCampaignQuizInfo | null;
}

export function classifyLearnerCampaignOutcome(input: {
  first_clicked_at: string | null;
  reported_at: string | null;
  marked_safe_at: string | null;
  lesson_completed_at: string | null;
}): { outcome: LearnerCampaignOutcome; isSubmitted: boolean } {
  const { first_clicked_at, reported_at, marked_safe_at, lesson_completed_at } = input;

  if (reported_at && !first_clicked_at) {
    return { outcome: 'reported_safely', isSubmitted: true };
  }
  if (lesson_completed_at) {
    return { outcome: 'lesson_completed', isSubmitted: true };
  }
  if (first_clicked_at) {
    return { outcome: 'clicked_pending', isSubmitted: true };
  }
  if (marked_safe_at) {
    return { outcome: 'marked_safe', isSubmitted: true };
  }
  return { outcome: 'pending', isSubmitted: false };
}

export function isCampaignNeedingReview(c: LearnerCampaignItem): boolean {
  const isNonPhishing = c.template_type === 'non_phishing';
  if (isNonPhishing) {
    return c.outcome === 'reported_safely' || c.quiz?.is_correct === false;
  }
  return (
    c.outcome === 'clicked_pending' ||
    c.outcome === 'marked_safe' ||
    c.first_clicked_at !== null ||
    c.quiz?.is_correct === false
  );
}

export function summarizeLearnerCampaigns(campaigns: LearnerCampaignItem[]) {
  const submitted = campaigns.filter((c) => c.is_submitted);
  const reportedSafelyCount = campaigns.filter(
    (c) =>
      (c.outcome === 'reported_safely' && c.template_type !== 'non_phishing') ||
      (c.outcome === 'marked_safe' && c.template_type === 'non_phishing')
  ).length;
  const needsImprovementItems = campaigns.filter(isCampaignNeedingReview);

  const answeredQuizzes = campaigns.filter(
    (c) => c.quiz && c.quiz.is_correct !== null
  );
  const quizPassedCount = answeredQuizzes.filter((c) => c.quiz?.is_correct === true).length;

  const focusCategories = Array.from(
    new Set(needsImprovementItems.map((c) => c.category))
  );

  return {
    totalReceived: campaigns.length,
    submittedCount: submitted.length,
    reportedSafelyCount,
    needsImprovementCount: needsImprovementItems.length,
    quizAnsweredCount: answeredQuizzes.length,
    quizPassedCount,
    pendingCount: campaigns.length - submitted.length,
    focusCategories,
  };
}

export function filterLearnerCampaigns(
  campaigns: LearnerCampaignItem[],
  filter: 'submitted' | 'needs_improvement' | 'all'
): LearnerCampaignItem[] {
  if (filter === 'submitted') {
    return campaigns.filter((c) => c.is_submitted);
  }
  if (filter === 'needs_improvement') {
    return campaigns.filter(isCampaignNeedingReview);
  }
  return campaigns;
}

export function canSubmitActionWithQuiz(input: {
  hasQuiz: boolean;
  alreadyAnswered: boolean;
  selectedOption: number | null | undefined;
}): boolean {
  if (!input.hasQuiz || input.alreadyAnswered) {
    return true;
  }
  return (
    typeof input.selectedOption === 'number' &&
    Number.isInteger(input.selectedOption) &&
    input.selectedOption >= 0 &&
    input.selectedOption <= 3
  );
}

export const canSubmitReportWithQuiz = canSubmitActionWithQuiz;

export function isInboxDecisionLocked(input: {
  first_clicked_at: string | null | undefined;
  reported_at: string | null | undefined;
  marked_safe_at: string | null | undefined;
  lesson_completed_at: string | null | undefined;
}): boolean {
  return Boolean(
    input.first_clicked_at ||
      input.reported_at ||
      input.marked_safe_at ||
      input.lesson_completed_at
  );
}
