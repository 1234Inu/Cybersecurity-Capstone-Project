import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canSubmitActionWithQuiz,
  canSubmitReportWithQuiz,
  classifyLearnerCampaignOutcome,
  filterLearnerCampaigns,
  isInboxDecisionLocked,
  summarizeLearnerCampaigns,
  type LearnerCampaignItem,
} from './learnerCampaigns';

function makeItem(overrides: Partial<LearnerCampaignItem>): LearnerCampaignItem {
  return {
    recipient_id: 1,
    campaign_id: 1,
    campaign_title: 'Test Campaign',
    campaign_status: 'completed',
    template_title: 'Test Template',
    category: 'IT Support',
    difficulty: 'easy',
    scenario: 'Test scenario',
    sender_name: 'IT Desk',
    sender_address: 'it@campus.example',
    email_subject: 'Verify account',
    delivered_at: '2026-10-05T09:00:00.000Z',
    first_opened_at: '2026-10-05T10:00:00.000Z',
    first_clicked_at: null,
    reported_at: null,
    marked_safe_at: null,
    lesson_completed_at: null,
    current_state: 'opened',
    is_submitted: false,
    outcome: 'pending',
    red_flags: ['Urgent tone'],
    teachable_content: 'Verify sender domain',
    correct_action: 'Report phishing',
    quiz: null,
    ...overrides,
  };
}

test('classifyLearnerCampaignOutcome distinguishes reported, lesson completed, clicked pending, marked safe, and pending', () => {
  assert.deepEqual(
    classifyLearnerCampaignOutcome({
      first_clicked_at: null,
      reported_at: '2026-10-05T10:20:00.000Z',
      marked_safe_at: null,
      lesson_completed_at: null,
    }),
    { outcome: 'reported_safely', isSubmitted: true }
  );

  assert.deepEqual(
    classifyLearnerCampaignOutcome({
      first_clicked_at: '2026-10-05T10:15:00.000Z',
      reported_at: null,
      marked_safe_at: null,
      lesson_completed_at: '2026-10-05T10:20:00.000Z',
    }),
    { outcome: 'lesson_completed', isSubmitted: true }
  );

  assert.deepEqual(
    classifyLearnerCampaignOutcome({
      first_clicked_at: '2026-10-05T10:15:00.000Z',
      reported_at: null,
      marked_safe_at: null,
      lesson_completed_at: null,
    }),
    { outcome: 'clicked_pending', isSubmitted: true }
  );

  assert.deepEqual(
    classifyLearnerCampaignOutcome({
      first_clicked_at: null,
      reported_at: null,
      marked_safe_at: '2026-10-05T10:15:00.000Z',
      lesson_completed_at: null,
    }),
    { outcome: 'marked_safe', isSubmitted: true }
  );

  assert.deepEqual(
    classifyLearnerCampaignOutcome({
      first_clicked_at: null,
      reported_at: null,
      marked_safe_at: null,
      lesson_completed_at: null,
    }),
    { outcome: 'pending', isSubmitted: false }
  );
});

test('summarizeLearnerCampaigns and filterLearnerCampaigns calculate accurate counts and focus categories', () => {
  const items: LearnerCampaignItem[] = [
    makeItem({
      recipient_id: 1,
      category: 'Payroll',
      reported_at: '2026-10-05T10:20:00.000Z',
      is_submitted: true,
      outcome: 'reported_safely',
    }),
    makeItem({
      recipient_id: 2,
      category: 'IT Support',
      first_clicked_at: '2026-10-06T10:00:00.000Z',
      lesson_completed_at: '2026-10-06T10:05:00.000Z',
      is_submitted: true,
      outcome: 'lesson_completed',
      quiz: {
        question_text: 'Q1',
        options: ['A', 'B', 'C', 'D'],
        selected_option: 2,
        correct_option_index: 1,
        is_correct: false,
        explanation: 'Check domain',
      },
    }),
    makeItem({
      recipient_id: 3,
      category: 'Cloud Storage',
      is_submitted: false,
      outcome: 'pending',
    }),
  ];

  const summary = summarizeLearnerCampaigns(items);
  assert.equal(summary.totalReceived, 3);
  assert.equal(summary.submittedCount, 2);
  assert.equal(summary.reportedSafelyCount, 1);
  assert.equal(summary.needsImprovementCount, 1);
  assert.equal(summary.quizAnsweredCount, 1);
  assert.equal(summary.quizPassedCount, 0);
  assert.equal(summary.pendingCount, 1);
  assert.deepEqual(summary.focusCategories, ['IT Support']);

  assert.equal(filterLearnerCampaigns(items, 'submitted').length, 2);
  assert.equal(filterLearnerCampaigns(items, 'needs_improvement').length, 1);
  assert.equal(filterLearnerCampaigns(items, 'all').length, 3);
});

test('canSubmitActionWithQuiz and canSubmitReportWithQuiz block submission until an answer is selected when quiz is unanswered', () => {
  for (const fn of [canSubmitActionWithQuiz, canSubmitReportWithQuiz]) {
    assert.equal(fn({ hasQuiz: true, alreadyAnswered: false, selectedOption: null }), false);
    assert.equal(fn({ hasQuiz: true, alreadyAnswered: false, selectedOption: undefined }), false);
    assert.equal(fn({ hasQuiz: true, alreadyAnswered: false, selectedOption: 2 }), true);
    assert.equal(fn({ hasQuiz: true, alreadyAnswered: true, selectedOption: null }), true);
    assert.equal(fn({ hasQuiz: false, alreadyAnswered: false, selectedOption: null }), true);
  }
});

test('isInboxDecisionLocked locks remaining actions after click, report, mark safe, or completion', () => {
  assert.equal(
    isInboxDecisionLocked({
      first_clicked_at: null,
      reported_at: null,
      marked_safe_at: null,
      lesson_completed_at: null,
    }),
    false
  );
  assert.equal(
    isInboxDecisionLocked({
      first_clicked_at: '2026-11-30T10:00:00.000Z',
      reported_at: null,
      marked_safe_at: null,
      lesson_completed_at: '2026-11-30T10:00:00.000Z',
    }),
    true
  );
  assert.equal(
    isInboxDecisionLocked({
      first_clicked_at: null,
      reported_at: '2026-11-30T10:00:00.000Z',
      marked_safe_at: null,
      lesson_completed_at: null,
    }),
    true
  );
  assert.equal(
    isInboxDecisionLocked({
      first_clicked_at: null,
      reported_at: null,
      marked_safe_at: '2026-11-30T10:00:00.000Z',
      lesson_completed_at: null,
    }),
    true
  );
});

test('non_phishing templates treat marked_safe as accurate judgment and reported_safely as needing review', () => {
  const items: LearnerCampaignItem[] = [
    makeItem({
      recipient_id: 10,
      template_type: 'non_phishing',
      category: 'IT Support',
      marked_safe_at: '2026-11-30T10:05:00.000Z',
      is_submitted: true,
      outcome: 'marked_safe',
    }),
    makeItem({
      recipient_id: 11,
      template_type: 'non_phishing',
      category: 'HR',
      reported_at: '2026-11-30T10:10:00.000Z',
      is_submitted: true,
      outcome: 'reported_safely',
    }),
  ];

  const summary = summarizeLearnerCampaigns(items);
  assert.equal(summary.submittedCount, 2);
  assert.equal(summary.reportedSafelyCount, 1);
  assert.equal(summary.needsImprovementCount, 1);
  assert.deepEqual(summary.focusCategories, ['HR']);
  assert.equal(filterLearnerCampaigns(items, 'needs_improvement')[0].recipient_id, 11);
});
