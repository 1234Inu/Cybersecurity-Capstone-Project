import React, { useCallback, useEffect, useState } from 'react';
import { Eye, Plus, Power, Pencil, X } from 'lucide-react';
import { EmailPreviewCard } from '../../components/EmailPreviewCard';
import { TableSkeleton } from '../../components/SkeletonLoader';
import { DifficultyLabel, TemplateTypeBadge } from '../../components/StatusBadge';
import { useToast } from '../../context/ToastContext';
import { AdminLayout } from '../../layouts/AdminLayout';
import { apiRequest } from '../../services/api';
import { PhishingTemplate, TemplateType } from '../../types';

const DEFAULT_PHISHING_CUES =
  'Unfamiliar .example domain\nUrgent action language\nUnverified link';
const DEFAULT_NON_PHISHING_CUES =
  'Authentic @university.example sender domain\nNo request for passwords or sensitive data\nClear, non-coercive informational notice';

interface TemplateFormState {
  title: string;
  template_type: TemplateType;
  category: string;
  difficulty: 'easy' | 'medium' | 'hard';
  scenario: string;
  sender_name: string;
  sender_address: string;
  email_subject: string;
  email_body: string;
  has_link: boolean;
  has_attachment: boolean;
  collects_credentials: boolean;
  red_flags_text: string;
  teachable_content: string;
  correct_action: string;
  question_text: string;
  option0: string;
  option1: string;
  option2: string;
  option3: string;
  correct_option_index: number;
  explanation: string;
}

const EMPTY_FORM: TemplateFormState = {
  title: '',
  template_type: 'phishing',
  category: 'IT Support',
  difficulty: 'easy',
  scenario: '',
  sender_name: '',
  sender_address: '',
  email_subject: '',
  email_body: '',
  has_link: true,
  has_attachment: false,
  collects_credentials: false,
  red_flags_text: DEFAULT_PHISHING_CUES,
  teachable_content: '',
  correct_action: '',
  question_text: '',
  option0: '',
  option1: '',
  option2: '',
  option3: '',
  correct_option_index: 1,
  explanation: '',
};

