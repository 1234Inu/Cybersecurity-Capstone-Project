import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  ExternalLink,
  Flag,
  Inbox,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { DashboardSkeleton } from '../../components/SkeletonLoader';
import { DifficultyLabel, TemplateTypeBadge } from '../../components/StatusBadge';
import { useToast } from '../../context/ToastContext';
import { LearnerLayout } from '../../layouts/LearnerLayout';
import { apiRequest } from '../../services/api';
import { formatPercent, formatShortDate } from '../../utils/formatting';
import {
  filterLearnerCampaigns,
  summarizeLearnerCampaigns,
  type LearnerCampaignItem,
  type LearnerCampaignOutcome,
} from '../../utils/learnerCampaigns';

const OUTCOME_BADGE: Record<
  LearnerCampaignOutcome,
  { label: string; className: string }
> = {
  reported_safely: {
    label: 'Reported Safely',
    className: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  lesson_completed: {
    label: 'Lesson Completed',
    className: 'bg-blue-50 text-blue-700 border-blue-200',
  },
  clicked_pending: {
    label: 'Clicked · Not Reported',
    className: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  marked_safe: {
    label: 'Marked Safe (Missed)',
    className: 'bg-red-50 text-red-700 border-red-200',
  },
  pending: {
    label: 'Pending in Inbox',
    className: 'bg-slate-100 text-slate-700 border-slate-200',
  },
};

export function LearnerCampaignsPage() {
  const { showToast } = useToast();
  const [campaigns, setCampaigns] = useState<LearnerCampaignItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewFilter, setViewFilter] = useState<'submitted' | 'needs_improvement' | 'all'>('submitted');
  const [difficultyFilter, setDifficultyFilter] = useState<'all' | 'easy' | 'medium' | 'hard'>('all');
  const [expandedIds, setExpandedIds] = useState<Record<number, boolean>>({});

  useEffect(() => {
    let active = true;
    apiRequest<{ campaigns: LearnerCampaignItem[] }>('/api/learner/campaigns')
      .then((res) => {
        if (!active) return;
        const list = Array.isArray(res?.campaigns) ? res.campaigns : [];
        setCampaigns(list);
        if (list.length > 0) {
          const firstSubmitted = list.find((c) => c.is_submitted);
          if (firstSubmitted) {
            setExpandedIds({ [firstSubmitted.recipient_id]: true });
          }
        }
      })
      .catch((err) => {
        if (active) {
          showToast(err instanceof Error ? err.message : 'Failed to load campaign results', 'error');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [showToast]);

  const summary = useMemo(() => summarizeLearnerCampaigns(campaigns), [campaigns]);

  const visibleCampaigns = useMemo(() => {
    const byTab = filterLearnerCampaigns(campaigns, viewFilter);
    if (difficultyFilter === 'all') return byTab;
    return byTab.filter((c) => c.difficulty === difficultyFilter);
  }, [campaigns, viewFilter, difficultyFilter]);

  const toggleExpand = (recipientId: number) => {
    setExpandedIds((prev) => ({
      ...prev,
      [recipientId]: !prev[recipientId],
    }));
  };

  const quizAccuracyPct =
    summary.quizAnsweredCount > 0
      ? (summary.quizPassedCount / summary.quizAnsweredCount) * 100
      : 0;

  return (
    <LearnerLayout
      title="My Submitted Campaigns & Results"
      subtitle="Review every simulation you responded to, inspect your quiz results, and study red flags to sharpen your defense"
    >
      {loading ? (
        <DashboardSkeleton />
      ) : (
        <div className="space-y-6">
          {/* Summary KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-xl bg-white border border-slate-200 p-4">
              <div className="text-xs font-medium text-slate-500">Submitted Campaigns</div>
              <div className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
                {summary.submittedCount}
                <span className="text-sm font-normal text-slate-500">
                  {' '}
                  / {summary.totalReceived}
                </span>
              </div>
              <div className="mt-1 text-xs text-slate-500">
                {summary.pendingCount} pending in inbox
              </div>
            </div>

            <div className="rounded-xl bg-white border border-slate-200 p-4">
              <div className="text-xs font-medium text-slate-500">Spotted & Reported</div>
              <div className="mt-2 text-2xl font-bold text-emerald-700 tabular-nums">
                {summary.reportedSafelyCount}
              </div>
              <div className="mt-1 text-xs text-slate-500">Flagged without clicking</div>
            </div>

            <div className="rounded-xl bg-white border border-slate-200 p-4">
              <div className="text-xs font-medium text-slate-500">Needs Review</div>
              <div className="mt-2 text-2xl font-bold text-amber-700 tabular-nums">
                {summary.needsImprovementCount}
              </div>
              <div className="mt-1 text-xs text-slate-500">Clicked, missed safe check, or wrong quiz</div>
            </div>

            <div className="rounded-xl bg-white border border-slate-200 p-4">
              <div className="text-xs font-medium text-slate-500">Quiz Accuracy</div>
              <div className="mt-2 text-2xl font-bold text-blue-700 tabular-nums">
                {summary.quizAnsweredCount > 0 ? formatPercent(quizAccuracyPct) : '—'}
              </div>
              <div className="mt-1 text-xs text-slate-500">
                {summary.quizPassedCount} of {summary.quizAnsweredCount} quizzes passed
              </div>
            </div>
          </div>

          {/* Personalized Self-Improvement Callout */}
          {summary.totalReceived > 0 && (
            <section
              aria-label="Personal learning insight"
              className={`rounded-xl border p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                summary.needsImprovementCount > 0
                  ? 'border-amber-200 bg-amber-50/70'
                  : 'border-emerald-200 bg-emerald-50/70'
              }`}
            >
              <div className="flex items-start gap-3">
                {summary.needsImprovementCount > 0 ? (
                  <ShieldAlert className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
                ) : (
                  <ShieldCheck className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                )}
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    {summary.needsImprovementCount > 0
                      ? `Focus areas to improve (${summary.needsImprovementCount} campaign${
                          summary.needsImprovementCount === 1 ? '' : 's'
                        } to review)`
                      : 'Strong phishing instinct across your submitted campaigns'}
                  </h2>
                  <p className="mt-1 text-xs sm:text-sm text-slate-700 leading-relaxed">
                    {summary.needsImprovementCount > 0
                      ? `Pay extra attention to ${
                          summary.focusCategories.length > 0
                            ? summary.focusCategories.join(', ')
                            : 'suspicious'
                        } lures. Expand any result below to revisit the exact red flags, correct response, and micro-quiz explanation.`
                      : 'You avoided clicking simulated phishing links on every reviewed campaign. Keep inspecting sender domains and urgency cues before acting.'}
                  </p>
                </div>
              </div>

              {summary.needsImprovementCount > 0 && viewFilter !== 'needs_improvement' && (
                <button
                  type="button"
                  onClick={() => setViewFilter('needs_improvement')}
                  className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800 whitespace-nowrap shrink-0"
                >
                  Filter Needs Review
                </button>
              )}
            </section>
          )}

          {/* Filter Toolbar */}
          <div className="rounded-xl bg-white border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Campaign result views">
              {[
                {
                  id: 'submitted' as const,
                  label: `Submitted (${summary.submittedCount})`,
                },
                {
                  id: 'needs_improvement' as const,
                  label: `Needs Improvement (${summary.needsImprovementCount})`,
                },
                {
                  id: 'all' as const,
                  label: `All Assigned (${summary.totalReceived})`,
                },
              ].map((tab) => {
                const active = viewFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setViewFilter(tab.id)}
                    className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="learner-camp-diff" className="text-xs font-medium text-slate-600">
                Difficulty:
              </label>
              <select
                id="learner-camp-diff"
                value={difficultyFilter}
                onChange={(e) =>
                  setDifficultyFilter(e.target.value as 'all' | 'easy' | 'medium' | 'hard')
                }
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">All Levels</option>
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
            </div>
          </div>

          {/* Results List */}
          {visibleCampaigns.length === 0 ? (
            <div className="rounded-xl bg-white border border-slate-200 p-12 text-center space-y-3">
              <ClipboardCheck className="w-10 h-10 text-slate-400 mx-auto" aria-hidden="true" />
              <h2 className="text-base font-bold text-slate-900">
                {viewFilter === 'submitted'
                  ? 'No submitted campaigns yet'
                  : viewFilter === 'needs_improvement'
                  ? 'No campaigns flagged for review'
                  : 'No assigned campaigns found'}
              </h2>
              <p className="text-sm text-slate-500 max-w-md mx-auto">
                {viewFilter === 'submitted'
                  ? 'Open your Simulated Inbox to inspect phishing exercises, report suspicious messages, or complete micro-quizzes.'
                  : 'Try switching tabs above or checking your Simulated Inbox for new exercises.'}
              </p>
              <div className="pt-1">
                <Link
                  to="/inbox"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold bg-blue-600 text-white hover:bg-blue-700"
                >
                  <Inbox className="w-4 h-4" aria-hidden="true" />
                  <span>Go to Simulated Inbox</span>
                </Link>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {visibleCampaigns.map((item) => {
                const isNonPhishing = item.template_type === 'non_phishing';
                const badge =
                  isNonPhishing && item.outcome === 'marked_safe'
                    ? {
                        label: 'Marked Safe (Correct)',
                        className: 'bg-emerald-50 text-emerald-700 border-emerald-200',
                      }
                    : isNonPhishing && item.outcome === 'reported_safely'
                    ? {
                        label: 'Reported (Legitimate Email)',
                        className: 'bg-amber-50 text-amber-800 border-amber-200',
                      }
                    : OUTCOME_BADGE[item.outcome];
                const isExpanded = Boolean(expandedIds[item.recipient_id]);
                const actionDate =
                  item.lesson_completed_at ||
                  item.reported_at ||
                  item.first_clicked_at ||
                  item.marked_safe_at ||
                  item.delivered_at;

                const reviewLink =
                  item.outcome === 'pending'
                    ? '/inbox'
                    : item.outcome === 'reported_safely'
                    ? `/simulation/reported/${item.recipient_id}`
                    : `/simulation/teachable/${item.recipient_id}`;

                const reviewLabel =
                  item.outcome === 'pending'
                    ? 'Open in Inbox'
                    : item.outcome === 'clicked_pending'
                    ? 'Review Lesson'
                    : 'Open Full Lesson';

                return (
                  <article
                    key={item.recipient_id}
                    className="rounded-xl bg-white border border-slate-200 overflow-hidden"
                  >
                    <div className="p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                      <div className="space-y-2 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-semibold border whitespace-nowrap ${badge.className}`}
                          >
                            {badge.label}
                          </span>
                          <TemplateTypeBadge templateType={item.template_type} />
                          <DifficultyLabel difficulty={item.difficulty} />
                          <span className="text-xs font-medium text-slate-500">
                            {item.category}
                          </span>
                          {item.quiz && item.quiz.is_correct !== null && (
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium border ${
                                item.quiz.is_correct
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : 'bg-amber-50 text-amber-800 border-amber-200'
                              }`}
                            >
                              {item.quiz.is_correct ? 'Quiz: 100%' : 'Quiz: Missed (Reviewed)'}
                            </span>
                          )}
                        </div>

                        <div>
                          <h2 className="text-base sm:text-lg font-bold text-slate-900">
                            {item.campaign_title}
                          </h2>
                          <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                            Template: <span className="font-medium text-slate-800">{item.template_title}</span>
                            {' · '}
                            Subject: <span className="font-medium text-slate-800">“{item.email_subject}”</span>
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                          <span>
                            Simulated Sender:{' '}
                            <span className="font-mono text-slate-700">{item.sender_address}</span>
                          </span>
                          <span className="tabular-nums">
                            {item.is_submitted ? 'Submitted:' : 'Delivered:'}{' '}
                            {formatShortDate(actionDate)}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                        <button
                          type="button"
                          aria-expanded={isExpanded}
                          onClick={() => toggleExpand(item.recipient_id)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-slate-100 text-slate-800 hover:bg-slate-200 transition-colors whitespace-nowrap"
                        >
                          <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{isExpanded ? 'Hide Learning Review' : 'Review Red Flags & Quiz'}</span>
                          {isExpanded ? (
                            <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                          )}
                        </button>

                        <Link
                          to={reviewLink}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700 transition-colors whitespace-nowrap"
                        >
                          {item.outcome === 'reported_safely' ? (
                            <Flag className="w-3.5 h-3.5" aria-hidden="true" />
                          ) : (
                            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                          )}
                          <span>{reviewLabel}</span>
                        </Link>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="border-t border-slate-200 bg-slate-50/70 p-5 sm:p-6 space-y-5">
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                          <div
                            className={`rounded-xl bg-white border p-4 space-y-2.5 ${
                              isNonPhishing ? 'border-emerald-200' : 'border-amber-200'
                            }`}
                          >
                            <div
                              className={`flex items-center gap-2 ${
                                isNonPhishing ? 'text-emerald-700' : 'text-amber-800'
                              }`}
                            >
                              {isNonPhishing ? (
                                <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                              ) : (
                                <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                              )}
                              <h3 className="text-sm font-bold text-slate-900">
                                {isNonPhishing
                                  ? 'Legitimate Trust Indicators to Verify'
                                  : 'Red Flags to Spot in This Simulation'}
                              </h3>
                            </div>
                            <ul className="space-y-1.5 text-xs sm:text-sm text-slate-700">
                              {item.red_flags.map((flag, idx) => (
                                <li key={idx} className="flex items-start gap-2">
                                  <span
                                    className={`${isNonPhishing ? 'text-emerald-600' : 'text-amber-600'} font-bold`}
                                    aria-hidden="true"
                                  >
                                    •
                                  </span>
                                  <span>{flag}</span>
                                </li>
                              ))}
                            </ul>
                          </div>

                          <div className="rounded-xl bg-white border border-slate-200 p-4 space-y-3">
                            <div>
                              <div className="flex items-center gap-2 text-emerald-700">
                                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                                <h3 className="text-sm font-bold text-slate-900">
                                  Best Action & Security Takeaway
                                </h3>
                              </div>
                              <p className="mt-1.5 text-xs sm:text-sm font-medium text-slate-800 leading-relaxed">
                                {item.correct_action}
                              </p>
                            </div>
                            <p className="text-xs text-slate-600 leading-relaxed border-t border-slate-100 pt-2.5">
                              {item.teachable_content}
                            </p>
                          </div>
                        </div>

                        {item.quiz && (
                          <div className="rounded-xl bg-white border border-slate-200 p-4 space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <h3 className="text-sm font-bold text-slate-900">
                                Micro-Quiz Result & Explanation
                              </h3>
                              {item.quiz.is_correct === null ? (
                                <span className="text-xs font-semibold text-amber-700">
                                  Not yet answered
                                </span>
                              ) : item.quiz.is_correct ? (
                                <span className="text-xs font-semibold text-emerald-700">
                                  Answered Correctly
                                </span>
                              ) : (
                                <span className="text-xs font-semibold text-red-600">
                                  Incorrect Selection — Review Answer Below
                                </span>
                              )}
                            </div>

                            <p className="text-sm font-medium text-slate-800">
                              {item.quiz.question_text}
                            </p>

                            {item.quiz.is_correct !== null ? (
                              <div className="space-y-2">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                                  {item.quiz.options.map((opt, idx) => {
                                    const isCorrectOpt = idx === item.quiz!.correct_option_index;
                                    const isSelected = idx === item.quiz!.selected_option;
                                    return (
                                      <div
                                        key={idx}
                                        className={`rounded-lg border px-3 py-2 ${
                                          isCorrectOpt
                                            ? 'border-emerald-300 bg-emerald-50 text-emerald-950 font-medium'
                                            : isSelected
                                            ? 'border-red-300 bg-red-50 text-red-950'
                                            : 'border-slate-200 bg-slate-50 text-slate-600'
                                        }`}
                                      >
                                        <span>{opt}</span>
                                        {isCorrectOpt && (
                                          <span className="ml-2 font-bold text-emerald-700">
                                            (Correct Answer)
                                          </span>
                                        )}
                                        {isSelected && !isCorrectOpt && (
                                          <span className="ml-2 font-bold text-red-700">
                                            (Your Answer)
                                          </span>
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>
                                <div className="rounded-lg bg-blue-50 border border-blue-200 p-3 text-xs sm:text-sm text-blue-950">
                                  <span className="font-semibold">Why: </span>
                                  {item.quiz.explanation}
                                </div>
                              </div>
                            ) : (
                              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-slate-50 border border-slate-200 p-3 text-xs text-slate-600">
                                <span>
                                  {item.outcome === 'reported_safely'
                                    ? 'You caught and reported this phishing email safely before clicking.'
                                    : item.first_clicked_at
                                    ? 'Task completed after opening the simulated link. Response actions are locked—review the red flags above.'
                                    : 'Open this message in your Simulated Inbox and click Report Phishing to complete the Quick Micro-Quiz.'}
                                </span>
                                {item.outcome !== 'reported_safely' && (
                                  <Link
                                    to={
                                      item.first_clicked_at
                                        ? `/simulation/teachable/${item.recipient_id}`
                                        : '/inbox'
                                    }
                                    className="font-semibold text-blue-600 hover:underline whitespace-nowrap"
                                  >
                                    {item.first_clicked_at ? 'Review Lesson' : 'Go to Simulated Inbox'}
                                  </Link>
                                )}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}
    </LearnerLayout>
  );
}
