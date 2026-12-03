import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, Eye, Rocket, Save, Calendar, X } from 'lucide-react';
import { ConfirmModal } from '../../components/ConfirmModal';
import { EmailPreviewCard } from '../../components/EmailPreviewCard';
import { DifficultyLabel, TemplateTypeBadge } from '../../components/StatusBadge';
import { useToast } from '../../context/ToastContext';
import { AdminLayout } from '../../layouts/AdminLayout';
import { apiRequest } from '../../services/api';
import { PhishingTemplate, TemplateType, User } from '../../types';

const STEPS = [
  '1. Choose Template',
  '2. Select Audience',
  '3. Configure Campaign',
  '4. Review & Launch',
];

export function CreateCampaignWizard() {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [step, setStep] = useState(1);
  const [templates, setTemplates] = useState<PhishingTemplate[]>([]);
  const [learners, setLearners] = useState<User[]>([]);
  const [departments, setDepartments] = useState<string[]>([]);
  const [previewModalTemplate, setPreviewModalTemplate] = useState<PhishingTemplate | null>(null);

  // Step 1
  const [selectedTemplateId, setSelectedTemplateId] = useState<number | null>(null);
  const [templateTypeFilter, setTemplateTypeFilter] = useState<'all' | TemplateType>('all');

  // Step 2
  const [audienceType, setAudienceType] = useState<'all' | 'department' | 'role' | 'custom_list'>('all');
  const [selectedDepartment, setSelectedDepartment] = useState<string>('');
  const [selectedUserType, setSelectedUserType] = useState<string>('student');
  const [selectedUserIds, setSelectedUserIds] = useState<number[]>([]);
  const [matchedCount, setMatchedCount] = useState<number>(0);

  // Step 3
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [scheduledAt, setScheduledAt] = useState('');
  const [deadlineAt, setDeadlineAt] = useState('');
  const [safetyConfirmed, setSafetyConfirmed] = useState(false);

  // Step 4
  const [submitting, setSubmitting] = useState(false);
  const [confirmLaunchOpen, setConfirmLaunchOpen] = useState(false);

  useEffect(() => {
    apiRequest<{ templates: PhishingTemplate[] }>('/api/admin/templates?active=true')
      .then((res) => setTemplates(res.templates))
      .catch(() => showToast('Failed to load templates', 'error'));

    apiRequest<{ users: User[]; departments: string[] }>('/api/admin/users?role=learner')
      .then((res) => {
        const activeLearners = res.users.filter((u) => u.is_active === 1);
        setLearners(activeLearners);
        const depts = res.departments.filter((d) => d !== 'Security Operations');
        setDepartments(depts);
        if (depts.length > 0) setSelectedDepartment(depts[0]);
      })
      .catch(() => {});
  }, [showToast]);

  const selectedTemplate = templates.find((t) => t.id === selectedTemplateId) || null;

  useEffect(() => {
    const filterPayload =
      audienceType === 'department'
        ? { department: selectedDepartment }
        : audienceType === 'role'
        ? { user_type: selectedUserType }
        : audienceType === 'custom_list'
        ? { user_ids: selectedUserIds }
        : {};

    apiRequest<{ count: number }>('/api/admin/campaigns/audience-preview', {
      method: 'POST',
      body: JSON.stringify({ audience_type: audienceType, audience_filter: filterPayload }),
    })
      .then((res) => setMatchedCount(res.count))
      .catch(() => setMatchedCount(0));
  }, [audienceType, selectedDepartment, selectedUserType, selectedUserIds]);

  const handleSelectTemplate = (template: PhishingTemplate) => {
    setSelectedTemplateId(template.id);
    if (!title) {
      setTitle(`${template.title} Awareness Drill`);
    }
  };

  const toggleCustomUser = (id: number) => {
    setSelectedUserIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const canAdvanceFromStep = (): boolean => {
    if (step === 1 && !selectedTemplateId) {
      showToast('Please select a phishing simulation template to continue.', 'error');
      return false;
    }
    if (step === 2 && matchedCount === 0) {
      showToast('Please select an audience with at least 1 active learner.', 'error');
      return false;
    }
    if (step === 3) {
      if (title.trim().length < 3) {
        showToast('Campaign title must be at least 3 characters.', 'error');
        return false;
      }
      if (!safetyConfirmed) {
        showToast('Please check the educational simulation safety confirmation box.', 'error');
        return false;
      }
    }
    return true;
  };

  const handleNext = () => {
    if (canAdvanceFromStep()) {
      setStep((s) => Math.min(4, s + 1));
    }
  };

  const submitCampaign = async (mode: 'draft' | 'schedule' | 'launch') => {
    if (!selectedTemplateId) return;
    if (mode === 'schedule' && !scheduledAt) {
      showToast('Please provide a schedule date and time in Step 3 to schedule.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const audienceFilter =
        audienceType === 'department'
          ? { department: selectedDepartment }
          : audienceType === 'role'
          ? { user_type: selectedUserType }
          : audienceType === 'custom_list'
          ? { user_ids: selectedUserIds }
          : {};

      const created = await apiRequest<{ campaign: { id: number } }>('/api/admin/campaigns', {
        method: 'POST',
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim() || null,
          template_id: selectedTemplateId,
          audience_type: audienceType,
          audience_filter: audienceFilter,
          scheduled_at: scheduledAt || null,
          deadline_at: deadlineAt || null,
          status: mode === 'schedule' ? 'scheduled' : 'draft',
        }),
      });

      if (mode === 'launch') {
        const launchRes = await apiRequest<{ message: string }>(
          `/api/admin/campaigns/${created.campaign.id}/launch`,
          { method: 'POST' }
        );
        showToast(launchRes.message, 'success');
        navigate(`/admin/campaigns/${created.campaign.id}`);
      } else if (mode === 'schedule') {
        showToast('Campaign scheduled successfully.', 'success');
        navigate('/admin/campaigns');
      } else {
        showToast('Campaign saved as draft.', 'success');
        navigate('/admin/campaigns');
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to create campaign', 'error');
    } finally {
      setSubmitting(false);
      setConfirmLaunchOpen(false);
    }
  };

  return (
    <AdminLayout
      title="Create Simulation Campaign"
      subtitle="Configure a safe, controlled phishing awareness exercise in 4 steps"
    >
      <div className="max-w-5xl space-y-6">
        {/* Stepper */}
        <nav aria-label="Campaign creation steps" className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {STEPS.map((label, idx) => {
            const stepNum = idx + 1;
            const active = step === stepNum;
            const completed = step > stepNum;
            return (
              <button
                key={label}
                type="button"
                onClick={() => {
                  if (stepNum < step) setStep(stepNum);
                }}
                className={`flex items-center justify-between px-4 py-3 rounded-xl border text-left text-xs sm:text-sm font-semibold transition-colors ${
                  active
                    ? 'bg-blue-600 text-white border-blue-600'
                    : completed
                    ? 'bg-white text-slate-900 border-emerald-300'
                    : 'bg-white text-slate-500 border-slate-200'
                }`}
              >
                <span className="truncate">{label}</span>
                {completed && <Check className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />}
              </button>
            );
          })}
        </nav>

        {/* Step 1: Choose template */}
        {step === 1 && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Filter templates by type">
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
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-slate-900 text-white'
                        : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {templates
                .filter(
                  (tpl) =>
                    templateTypeFilter === 'all' ||
                    (tpl.template_type || 'phishing') === templateTypeFilter
                )
                .map((tpl) => {
                  const isSelected = tpl.id === selectedTemplateId;
                  return (
                    <div
                      key={tpl.id}
                      className={`rounded-xl bg-white border p-5 flex flex-col justify-between transition-colors ${
                        isSelected ? 'border-blue-600 ring-2 ring-blue-100' : 'border-slate-200'
                      }`}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <div className="text-xs font-medium text-slate-500">
                              {tpl.category} · {tpl.sender_address}
                            </div>
                            <h2 className="mt-1 text-base font-bold text-slate-900">{tpl.title}</h2>
                          </div>
                          <div className="flex items-center gap-1.5 flex-wrap justify-end shrink-0">
                            <TemplateTypeBadge templateType={tpl.template_type} />
                            <DifficultyLabel difficulty={tpl.difficulty} />
                          </div>
                        </div>
                        <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">{tpl.scenario}</p>
                      </div>

                    <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => setPreviewModalTemplate(tpl)}
                        aria-label={`Preview ${tpl.title}`}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 hover:text-blue-600"
                      >
                        <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Preview Email</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleSelectTemplate(tpl)}
                        aria-label={isSelected ? `Selected ${tpl.title}` : `Select ${tpl.title}`}
                        className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                          isSelected
                            ? 'bg-blue-600 text-white'
                            : 'bg-slate-900 text-white hover:bg-slate-800'
                        }`}
                      >
                        {isSelected ? 'Selected' : 'Select Template'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Step 2: Select audience */}
        {step === 2 && (
          <div className="rounded-xl bg-white border border-slate-200 p-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
              <div>
                <h2 className="text-base font-bold text-slate-900">Select Target Audience</h2>
                <p className="text-sm text-slate-500">
                  Choose which learners will receive this simulation in their in-app inbox.
                </p>
              </div>
              <div className="rounded-lg bg-blue-50 border border-blue-200 px-4 py-2 text-sm font-semibold text-blue-900 tabular-nums">
                Selected Recipients: {matchedCount}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {[
                { id: 'all', title: 'All Learners', desc: 'Entire active student & staff roster' },
                { id: 'department', title: 'Specific Department', desc: 'Target one department (e.g., CSE)' },
                { id: 'role', title: 'Specific User Type', desc: 'Target students, faculty, or staff' },
                { id: 'custom_list', title: 'Custom Selection', desc: 'Pick individual learners manually' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setAudienceType(opt.id as typeof audienceType)}
                  className={`p-4 rounded-xl border text-left transition-colors ${
                    audienceType === opt.id
                      ? 'border-blue-600 bg-blue-50/50 ring-2 ring-blue-100'
                      : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                >
                  <div className="text-sm font-bold text-slate-900">{opt.title}</div>
                  <div className="mt-1 text-xs text-slate-500">{opt.desc}</div>
                </button>
              ))}
            </div>

            {audienceType === 'department' && (
              <div className="max-w-sm">
                <label htmlFor="wizard-dept" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Select Department
                </label>
                <select
                  id="wizard-dept"
                  value={selectedDepartment}
                  onChange={(e) => setSelectedDepartment(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {departments.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {audienceType === 'role' && (
              <div className="max-w-sm">
                <label htmlFor="wizard-role" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Select User Type
                </label>
                <select
                  id="wizard-role"
                  value={selectedUserType}
                  onChange={(e) => setSelectedUserType(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="student">Students</option>
                  <option value="faculty">Faculty</option>
                  <option value="staff">Staff</option>
                  <option value="employee">Employees</option>
                </select>
              </div>
            )}

            {audienceType === 'custom_list' && (
              <div>
                <p className="text-sm font-medium text-slate-700 mb-2">
                  Select Individual Learners
                </p>
                <div className="max-h-64 overflow-y-auto rounded-lg border border-slate-200 divide-y divide-slate-100">
                  {learners.map((u) => (
                    <label
                      key={u.id}
                      className="flex items-center justify-between px-4 py-2.5 hover:bg-slate-50 cursor-pointer text-sm"
                    >
                      <div className="flex items-center gap-3">
                        <input
                          type="checkbox"
                          checked={selectedUserIds.includes(u.id)}
                          onChange={() => toggleCustomUser(u.id)}
                          className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                        />
                        <span className="font-medium text-slate-900">{u.full_name}</span>
                        <span className="text-xs text-slate-500">{u.email}</span>
                      </div>
                      <span className="text-xs font-medium text-slate-600">{u.department}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Step 3: Configure campaign */}
        {step === 3 && (
          <div className="rounded-xl bg-white border border-slate-200 p-6 space-y-5">
            <h2 className="text-base font-bold text-slate-900">Configure Campaign Details</h2>

            <div>
              <label htmlFor="camp-title" className="block text-sm font-medium text-slate-700 mb-1.5">
                Campaign Title
              </label>
              <input
                id="camp-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., CSE Mid-Semester IT Security Check"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label htmlFor="camp-desc" className="block text-sm font-medium text-slate-700 mb-1.5">
                Description (optional)
              </label>
              <textarea
                id="camp-desc"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Training goal and internal notes for security administrators..."
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="camp-schedule" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Schedule Time (optional for Launch Now)
                </label>
                <input
                  id="camp-schedule"
                  type="datetime-local"
                  value={scheduledAt}
                  onChange={(e) => setScheduledAt(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label htmlFor="camp-deadline" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Campaign Deadline (optional)
                </label>
                <input
                  id="camp-deadline"
                  type="datetime-local"
                  value={deadlineAt}
                  onChange={(e) => setDeadlineAt(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <div className="rounded-xl border border-blue-200 bg-blue-50 p-4">
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  id="safety-confirm"
                  type="checkbox"
                  checked={safetyConfirmed}
                  onChange={(e) => setSafetyConfirmed(e.target.checked)}
                  className="mt-1 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                <span className="text-sm font-medium text-blue-950">
                  I confirm this is a controlled educational simulation and no real credentials will
                  be collected.
                </span>
              </label>
            </div>
          </div>
        )}

        {/* Step 4: Review and launch */}
        {step === 4 && selectedTemplate && (
          <div className="space-y-6">
            <div className="rounded-xl bg-white border border-slate-200 p-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <div className="text-xs font-medium text-slate-500">Campaign Title</div>
                <div className="mt-1 text-sm font-bold text-slate-900">{title}</div>
                {description && <p className="mt-1 text-xs text-slate-600">{description}</p>}
              </div>
              <div>
                <div className="text-xs font-medium text-slate-500">Selected Template</div>
                <div className="mt-1 text-sm font-bold text-slate-900">{selectedTemplate.title}</div>
                <div className="mt-1 flex items-center gap-1.5 flex-wrap">
                  <TemplateTypeBadge templateType={selectedTemplate.template_type} />
                  <DifficultyLabel difficulty={selectedTemplate.difficulty} />
                </div>
              </div>
              <div>
                <div className="text-xs font-medium text-slate-500">Target Audience</div>
                <div className="mt-1 text-sm font-bold text-slate-900 tabular-nums">
                  {matchedCount} Active Learners
                </div>
                <div className="text-xs text-slate-600 mt-0.5">
                  {audienceType === 'department'
                    ? `Department: ${selectedDepartment}`
                    : audienceType === 'role'
                    ? `User Type: ${selectedUserType}`
                    : audienceType === 'custom_list'
                    ? 'Custom selected users'
                    : 'All active learners'}
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-bold text-slate-800 mb-2">Simulated Email Preview</h3>
              <EmailPreviewCard
                senderName={selectedTemplate.sender_name}
                senderAddress={selectedTemplate.sender_address}
                subject={selectedTemplate.email_subject}
                body={selectedTemplate.email_body}
                hasAttachment={selectedTemplate.has_attachment === 1}
              />
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={submitting}
                onClick={() => submitCampaign('draft')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold bg-white text-slate-700 border border-slate-300 hover:bg-slate-50 whitespace-nowrap"
              >
                <Save className="w-4 h-4" aria-hidden="true" />
                <span>Save as Draft</span>
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => submitCampaign('schedule')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold bg-amber-600 text-white hover:bg-amber-700 whitespace-nowrap"
              >
                <Calendar className="w-4 h-4" aria-hidden="true" />
                <span>Schedule Campaign</span>
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => setConfirmLaunchOpen(true)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold bg-blue-600 text-white hover:bg-blue-700 whitespace-nowrap"
              >
                <Rocket className="w-4 h-4" aria-hidden="true" />
                <span>Launch Now</span>
              </button>
            </div>
          </div>
        )}

        {/* Footer Wizard Controls */}
        <div className="flex items-center justify-between pt-2">
          <button
            type="button"
            onClick={() => (step === 1 ? navigate('/admin/campaigns') : setStep((s) => s - 1))}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>{step === 1 ? 'Cancel' : 'Previous Step'}</span>
          </button>

          {step < 4 && (
            <button
              type="button"
              onClick={handleNext}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-lg text-sm font-semibold bg-blue-600 text-white hover:bg-blue-700"
            >
              <span>Continue</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Template Email Preview Modal */}
      {previewModalTemplate && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Template email preview"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
        >
          <div className="w-full max-w-2xl rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">
                Preview: {previewModalTemplate.title}
              </h2>
              <button
                type="button"
                onClick={() => setPreviewModalTemplate(null)}
                aria-label="Close preview modal"
                className="p-1 text-slate-400 hover:text-slate-600 rounded"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 overflow-y-auto">
              <EmailPreviewCard
                senderName={previewModalTemplate.sender_name}
                senderAddress={previewModalTemplate.sender_address}
                subject={previewModalTemplate.email_subject}
                body={previewModalTemplate.email_body}
                hasAttachment={previewModalTemplate.has_attachment === 1}
              />
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        open={confirmLaunchOpen}
        title="Launch Simulation Campaign Now?"
        description={`This will immediately deliver "${title}" to ${matchedCount} learner simulated inboxes.`}
        confirmLabel="Launch Now"
        loading={submitting}
        onConfirm={() => submitCampaign('launch')}
        onCancel={() => setConfirmLaunchOpen(false)}
      />
    </AdminLayout>
  );
}
