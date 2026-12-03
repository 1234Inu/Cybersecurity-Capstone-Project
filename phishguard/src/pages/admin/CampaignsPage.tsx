import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BarChart2, CheckCircle2, Play, PlusCircle, Trash2 } from 'lucide-react';
import { ConfirmModal } from '../../components/ConfirmModal';
import { TableSkeleton } from '../../components/SkeletonLoader';
import { DifficultyLabel, StatusBadge } from '../../components/StatusBadge';
import { useToast } from '../../context/ToastContext';
import { AdminLayout } from '../../layouts/AdminLayout';
import { apiRequest } from '../../services/api';
import { CampaignSummary, PhishingTemplate } from '../../types';
import { formatPercent, formatShortDate } from '../../utils/formatting';

export function CampaignsPage() {
  const { showToast } = useToast();
  const [campaigns, setCampaigns] = useState<CampaignSummary[]>([]);
  const [templates, setTemplates] = useState<PhishingTemplate[]>([]);
  const [departments, setDepartments] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  const [statusFilter, setStatusFilter] = useState('all');
  const [departmentFilter, setDepartmentFilter] = useState('all');
  const [templateFilter, setTemplateFilter] = useState('all');
  const [dateFrom, setDateFrom] = useState('');

  const [confirmAction, setConfirmAction] = useState<{
    type: 'launch' | 'complete' | 'delete';
    campaign: CampaignSummary;
  } | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  const fetchCampaigns = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter !== 'all') params.set('status', statusFilter);
      if (departmentFilter !== 'all') params.set('department', departmentFilter);
      if (templateFilter !== 'all') params.set('template_id', templateFilter);
      if (dateFrom) params.set('date_from', dateFrom);

      const res = await apiRequest<{ campaigns: CampaignSummary[] }>(
        `/api/admin/campaigns?${params.toString()}`
      );
      setCampaigns(Array.isArray(res?.campaigns) ? res.campaigns : []);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load campaigns', 'error');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, departmentFilter, templateFilter, dateFrom, showToast]);

  useEffect(() => {
    fetchCampaigns();
  }, [fetchCampaigns]);

  useEffect(() => {
    apiRequest<{ templates: PhishingTemplate[] }>('/api/admin/templates')
      .then((res) => setTemplates(Array.isArray(res?.templates) ? res.templates : []))
      .catch(() => {});
    apiRequest<{ departments: string[] }>('/api/admin/users')
      .then((res) => setDepartments(Array.isArray(res?.departments) ? res.departments : []))
      .catch(() => {});
  }, []);

  const handleConfirm = async () => {
    if (!confirmAction) return;
    setActionLoading(true);
    try {
      const { type, campaign } = confirmAction;
      if (type === 'launch') {
        const res = await apiRequest<{ message: string }>(
          `/api/admin/campaigns/${campaign.id}/launch`,
          { method: 'POST' }
        );
        showToast(res.message, 'success');
      } else if (type === 'complete') {
        await apiRequest(`/api/admin/campaigns/${campaign.id}/complete`, { method: 'POST' });
        showToast('Campaign marked as completed.', 'success');
      } else if (type === 'delete') {
        await apiRequest(`/api/admin/campaigns/${campaign.id}`, { method: 'DELETE' });
        showToast('Campaign deleted.', 'info');
      }
      setConfirmAction(null);
      fetchCampaigns();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Action failed', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <AdminLayout
      title="Phishing Simulation Campaigns"
      subtitle="Create, filter, launch, and monitor simulated awareness drills"
      actions={
        <Link
          to="/admin/campaigns/new"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold bg-blue-600 text-white hover:bg-blue-700 transition-colors whitespace-nowrap"
        >
          <PlusCircle className="w-4 h-4" aria-hidden="true" />
          <span>Create Campaign</span>
        </Link>
      }
    >
      <div className="space-y-6">
        {/* Filter bar */}
        <div className="rounded-xl bg-white border border-slate-200 p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label htmlFor="filter-status" className="block text-xs font-medium text-slate-600 mb-1">
              Status
            </label>
            <select
              id="filter-status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Statuses</option>
              <option value="draft">Draft</option>
              <option value="scheduled">Scheduled</option>
              <option value="active">Active</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>

          <div>
            <label htmlFor="filter-dept" className="block text-xs font-medium text-slate-600 mb-1">
              Department
            </label>
            <select
              id="filter-dept"
              value={departmentFilter}
              onChange={(e) => setDepartmentFilter(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Departments</option>
              {departments.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-template" className="block text-xs font-medium text-slate-600 mb-1">
              Template
            </label>
            <select
              id="filter-template"
              value={templateFilter}
              onChange={(e) => setTemplateFilter(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Templates</option>
              {templates.map((t) => (
                <option key={t.id} value={String(t.id)}>
                  {t.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-date" className="block text-xs font-medium text-slate-600 mb-1">
              Created From Date
            </label>
            <input
              id="filter-date"
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        {loading ? (
          <TableSkeleton rows={5} />
        ) : campaigns.length === 0 ? (
          <div className="rounded-xl bg-white border border-slate-200 p-12 text-center">
            <h2 className="text-base font-semibold text-slate-900">No matching campaigns found</h2>
            <p className="mt-1 text-sm text-slate-500">
              Try adjusting your filters or create a new phishing awareness campaign.
            </p>
            <Link
              to="/admin/campaigns/new"
              className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold bg-blue-600 text-white hover:bg-blue-700"
            >
              <PlusCircle className="w-4 h-4" aria-hidden="true" />
              <span>Create Campaign</span>
            </Link>
          </div>
        ) : (
          <div className="rounded-xl bg-white border border-slate-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4">Campaign</th>
                    <th className="py-3 px-4">Template</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Recipients</th>
                    <th className="py-3 px-4 text-right">Click Rate</th>
                    <th className="py-3 px-4 text-right">Report Rate</th>
                    <th className="py-3 px-4">Created</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {campaigns.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-4">
                        <Link
                          to={`/admin/campaigns/${c.id}`}
                          className="font-semibold text-slate-900 hover:text-blue-600"
                        >
                          {c.title || 'Untitled Campaign'}
                        </Link>
                        <div className="text-xs text-slate-500 mt-0.5">
                          Audience:{' '}
                          {(() => {
                            let filter = c.audience_filter;
                            if (typeof filter === 'string') {
                              try {
                                filter = JSON.parse(filter);
                              } catch {
                                filter = null;
                              }
                            }
                            if (c.audience_type === 'department' && filter?.department) {
                              return `Dept (${filter.department})`;
                            }
                            if (c.audience_type === 'role' && filter?.user_type) {
                              return `Role (${filter.user_type})`;
                            }
                            if (c.audience_type === 'custom_list') {
                              return 'Custom List';
                            }
                            return 'All Learners';
                          })()}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="text-slate-800 font-medium">{c.template_title || 'Simulation Template'}</div>
                        <div className="mt-1">
                          <DifficultyLabel difficulty={c.template_difficulty} />
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusBadge status={c.status} />
                      </td>
                      <td className="py-3.5 px-4 text-right tabular-nums text-slate-700">
                        {c.recipient_count ?? 0}
                      </td>
                      <td className="py-3.5 px-4 text-right tabular-nums text-slate-700">
                        {formatPercent(Number(c.click_rate ?? 0))}
                      </td>
                      <td className="py-3.5 px-4 text-right tabular-nums text-slate-700">
                        {formatPercent(Number(c.report_rate ?? 0))}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-500 tabular-nums whitespace-nowrap">
                        {formatShortDate(c.created_at)}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center justify-end gap-2">
                          {(c.status === 'draft' || c.status === 'scheduled') && (
                            <button
                              type="button"
                              onClick={() => setConfirmAction({ type: 'launch', campaign: c })}
                              aria-label={`Launch ${c.title}`}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700 whitespace-nowrap"
                            >
                              <Play className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Launch</span>
                            </button>
                          )}
                          {c.status === 'active' && (
                            <button
                              type="button"
                              onClick={() => setConfirmAction({ type: 'complete', campaign: c })}
                              aria-label={`Complete ${c.title}`}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 whitespace-nowrap"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Complete</span>
                            </button>
                          )}
                          <Link
                            to={`/admin/campaigns/${c.id}`}
                            aria-label={`Analytics for ${c.title}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium bg-slate-100 text-slate-700 hover:bg-slate-200 whitespace-nowrap"
                          >
                            <BarChart2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Analytics</span>
                          </Link>
                          <button
                            type="button"
                            onClick={() => setConfirmAction({ type: 'delete', campaign: c })}
                            aria-label={`Delete ${c.title}`}
                            className="p-1.5 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      <ConfirmModal
        open={confirmAction !== null}
        title={
          confirmAction?.type === 'launch'
            ? `Launch "${confirmAction.campaign.title}"?`
            : confirmAction?.type === 'complete'
            ? `Mark "${confirmAction.campaign.title}" as completed?`
            : `Delete "${confirmAction?.campaign.title}"?`
        }
        description={
          confirmAction?.type === 'launch'
            ? 'This will immediately deliver the simulated phishing email to the selected learners’ in-app inboxes.'
            : confirmAction?.type === 'complete'
            ? 'This marks the campaign completed while preserving all learner interaction analytics.'
            : 'This permanently deletes the campaign and its recipient tracking records.'
        }
        confirmLabel={
          confirmAction?.type === 'launch'
            ? 'Launch Simulation'
            : confirmAction?.type === 'complete'
            ? 'Mark Completed'
            : 'Delete Campaign'
        }
        variant={confirmAction?.type === 'delete' ? 'danger' : 'primary'}
        loading={actionLoading}
        onConfirm={handleConfirm}
        onCancel={() => setConfirmAction(null)}
      />
    </AdminLayout>
  );
}
