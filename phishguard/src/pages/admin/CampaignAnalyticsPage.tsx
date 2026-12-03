import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowLeft, CheckCircle2, Download, Play } from 'lucide-react';
import { ConfirmModal } from '../../components/ConfirmModal';
import { DashboardSkeleton } from '../../components/SkeletonLoader';
import { DifficultyLabel, StatusBadge } from '../../components/StatusBadge';
import { useToast } from '../../context/ToastContext';
import { AdminLayout } from '../../layouts/AdminLayout';
import { apiRequest, downloadCampaignCsv } from '../../services/api';
import { ComputedMetrics, DepartmentStat } from '../../types';
import { formatDateTime, formatPercent } from '../../utils/formatting';

interface CampaignAnalyticsResponse {
  campaign: {
    id: number;
    title: string;
    description: string | null;
    status: string;
    template_title: string;
    category: string;
    difficulty: 'easy' | 'medium' | 'hard';
    sender_name: string;
    sender_address: string;
    email_subject: string;
    created_at: string;
    started_at: string | null;
    completed_at: string | null;
  };
  metrics: ComputedMetrics;
  departmentComparison: DepartmentStat[];
  outcomeDistribution: Array<{ name: string; value: number; color: string }>;
  recipients: Array<{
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
    quiz_score: string | null;
  }>;
}

