import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { FileText, PlusCircle, Users } from 'lucide-react';
import { DashboardSkeleton } from '../../components/SkeletonLoader';
import { StatusBadge } from '../../components/StatusBadge';
import { AdminLayout } from '../../layouts/AdminLayout';
import { apiRequest } from '../../services/api';
import { DepartmentStat } from '../../types';
import { formatPercent } from '../../utils/formatting';

interface DashboardResponse {
  kpis: {
    totalCampaigns: number;
    activeCampaigns: number;
    totalRecipients: number;
    emailsDelivered: number;
    totalClicks: number;
    clickRate: number;
    reportsSubmitted: number;
    reportRate: number;
    lessonsCompleted: number;
    lessonCompletionRate: number;
    quizAccuracy: number;
    averageSecurityScore: number;
  };
  clickRateTrend: Array<{
    id: number;
    title: string;
    shortTitle: string;
    clickRate: number;
    reportRate: number;
  }>;
  departmentStats: DepartmentStat[];
  difficultyStats: Array<{
    difficulty: string;
    clickRate: number;
    reportRate: number;
    delivered: number;
  }>;
  recentCampaigns: Array<{
    id: number;
    title: string;
    status: string;
    recipients: number;
    clicks: number;
    reports: number;
    completionRate: number;
    clickRate: number;
    reportRate: number;
  }>;
}

