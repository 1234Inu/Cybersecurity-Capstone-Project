import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeLearnerBadges,
  computeMetrics,
  computeResilienceProfile,
} from './analytics.ts';

test('computeMetrics handles zero counts safely', () => {
  const result = computeMetrics({
    deliveredCount: 0,
    openedCount: 0,
    clickedCount: 0,
    reportedCount: 0,
    lessonCompletedCount: 0,
    quizTotalCount: 0,
    quizCorrectCount: 0,
  });

  assert.equal(result.clickRate, 0);
  assert.equal(result.reportRate, 0);
  assert.equal(result.lessonCompletionRate, 0);
  assert.equal(result.quizAccuracy, 0);
  assert.equal(result.securityScore, 0);
});

test('computeMetrics computes exact rates and weighted security score', () => {
  // reportRate = 5/10 = 50% -> 25
  // lessonCompletionRate = 3/4 = 75% -> 22.5
  // quizAccuracy = 2/2 = 100% -> 20
  // securityScore = 25 + 22.5 + 20 = 67.5
  const result = computeMetrics({
    deliveredCount: 10,
    openedCount: 8,
    clickedCount: 4,
    reportedCount: 5,
    lessonCompletedCount: 3,
    quizTotalCount: 2,
    quizCorrectCount: 2,
  });

  assert.equal(result.clickRate, 40);
  assert.equal(result.reportRate, 50);
  assert.equal(result.lessonCompletionRate, 75);
  assert.equal(result.quizAccuracy, 100);
  assert.equal(result.securityScore, 67.5);
});

test('computeLearnerBadges unlocks Phishing Resilience milestone badges and clamps progress accurately', () => {
  const allEarned = computeLearnerBadges({
    deliveredCount: 5,
    reportedCount: 4,
    clickedCount: 1,
    lessonCompletedCount: 3,
    quizCorrectCount: 3,
    reportedWithoutClickingCount: 3,
    consecutiveZeroClickCount: 4,
    hardReportedWithoutClickCount: 1,
  });

  assert.equal(allEarned.length, 6);
  assert.equal(allEarned.every((b) => b.earned), true);
  assert.equal(
    allEarned.every((b) => b.progressCurrent === b.progressTarget),
    true
  );

  const partial = computeLearnerBadges({
    deliveredCount: 2,
    reportedCount: 1,
    clickedCount: 0,
    lessonCompletedCount: 1,
    quizCorrectCount: 0,
    reportedWithoutClickingCount: 1,
    consecutiveZeroClickCount: 1,
    hardReportedWithoutClickCount: 0,
  });

  assert.equal(partial.find((b) => b.id === 'first-report')?.earned, true);
  assert.equal(partial.find((b) => b.id === 'phishing-detective')?.earned, false);
  assert.equal(partial.find((b) => b.id === 'phishing-detective')?.progressCurrent, 1);
  assert.equal(partial.find((b) => b.id === 'zero-click-streak')?.earned, false);
  assert.equal(partial.find((b) => b.id === 'rapid-spotter')?.earned, false);
  assert.equal(partial.find((b) => b.id === 'security-scholar')?.earned, false);
  assert.equal(partial.find((b) => b.id === 'resilience-champion')?.earned, false);
});

test('computeResilienceProfile calculates rank tier and next closest milestone', () => {
  const starterBadges = computeLearnerBadges({
    deliveredCount: 0,
    reportedCount: 0,
    clickedCount: 0,
    lessonCompletedCount: 0,
    quizCorrectCount: 0,
    reportedWithoutClickingCount: 0,
    consecutiveZeroClickCount: 0,
  });
  const novice = computeResilienceProfile(starterBadges);
  assert.equal(novice.rankTitle, 'Resilience Novice');
  assert.equal(novice.earnedCount, 0);
  assert.equal(novice.totalCount, 6);
  assert.equal(novice.completionPercent, 0);

  const midBadges = computeLearnerBadges({
    deliveredCount: 3,
    reportedCount: 2,
    clickedCount: 0,
    lessonCompletedCount: 1,
    quizCorrectCount: 1,
    reportedWithoutClickingCount: 2,
    consecutiveZeroClickCount: 2,
    hardReportedWithoutClickCount: 0,
  });
  const defender = computeResilienceProfile(midBadges);
  assert.equal(defender.rankTitle, 'Phishing Defender');
  assert.equal(defender.earnedCount, 2);
  assert.equal(defender.nextRankTitle, 'Cyber Guardian');
  assert.equal(defender.nextBadge?.id, 'zero-click-streak');
});
