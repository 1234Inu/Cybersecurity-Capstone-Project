import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { PhishingResilienceBadges } from '../../components/PhishingResilienceBadges';
import { DashboardSkeleton } from '../../components/SkeletonLoader';
import { DifficultyLabel } from '../../components/StatusBadge';
import { LearnerLayout } from '../../layouts/LearnerLayout';
import { apiRequest } from '../../services/api';
import { ComputedMetrics, LearnerBadge } from '../../types';
import { formatPercent, formatShortDate } from '../../utils/formatting';

interface ProgressData {
  metrics: ComputedMetrics;
  badges: LearnerBadge[];
  performanceTrend: Array<{
    label: string;
    campaignTitle: string;
    securityScore: number;
    reportRate: number;
  }>;
  completedSimulations: Array<{
    recipient_id: number;
    campaign_title: string;
    template_title: string;
    category: string;
    difficulty: 'easy' | 'medium' | 'hard';
    reported_at: string | null;
    first_clicked_at: string | null;
    lesson_completed_at: string | null;
    quiz_is_correct: number | null;
  }>;
}

export function LearnerProgressPage() {
  const [data, setData] = useState<ProgressData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<ProgressData>('/api/learner/progress')
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <LearnerLayout
      title="Personal Security Progress"
      subtitle="Track your phishing detection score, completed lessons, and earned awareness badges"
    >
      {loading ? (
        <DashboardSkeleton />
      ) : data ? (
        <div className="space-y-8">
          {/* Score Overview */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-xl bg-white border border-slate-200 p-5">
              <div className="text-xs font-medium text-slate-500">Personal Security Score</div>
              <div className="mt-2 text-3xl font-bold text-blue-700 tabular-nums">
                {data.metrics.securityScore.toFixed(1)}
              </div>
              <div className="mt-1 text-xs text-slate-500">Out of 100</div>
            </div>
            <div className="rounded-xl bg-white border border-slate-200 p-5">
              <div className="text-xs font-medium text-slate-500">Report Rate</div>
              <div className="mt-2 text-3xl font-bold text-emerald-700 tabular-nums">
                {formatPercent(data.metrics.reportRate)}
              </div>
              <div className="mt-1 text-xs text-slate-500">
                {data.metrics.reportedCount} of {data.metrics.deliveredCount} simulations
              </div>
            </div>
            <div className="rounded-xl bg-white border border-slate-200 p-5">
              <div className="text-xs font-medium text-slate-500">Lesson Completion</div>
              <div className="mt-2 text-3xl font-bold text-slate-900 tabular-nums">
                {formatPercent(data.metrics.lessonCompletionRate)}
              </div>
              <div className="mt-1 text-xs text-slate-500">
                {data.metrics.lessonCompletedCount} completed
              </div>
            </div>
            <div className="rounded-xl bg-white border border-slate-200 p-5">
              <div className="text-xs font-medium text-slate-500">Quiz Accuracy</div>
              <div className="mt-2 text-3xl font-bold text-slate-900 tabular-nums">
                {formatPercent(data.metrics.quizAccuracy)}
              </div>
              <div className="mt-1 text-xs text-slate-500">
                {data.metrics.quizCorrectCount} of {data.metrics.quizTotalCount} correct
              </div>
            </div>
          </div>

          {/* Performance Trend Chart */}
          <section className="rounded-xl bg-white border border-slate-200 p-6">
            <h2 className="text-base font-bold text-slate-900">Security Score Trend Over Time</h2>
            <p className="text-xs text-slate-500 mb-4">
              Progression across each phishing simulation exercise you received
            </p>
            <div className="h-64">
              {data.performanceTrend.length === 0 ? (
                <div className="h-full flex items-center justify-center text-sm text-slate-500">
                  Complete your first simulation to see your performance trend.
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={data.performanceTrend}
                    margin={{ top: 8, right: 16, left: -12, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#475569' }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#475569' }} />
                    <Tooltip />
                    <Line
                      type="monotone"
                      dataKey="securityScore"
                      name="Security Score"
                      stroke="#2563EB"
                      strokeWidth={2.5}
                      dot={{ r: 4 }}
                    />
                    <Line
                      type="monotone"
                      dataKey="reportRate"
                      name="Report Rate (%)"
                      stroke="#16A34A"
                      strokeWidth={2}
                      dot={{ r: 3 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </div>
          </section>

          {/* Phishing Resilience Badges */}
          <PhishingResilienceBadges
            badges={data.badges}
            metrics={data.metrics}
            showFilterTabs={false}
            progressLink={false}
          />

          {/* Completed Simulations Table */}
          <section className="rounded-xl bg-white border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200">
              <h2 className="text-base font-bold text-slate-900">Completed Simulations</h2>
            </div>
            {data.completedSimulations.length === 0 ? (
              <div className="p-10 text-center text-sm text-slate-500">
                No completed simulations yet. Open your{' '}
                <Link to="/inbox" className="text-blue-600 font-semibold hover:underline">
                  Simulated Inbox
                </Link>{' '}
                to review messages.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                      <th className="py-3 px-4">Campaign / Scenario</th>
                      <th className="py-3 px-4">Difficulty</th>
                      <th className="py-3 px-4">Outcome</th>
                      <th className="py-3 px-4">Quiz</th>
                      <th className="py-3 px-4">Completed</th>
                      <th className="py-3 px-4 text-right">Review</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {data.completedSimulations.map((sim) => (
                      <tr key={sim.recipient_id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4">
                          <div className="font-medium text-slate-900">{sim.campaign_title}</div>
                          <div className="text-xs text-slate-500">{sim.template_title}</div>
                        </td>
                        <td className="py-3 px-4">
                          <DifficultyLabel difficulty={sim.difficulty} />
                        </td>
                        <td className="py-3 px-4 text-xs font-medium">
                          {sim.reported_at && !sim.first_clicked_at ? (
                            <span className="text-emerald-700">Reported Phishing</span>
                          ) : (
                            <span className="text-blue-700">Lesson Completed</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-xs tabular-nums text-slate-700">
                          {sim.quiz_is_correct === null
                            ? 'N/A'
                            : sim.quiz_is_correct === 1
                            ? '100% (Correct)'
                            : '0% (Reviewed)'}
                        </td>
                        <td className="py-3 px-4 text-xs tabular-nums text-slate-500">
                          {formatShortDate(sim.lesson_completed_at || sim.reported_at)}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <Link
                            to={
                              sim.reported_at && !sim.first_clicked_at
                                ? `/simulation/reported/${sim.recipient_id}`
                                : `/simulation/teachable/${sim.recipient_id}`
                            }
                            className="text-xs font-semibold text-blue-600 hover:text-blue-700"
                          >
                            Review Lesson
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      ) : null}
    </LearnerLayout>
  );
}