export function AdminDashboard() {
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    apiRequest<DashboardResponse>('/api/admin/dashboard')
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Failed to load dashboard');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const quickActions = (
    <div className="flex flex-wrap items-center gap-2.5">
      <Link
        to="/admin/campaigns/new"
        className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold bg-blue-600 text-white hover:bg-blue-700 transition-colors whitespace-nowrap"
      >
        <PlusCircle className="w-4 h-4" aria-hidden="true" />
        <span>Create Campaign</span>
      </Link>
      <Link
        to="/admin/templates"
        className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium bg-white text-slate-700 border border-slate-300 hover:bg-slate-50 transition-colors whitespace-nowrap"
      >
        <FileText className="w-4 h-4" aria-hidden="true" />
        <span>View Templates</span>
      </Link>
      <Link
        to="/admin/users"
        className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium bg-white text-slate-700 border border-slate-300 hover:bg-slate-50 transition-colors whitespace-nowrap"
      >
        <Users className="w-4 h-4" aria-hidden="true" />
        <span>Manage Users</span>
      </Link>
    </div>
  );

  return (
    <AdminLayout
      title="Security Awareness Overview"
      subtitle="Platform-wide simulation performance, click risk, and reporting resilience"
      actions={quickActions}
    >
      {loading ? (
        <DashboardSkeleton />
      ) : error ? (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-800">
          {error}
        </div>
      ) : data ? (
        <div className="space-y-8">
          {/* 10 KPI Cards */}
          <section aria-label="Key Performance Indicators">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
              {[
                { label: 'Total Campaigns', value: data.kpis.totalCampaigns },
                { label: 'Active Campaigns', value: data.kpis.activeCampaigns },
                { label: 'Total Recipients', value: data.kpis.totalRecipients },
                { label: 'Emails Delivered', value: data.kpis.emailsDelivered },
                { label: 'Total Clicks', value: data.kpis.totalClicks },
                { label: 'Click Rate', value: formatPercent(data.kpis.clickRate), tone: 'risk' },
                { label: 'Reports Submitted', value: data.kpis.reportsSubmitted },
                { label: 'Report Rate', value: formatPercent(data.kpis.reportRate), tone: 'good' },
                { label: 'Lessons Completed', value: data.kpis.lessonsCompleted },
                {
                  label: 'Avg Security Score',
                  value: `${data.kpis.averageSecurityScore.toFixed(1)} / 100`,
                  tone: 'accent',
                },
              ].map((kpi) => (
                <div
                  key={kpi.label}
                  className="rounded-xl bg-white border border-slate-200 p-4 flex flex-col justify-between"
                >
                  <span className="text-xs font-medium text-slate-500">{kpi.label}</span>
                  <span
                    className={`mt-2 text-2xl font-bold tabular-nums tracking-tight ${
                      kpi.tone === 'risk'
                        ? 'text-red-600'
                        : kpi.tone === 'good'
                        ? 'text-emerald-700'
                        : kpi.tone === 'accent'
                        ? 'text-blue-700'
                        : 'text-slate-900'
                    }`}
                  >
                    {kpi.value}
                  </span>
                </div>
              ))}
            </div>
          </section>

          {/* Charts Grid */}
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-xl bg-white border border-slate-200 p-5">
              <div className="mb-4">
                <h2 className="text-base font-bold text-slate-900">Click Rate Trend Over Campaigns</h2>
                <p className="text-xs text-slate-500">
                  Percentage of delivered simulations clicked vs reported per campaign
                </p>
              </div>
              <div className="h-64">
                {data.clickRateTrend.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-sm text-slate-500">
                    Launch a campaign to view click rate trends.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={data.clickRateTrend} margin={{ top: 8, right: 20, left: -8, bottom: 4 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis
                        dataKey="shortTitle"
                        interval={0}
                        padding={{ left: 24, right: 24 }}
                        tick={{ fontSize: 11, fill: '#475569' }}
                      />
                      <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11, fill: '#475569' }} />
                      <Tooltip formatter={(val) => `${Number(val ?? 0).toFixed(1)}%`} />
                      <Legend wrapperStyle={{ fontSize: 12 }} />
                      <Line
                        type="monotone"
                        dataKey="clickRate"
                        name="Click Rate (%)"
                        stroke="#DC2626"
                        strokeWidth={2.5}
                        dot={{ r: 4 }}
                      />
                      <Line
                        type="monotone"
                        dataKey="reportRate"
                        name="Report Rate (%)"
                        stroke="#16A34A"
                        strokeWidth={2.5}
                        dot={{ r: 4 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            <div className="rounded-xl bg-white border border-slate-200 p-5">
              <div className="mb-4">
                <h2 className="text-base font-bold text-slate-900">Department-Wise Click Rate</h2>
                <p className="text-xs text-slate-500">
                  Lower click rate indicates stronger initial phishing recognition
                </p>
              </div>
              <div className="h-64">
                {data.departmentStats.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-sm text-slate-500">
                    Launch a campaign to view department click rates.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.departmentStats} margin={{ top: 8, right: 16, left: -12, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="department" tick={{ fontSize: 12, fill: '#475569' }} />
                      <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11, fill: '#475569' }} />
                      <Tooltip formatter={(val) => `${Number(val ?? 0).toFixed(1)}%`} />
                      <Bar dataKey="clickRate" name="Click Rate (%)" fill="#2563EB" radius={[6, 6, 0, 0]} maxBarSize={48} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            <div className="rounded-xl bg-white border border-slate-200 p-5">
              <div className="mb-4">
                <h2 className="text-base font-bold text-slate-900">Department-Wise Report Rate</h2>
                <p className="text-xs text-slate-500">
                  Higher report rate reflects proactive threat escalation
                </p>
              </div>
              <div className="h-64">
                {data.departmentStats.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-sm text-slate-500">
                    Launch a campaign to view department report rates.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.departmentStats} margin={{ top: 8, right: 16, left: -12, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="department" tick={{ fontSize: 12, fill: '#475569' }} />
                      <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11, fill: '#475569' }} />
                      <Tooltip formatter={(val) => `${Number(val ?? 0).toFixed(1)}%`} />
                      <Bar dataKey="reportRate" name="Report Rate (%)" fill="#16A34A" radius={[6, 6, 0, 0]} maxBarSize={48} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            <div className="rounded-xl bg-white border border-slate-200 p-5">
              <div className="mb-4">
                <h2 className="text-base font-bold text-slate-900">Template Difficulty Performance</h2>
                <p className="text-xs text-slate-500">
                  Comparison of click and report rates across Easy, Medium, and Hard lures
                </p>
              </div>
              <div className="h-64">
                {data.difficultyStats.every((d) => d.delivered === 0) ? (
                  <div className="h-full flex items-center justify-center text-sm text-slate-500">
                    Launch a campaign to compare template difficulty performance.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.difficultyStats} margin={{ top: 8, right: 16, left: -12, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="difficulty" tick={{ fontSize: 12, fill: '#475569' }} />
                      <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11, fill: '#475569' }} />
                      <Tooltip formatter={(val) => `${Number(val ?? 0).toFixed(1)}%`} />
                      <Legend wrapperStyle={{ fontSize: 12 }} />
                      <Bar dataKey="clickRate" name="Click Rate (%)" fill="#DC2626" radius={[6, 6, 0, 0]} maxBarSize={36} />
                      <Bar dataKey="reportRate" name="Report Rate (%)" fill="#0F172A" radius={[6, 6, 0, 0]} maxBarSize={36} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>
          </section>

          {/* Recent Campaigns Table */}
          <section className="rounded-xl bg-white border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">Recent Campaigns</h2>
                <p className="text-xs text-slate-500">Latest simulation drills and outcome rates</p>
              </div>
              <Link
                to="/admin/campaigns"
                className="text-sm font-medium text-blue-600 hover:text-blue-700 whitespace-nowrap"
              >
                View all campaigns
              </Link>
            </div>

            {data.recentCampaigns.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                No campaigns created yet. Launch your first simulation to see results.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                      <th className="py-3 px-4">Campaign</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Recipients</th>
                      <th className="py-3 px-4 text-right">Clicks</th>
                      <th className="py-3 px-4 text-right">Reports</th>
                      <th className="py-3 px-4 text-right">Lesson Completion</th>
                      <th className="py-3 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {data.recentCampaigns.map((c) => (
                      <tr key={c.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4 font-medium text-slate-900">{c.title}</td>
                        <td className="py-3 px-4">
                          <StatusBadge status={c.status} />
                        </td>
                        <td className="py-3 px-4 text-right tabular-nums text-slate-700">
                          {c.recipients}
                        </td>
                        <td className="py-3 px-4 text-right tabular-nums text-slate-700">
                          {c.clicks} ({formatPercent(c.clickRate)})
                        </td>
                        <td className="py-3 px-4 text-right tabular-nums text-slate-700">
                          {c.reports} ({formatPercent(c.reportRate)})
                        </td>
                        <td className="py-3 px-4 text-right tabular-nums text-slate-700">
                          {formatPercent(c.completionRate)}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <Link
                            to={`/admin/campaigns/${c.id}`}
                            className="text-xs font-semibold text-blue-600 hover:text-blue-700 whitespace-nowrap"
                          >
                            View Analytics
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
    </AdminLayout>
  );
}