export function CampaignAnalyticsPage() {
  const { id } = useParams();
  const { showToast } = useToast();
  const [data, setData] = useState<CampaignAnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [confirmMode, setConfirmMode] = useState<'launch' | 'complete' | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest<CampaignAnalyticsResponse>(
        `/api/admin/analytics/campaign/${id}`
      );
      setData(res);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load campaign analytics', 'error');
    } finally {
      setLoading(false);
    }
  }, [id, showToast]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const handleExport = async () => {
    if (!id) return;
    setExporting(true);
    try {
      await downloadCampaignCsv(Number(id));
      showToast('Campaign results CSV downloaded.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to export CSV', 'error');
    } finally {
      setExporting(false);
    }
  };

  const handleCampaignAction = async () => {
    if (!confirmMode || !id) return;
    setActionLoading(true);
    try {
      if (confirmMode === 'launch') {
        const res = await apiRequest<{ message: string }>(`/api/admin/campaigns/${id}/launch`, {
          method: 'POST',
        });
        showToast(res.message, 'success');
      } else {
        await apiRequest(`/api/admin/campaigns/${id}/complete`, { method: 'POST' });
        showToast('Campaign marked as completed.', 'success');
      }
      setConfirmMode(null);
      loadAnalytics();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Action failed', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <AdminLayout
      title={data?.campaign.title || 'Campaign Analytics'}
      subtitle={
        data
          ? `Template: ${data.campaign.template_title} · ${data.campaign.category}`
          : 'Detailed recipient outcomes and department comparison'
      }
      actions={
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/admin/campaigns"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium bg-white text-slate-700 border border-slate-300 hover:bg-slate-50"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back</span>
          </Link>
          {data && (data.campaign.status === 'draft' || data.campaign.status === 'scheduled') && (
            <button
              type="button"
              onClick={() => setConfirmMode('launch')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold bg-blue-600 text-white hover:bg-blue-700"
            >
              <Play className="w-4 h-4" aria-hidden="true" />
              <span>Launch Now</span>
            </button>
          )}
          {data && data.campaign.status === 'active' && (
            <button
              type="button"
              onClick={() => setConfirmMode('complete')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold bg-emerald-600 text-white hover:bg-emerald-700"
            >
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              <span>Mark Completed</span>
            </button>
          )}
          <button
            type="button"
            disabled={exporting || !data}
            onClick={handleExport}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-60"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>{exporting ? 'Exporting…' : 'Export CSV'}</span>
          </button>
        </div>
      }
    >
      {loading ? (
        <DashboardSkeleton />
      ) : data ? (
        <div className="space-y-6">
          {/* Status summary */}
          <div className="rounded-xl bg-white border border-slate-200 p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <StatusBadge status={data.campaign.status} />
              <DifficultyLabel difficulty={data.campaign.difficulty} />
              <span className="text-xs text-slate-500">
                Sender: <span className="font-mono text-slate-700">{data.campaign.sender_address}</span>
              </span>
            </div>
            <div className="text-xs text-slate-500 tabular-nums">
              Started: {formatDateTime(data.campaign.started_at)} · Completed:{' '}
              {formatDateTime(data.campaign.completed_at)}
            </div>
          </div>

          {/* Metrics cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {[
              { label: 'Delivered', value: data.metrics.deliveredCount },
              { label: 'Click Rate', value: formatPercent(data.metrics.clickRate), tone: 'risk' },
              { label: 'Report Rate', value: formatPercent(data.metrics.reportRate), tone: 'good' },
              {
                label: 'Lesson Completion',
                value: formatPercent(data.metrics.lessonCompletionRate),
              },
              { label: 'Quiz Accuracy', value: formatPercent(data.metrics.quizAccuracy) },
              {
                label: 'Security Score',
                value: `${data.metrics.securityScore.toFixed(1)}`,
                tone: 'accent',
              },
            ].map((card) => (
              <div key={card.label} className="rounded-xl bg-white border border-slate-200 p-4">
                <div className="text-xs font-medium text-slate-500">{card.label}</div>
                <div
                  className={`mt-2 text-2xl font-bold tabular-nums ${
                    card.tone === 'risk'
                      ? 'text-red-600'
                      : card.tone === 'good'
                      ? 'text-emerald-700'
                      : card.tone === 'accent'
                      ? 'text-blue-700'
                      : 'text-slate-900'
                  }`}
                >
                  {card.value}
                </div>
              </div>
            ))}
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-xl bg-white border border-slate-200 p-5">
              <h2 className="text-base font-bold text-slate-900">Campaign Outcome Distribution</h2>
              <p className="text-xs text-slate-500 mb-4">
                Breakdown of learner responses across delivered simulations
              </p>
              <div className="h-64">
                {data.outcomeDistribution.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-sm text-slate-500">
                    Launch the campaign to collect learner outcome metrics.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={data.outcomeDistribution}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={56}
                        outerRadius={88}
                        paddingAngle={3}
                      >
                        {data.outcomeDistribution.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend wrapperStyle={{ fontSize: 12 }} />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            <div className="rounded-xl bg-white border border-slate-200 p-5">
              <h2 className="text-base font-bold text-slate-900">Department Comparison</h2>
              <p className="text-xs text-slate-500 mb-4">
                Click rate vs report rate across participating departments
              </p>
              <div className="h-64">
                {data.departmentComparison.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-sm text-slate-500">
                    No department data recorded yet.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={data.departmentComparison}
                      margin={{ top: 8, right: 16, left: -12, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="department" tick={{ fontSize: 12, fill: '#475569' }} />
                      <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11, fill: '#475569' }} />
                      <Tooltip formatter={(v) => `${Number(v ?? 0).toFixed(1)}%`} />
                      <Legend wrapperStyle={{ fontSize: 12 }} />
                      <Bar dataKey="clickRate" name="Click Rate (%)" fill="#DC2626" radius={[6, 6, 0, 0]} maxBarSize={48} />
                      <Bar dataKey="reportRate" name="Report Rate (%)" fill="#16A34A" radius={[6, 6, 0, 0]} maxBarSize={48} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>
          </div>

          {/* Recipients Table */}
          <div className="rounded-xl bg-white border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200">
              <h2 className="text-base font-bold text-slate-900">Recipient Tracking</h2>
              <p className="text-xs text-slate-500">
                Individual delivery, interaction, lesson completion, and micro-quiz outcomes
              </p>
            </div>

            {data.recipients.length === 0 ? (
              <div className="p-10 text-center text-sm text-slate-500">
                No recipients yet. Launch this campaign to deliver simulated emails.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                      <th className="py-3 px-4">Learner</th>
                      <th className="py-3 px-4">Department</th>
                      <th className="py-3 px-4">Delivery</th>
                      <th className="py-3 px-4">Opened</th>
                      <th className="py-3 px-4">Clicked</th>
                      <th className="py-3 px-4">Reported</th>
                      <th className="py-3 px-4">Lesson Completed</th>
                      <th className="py-3 px-4 text-right">Quiz Score</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {data.recipients.map((r) => (
                      <tr key={r.recipient_id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4">
                          <div className="font-medium text-slate-900">{r.full_name}</div>
                          <div className="text-xs text-slate-500 font-mono">{r.email}</div>
                        </td>
                        <td className="py-3 px-4 text-slate-700">{r.department || '—'}</td>
                        <td className="py-3 px-4 capitalize text-slate-700">{r.delivery_status}</td>
                        <td className="py-3 px-4 text-xs tabular-nums text-slate-600">
                          {r.first_opened_at ? 'Yes' : 'No'}
                        </td>
                        <td className="py-3 px-4 text-xs font-medium tabular-nums">
                          {r.first_clicked_at ? (
                            <span className="text-red-600">Clicked</span>
                          ) : (
                            <span className="text-slate-500">No</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-xs font-medium tabular-nums">
                          {r.reported_at ? (
                            <span className="text-emerald-700">Reported</span>
                          ) : (
                            <span className="text-slate-500">No</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-xs tabular-nums text-slate-700">
                          {r.lesson_completed_at ? 'Completed' : 'Pending'}
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-xs tabular-nums text-slate-800">
                          {r.quiz_score || '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      ) : null}

      <ConfirmModal
        open={confirmMode !== null}
        title={
          confirmMode === 'launch' ? 'Launch Campaign Now?' : 'Mark Campaign as Completed?'
        }
        description={
          confirmMode === 'launch'
            ? 'This will deliver simulated phishing emails to the target learners’ in-app inboxes.'
            : 'This closes the active campaign while keeping all recorded analytics intact.'
        }
        confirmLabel={confirmMode === 'launch' ? 'Launch Now' : 'Complete Campaign'}
        loading={actionLoading}
        onConfirm={handleCampaignAction}
        onCancel={() => setConfirmMode(null)}
      />
    </AdminLayout>
  );
}