export function TemplateLibraryPage() {
  const { showToast } = useToast();
  const [templates, setTemplates] = useState<PhishingTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [templateTypeFilter, setTemplateTypeFilter] = useState<'all' | TemplateType>('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [difficultyFilter, setDifficultyFilter] = useState('all');

  const [previewTemplate, setPreviewTemplate] = useState<PhishingTemplate | null>(null);
  const [editingTemplate, setEditingTemplate] = useState<PhishingTemplate | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<TemplateFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const fetchTemplates = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (templateTypeFilter !== 'all') params.set('template_type', templateTypeFilter);
      if (categoryFilter !== 'all') params.set('category', categoryFilter);
      if (difficultyFilter !== 'all') params.set('difficulty', difficultyFilter);
      const res = await apiRequest<{ templates: PhishingTemplate[] }>(
        `/api/admin/templates?${params.toString()}`
      );
      setTemplates(res.templates);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load templates', 'error');
    } finally {
      setLoading(false);
    }
  }, [templateTypeFilter, categoryFilter, difficultyFilter, showToast]);

  useEffect(() => {
    fetchTemplates();
  }, [fetchTemplates]);

  const categories = Array.from(new Set(templates.map((t) => t.category)));

  const openCreateModal = () => {
    setEditingTemplate(null);
    setForm({
      ...EMPTY_FORM,
      template_type: templateTypeFilter === 'non_phishing' ? 'non_phishing' : 'phishing',
      red_flags_text:
        templateTypeFilter === 'non_phishing'
          ? DEFAULT_NON_PHISHING_CUES
          : DEFAULT_PHISHING_CUES,
    });
    setFormOpen(true);
  };

  const openEditModal = (tpl: PhishingTemplate) => {
    setEditingTemplate(tpl);
    setForm({
      title: tpl.title,
      template_type: tpl.template_type || 'phishing',
      category: tpl.category,
      difficulty: tpl.difficulty,
      scenario: tpl.scenario,
      sender_name: tpl.sender_name,
      sender_address: tpl.sender_address,
      email_subject: tpl.email_subject,
      email_body: tpl.email_body,
      has_link: tpl.has_link === 1,
      has_attachment: tpl.has_attachment === 1,
      collects_credentials: tpl.collects_credentials === 1,
      red_flags_text: tpl.red_flags.join('\n'),
      teachable_content: tpl.teachable_content,
      correct_action: tpl.correct_action,
      question_text: tpl.quiz?.question_text || '',
      option0: tpl.quiz?.options[0] || '',
      option1: tpl.quiz?.options[1] || '',
      option2: tpl.quiz?.options[2] || '',
      option3: tpl.quiz?.options[3] || '',
      correct_option_index: tpl.quiz?.correct_option_index ?? 1,
      explanation: tpl.quiz?.explanation || '',
    });
    setFormOpen(true);
  };

  const toggleActive = async (tpl: PhishingTemplate) => {
    try {
      await apiRequest(`/api/admin/templates/${tpl.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ is_active: tpl.is_active !== 1 }),
      });
      showToast(
        `Template "${tpl.title}" ${tpl.is_active === 1 ? 'deactivated' : 'activated'}.`,
        'success'
      );
      fetchTemplates();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update status', 'error');
    }
  };

  const handleSaveTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    const redFlags = form.red_flags_text
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    if (redFlags.length === 0) {
      showToast(
        form.template_type === 'non_phishing'
          ? 'Please enter at least one trust indicator or safe signal.'
          : 'Please enter at least one red flag.',
        'error'
      );
      return;
    }

    const payload = {
      title: form.title,
      template_type: form.template_type,
      category: form.category,
      difficulty: form.difficulty,
      scenario: form.scenario,
      sender_name: form.sender_name,
      sender_address: form.sender_address,
      email_subject: form.email_subject,
      email_body: form.email_body,
      has_link: form.has_link,
      has_attachment: form.has_attachment,
      collects_credentials: form.collects_credentials,
      red_flags: redFlags,
      teachable_content: form.teachable_content,
      correct_action: form.correct_action,
      quiz: {
        question_text: form.question_text,
        options: [form.option0, form.option1, form.option2, form.option3],
        correct_option_index: Number(form.correct_option_index),
        explanation: form.explanation,
      },
    };

    setSaving(true);
    try {
      if (editingTemplate) {
        await apiRequest(`/api/admin/templates/${editingTemplate.id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
        showToast('Template updated successfully.', 'success');
      } else {
        await apiRequest('/api/admin/templates', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        showToast('New template created.', 'success');
      }
      setFormOpen(false);
      fetchTemplates();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save template', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleFormTemplateTypeChange = (nextType: TemplateType) => {
    const trimmed = form.red_flags_text.trim();
    const shouldSwapCues =
      trimmed === '' ||
      trimmed === DEFAULT_PHISHING_CUES ||
      trimmed === DEFAULT_NON_PHISHING_CUES;
    setForm({
      ...form,
      template_type: nextType,
      red_flags_text: shouldSwapCues
        ? nextType === 'non_phishing'
          ? DEFAULT_NON_PHISHING_CUES
          : DEFAULT_PHISHING_CUES
        : form.red_flags_text,
    });
  };

  return (
    <AdminLayout
      title="Phishing Template Library"
      subtitle="Manage Phishing simulation scenarios and legitimate Non-Phishing comparison templates"
      actions={
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold bg-blue-600 text-white hover:bg-blue-700 whitespace-nowrap"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>New Template</span>
        </button>
      }
    >
      <div className="space-y-6">
        {/* Filters */}
        <div className="rounded-xl bg-white border border-slate-200 p-4 flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="block text-xs font-medium text-slate-600 mb-1.5">Template Type</span>
            <div className="inline-flex flex-wrap gap-1.5" role="tablist" aria-label="Filter by template type">
              {(
                [
                  { id: 'all', label: 'All Templates' },
                  { id: 'phishing', label: 'Phishing Template' },
                  { id: 'non_phishing', label: 'Non-Phishing Template' },
                ] as const
              ).map((tab) => {
                const active = templateTypeFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setTemplateTypeFilter(tab.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-end gap-4">
            <div className="min-w-[180px]">
              <label htmlFor="tpl-cat" className="block text-xs font-medium text-slate-600 mb-1">
                Category
              </label>
              <select
                id="tpl-cat"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white text-slate-800"
              >
                <option value="all">All Categories</option>
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <div className="min-w-[160px]">
              <label htmlFor="tpl-diff" className="block text-xs font-medium text-slate-600 mb-1">
                Difficulty
              </label>
              <select
                id="tpl-diff"
                value={difficultyFilter}
                onChange={(e) => setDifficultyFilter(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white text-slate-800"
              >
                <option value="all">All Difficulties</option>
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
            </div>
          </div>
        </div>

        {loading ? (
          <TableSkeleton rows={6} />
        ) : templates.length === 0 ? (
          <div className="rounded-xl bg-white border border-slate-200 p-12 text-center text-sm text-slate-500">
            No templates match the selected filters.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {templates.map((tpl) => (
              <div
                key={tpl.id}
                className={`rounded-xl bg-white border p-5 flex flex-col justify-between ${
                  tpl.is_active === 1 ? 'border-slate-200' : 'border-slate-200 opacity-65'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-xs text-slate-500">
                        {tpl.category} · {tpl.is_active === 1 ? 'Active' : 'Inactive'}
                      </div>
                      <h2 className="mt-1 text-base font-bold text-slate-900">{tpl.title}</h2>
                    </div>
                    <div className="flex items-center gap-1.5 flex-wrap justify-end shrink-0">
                      <TemplateTypeBadge templateType={tpl.template_type} />
                      <DifficultyLabel difficulty={tpl.difficulty} />
                    </div>
                  </div>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">{tpl.scenario}</p>
                  <div className="mt-3 text-xs text-slate-500 font-mono truncate">
                    From: {tpl.sender_address}
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setPreviewTemplate(tpl)}
                    aria-label={`Preview ${tpl.title}`}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700"
                  >
                    <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Preview</span>
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openEditModal(tpl)}
                      aria-label={`Edit ${tpl.title}`}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium bg-slate-100 text-slate-700 hover:bg-slate-200"
                    >
                      <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleActive(tpl)}
                      aria-label={`${tpl.is_active === 1 ? 'Deactivate' : 'Activate'} ${tpl.title}`}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium ${
                        tpl.is_active === 1
                          ? 'bg-amber-50 text-amber-800 hover:bg-amber-100'
                          : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                      }`}
                    >
                      <Power className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{tpl.is_active === 1 ? 'Deactivate' : 'Activate'}</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Preview Modal */}
      {previewTemplate && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Template details preview"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
        >
          <div className="w-full max-w-3xl rounded-2xl bg-white border border-slate-200 shadow-2xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h2 className="text-base font-bold text-slate-900">{previewTemplate.title}</h2>
                <TemplateTypeBadge templateType={previewTemplate.template_type} />
              </div>
              <button
                type="button"
                onClick={() => setPreviewTemplate(null)}
                aria-label="Close template preview"
                className="p-1 text-slate-400 hover:text-slate-600 rounded"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 overflow-y-auto space-y-6">
              <EmailPreviewCard
                senderName={previewTemplate.sender_name}
                senderAddress={previewTemplate.sender_address}
                subject={previewTemplate.email_subject}
                body={previewTemplate.email_body}
                hasAttachment={previewTemplate.has_attachment === 1}
              />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div
                  className={`rounded-xl border p-4 ${
                    previewTemplate.template_type === 'non_phishing'
                      ? 'border-emerald-200 bg-emerald-50'
                      : 'border-amber-200 bg-amber-50'
                  }`}
                >
                  <h3
                    className={`text-sm font-bold ${
                      previewTemplate.template_type === 'non_phishing'
                        ? 'text-emerald-900'
                        : 'text-amber-900'
                    }`}
                  >
                    {previewTemplate.template_type === 'non_phishing'
                      ? 'Legitimate Trust Indicators'
                      : 'Red Flags Included'}
                  </h3>
                  <ul
                    className={`mt-2 list-disc list-inside space-y-1 text-xs ${
                      previewTemplate.template_type === 'non_phishing'
                        ? 'text-emerald-950'
                        : 'text-amber-950'
                    }`}
                  >
                    {previewTemplate.red_flags.map((rf, i) => (
                      <li key={i}>{rf}</li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <h3 className="text-sm font-bold text-slate-900">Teachable Lesson</h3>
                  <p className="mt-2 text-xs text-slate-700 leading-relaxed">
                    {previewTemplate.teachable_content}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create / Edit Modal */}
      {formOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={editingTemplate ? 'Edit template' : 'Create template'}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
        >
          <div className="w-full max-w-3xl rounded-2xl bg-white border border-slate-200 shadow-2xl max-h-[92vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">
                {editingTemplate ? `Edit Template: ${editingTemplate.title}` : 'Create Email Template'}
              </h2>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                aria-label="Close template form"
                className="p-1 text-slate-400 hover:text-slate-600 rounded"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveTemplate} className="p-6 overflow-y-auto space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Template Type
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" role="radiogroup" aria-label="Template Type">
                  <button
                    type="button"
                    role="radio"
                    aria-checked={form.template_type === 'phishing'}
                    onClick={() => handleFormTemplateTypeChange('phishing')}
                    className={`rounded-xl border p-3 text-left flex items-start gap-2.5 ${
                      form.template_type === 'phishing'
                        ? 'border-rose-500 bg-rose-50/70 ring-1 ring-rose-500'
                        : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <span
                      className={`mt-0.5 w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                        form.template_type === 'phishing'
                          ? 'border-rose-600 bg-rose-600'
                          : 'border-slate-300 bg-white'
                      }`}
                    >
                      {form.template_type === 'phishing' && (
                        <span className="w-1.5 h-1.5 rounded-full bg-white" />
                      )}
                    </span>
                    <div>
                      <div className="text-xs font-bold text-slate-900">Phishing Template</div>
                      <div className="mt-0.5 text-xs text-slate-600">
                        Simulated attack lure with red flags learners should report.
                      </div>
                    </div>
                  </button>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={form.template_type === 'non_phishing'}
                    onClick={() => handleFormTemplateTypeChange('non_phishing')}
                    className={`rounded-xl border p-3 text-left flex items-start gap-2.5 ${
                      form.template_type === 'non_phishing'
                        ? 'border-emerald-600 bg-emerald-50/70 ring-1 ring-emerald-600'
                        : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <span
                      className={`mt-0.5 w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                        form.template_type === 'non_phishing'
                          ? 'border-emerald-600 bg-emerald-600'
                          : 'border-slate-300 bg-white'
                      }`}
                    >
                      {form.template_type === 'non_phishing' && (
                        <span className="w-1.5 h-1.5 rounded-full bg-white" />
                      )}
                    </span>
                    <div>
                      <div className="text-xs font-bold text-slate-900">Non-Phishing Template</div>
                      <div className="mt-0.5 text-xs text-slate-600">
                        Legitimate safe message learners should verify and mark as safe.
                      </div>
                    </div>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">Title</label>
                  <input
                    required
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Difficulty</label>
                  <select
                    value={form.difficulty}
                    onChange={(e) =>
                      setForm({ ...form, difficulty: e.target.value as 'easy' | 'medium' | 'hard' })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                  >
                    <option value="easy">Easy</option>
                    <option value="medium">Medium</option>
                    <option value="hard">Hard</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Category</label>
                  <input
                    required
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Sender Name</label>
                  <input
                    required
                    value={form.sender_name}
                    onChange={(e) => setForm({ ...form, sender_name: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Fictional Sender Email (.example)
                  </label>
                  <input
                    type="email"
                    required
                    value={form.sender_address}
                    onChange={(e) => setForm({ ...form, sender_address: e.target.value })}
                    placeholder="alerts@campus-demo.example"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Scenario Summary</label>
                <input
                  required
                  value={form.scenario}
                  onChange={(e) => setForm({ ...form, scenario: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Email Subject</label>
                <input
                  required
                  value={form.email_subject}
                  onChange={(e) => setForm({ ...form, email_subject: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Email Body</label>
                <textarea
                  required
                  rows={4}
                  value={form.email_body}
                  onChange={(e) => setForm({ ...form, email_body: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="flex flex-wrap gap-6 text-xs font-medium text-slate-700">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={form.has_link}
                    onChange={(e) => setForm({ ...form, has_link: e.target.checked })}
                  />
                  Includes Simulated Link
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={form.has_attachment}
                    onChange={(e) => setForm({ ...form, has_attachment: e.target.checked })}
                  />
                  Includes Simulated Attachment
                </label>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {form.template_type === 'non_phishing'
                    ? 'Trust Indicators / Safe Signals (one per line)'
                    : 'Red Flags (one per line)'}
                </label>
                <textarea
                  required
                  rows={3}
                  value={form.red_flags_text}
                  onChange={(e) => setForm({ ...form, red_flags_text: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Teachable Explanation
                  </label>
                  <textarea
                    required
                    rows={3}
                    value={form.teachable_content}
                    onChange={(e) => setForm({ ...form, teachable_content: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Correct Action Recommendation
                  </label>
                  <textarea
                    required
                    rows={3}
                    value={form.correct_action}
                    onChange={(e) => setForm({ ...form, correct_action: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200 space-y-3">
                <h3 className="text-sm font-bold text-slate-900">Micro-Quiz Question</h3>
                <input
                  required
                  placeholder="Question prompt"
                  value={form.question_text}
                  onChange={(e) => setForm({ ...form, question_text: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    required
                    placeholder="Option 1"
                    value={form.option0}
                    onChange={(e) => setForm({ ...form, option0: e.target.value })}
                    className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                  <input
                    required
                    placeholder="Option 2"
                    value={form.option1}
                    onChange={(e) => setForm({ ...form, option1: e.target.value })}
                    className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                  <input
                    required
                    placeholder="Option 3"
                    value={form.option2}
                    onChange={(e) => setForm({ ...form, option2: e.target.value })}
                    className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                  <input
                    required
                    placeholder="Option 4"
                    value={form.option3}
                    onChange={(e) => setForm({ ...form, option3: e.target.value })}
                    className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Correct Option
                    </label>
                    <select
                      value={form.correct_option_index}
                      onChange={(e) =>
                        setForm({ ...form, correct_option_index: Number(e.target.value) })
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                    >
                      <option value={0}>Option 1</option>
                      <option value={1}>Option 2</option>
                      <option value={2}>Option 3</option>
                      <option value={3}>Option 4</option>
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Quiz Answer Explanation
                    </label>
                    <input
                      required
                      value={form.explanation}
                      onChange={(e) => setForm({ ...form, explanation: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="px-4 py-2 rounded-lg text-sm font-medium bg-white border border-slate-300 text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-lg text-sm font-semibold bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-60"
                >
                  {saving ? 'Saving…' : editingTemplate ? 'Save Changes' : 'Create Template'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
