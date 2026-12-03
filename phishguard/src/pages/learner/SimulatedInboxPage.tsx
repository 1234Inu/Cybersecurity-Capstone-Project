import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  ExternalLink,
  Flag,
  HelpCircle,
  Inbox as InboxIcon,
  Lock,
  Mail,
  MailOpen,
  Paperclip,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { SimulationBanner } from '../../components/SimulationBanner';
import { TableSkeleton } from '../../components/SkeletonLoader';
import { useToast } from '../../context/ToastContext';
import { LearnerLayout } from '../../layouts/LearnerLayout';
import { apiRequest } from '../../services/api';
import { InboxEmail, QuizQuestion } from '../../types';
import { formatDateTime } from '../../utils/formatting';
import { isInboxDecisionLocked } from '../../utils/learnerCampaigns';

interface QuizResultPayload {
  selected_option: number;
  is_correct: boolean;
  correct_option_index: number;
  explanation: string;
}

interface ActionQuizState {
  mode: 'report' | 'mark_safe';
  recipientId: number;
  emailSubject: string;
  senderAddress: string;
  quiz: QuizQuestion;
}

export function SimulatedInboxPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [emails, setEmails] = useState<InboxEmail[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionBusy, setActionBusy] = useState(false);
  const [safeFeedback, setSafeFeedback] = useState<{
    message: string;
    teachableUrl: string;
    isNonPhishing?: boolean;
    quizResult?: QuizResultPayload | null;
  } | null>(null);
  const [actionQuiz, setActionQuiz] = useState<ActionQuizState | null>(null);
  const [selectedQuizOption, setSelectedQuizOption] = useState<number | null>(null);

  const loadInbox = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest<{ emails: InboxEmail[] }>('/api/learner/inbox');
      setEmails(res.emails);
      if (res.emails.length > 0 && selectedId === null) {
        setSelectedId(res.emails[0].recipient_id);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load inbox', 'error');
    } finally {
      setLoading(false);
    }
  }, [selectedId, showToast]);

  useEffect(() => {
    loadInbox();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectedEmail = emails.find((e) => e.recipient_id === selectedId) || null;
  const isDecisionLocked = selectedEmail ? isInboxDecisionLocked(selectedEmail) : false;

  const handleSelectEmail = async (email: InboxEmail) => {
    setSelectedId(email.recipient_id);
    setSafeFeedback(null);
    setActionQuiz(null);
    setSelectedQuizOption(null);
    if (email.is_unread) {
      try {
        await apiRequest(`/api/learner/inbox/${email.recipient_id}/open`, { method: 'POST' });
        setEmails((prev) =>
          prev.map((item) =>
            item.recipient_id === email.recipient_id
              ? {
                  ...item,
                  is_unread: false,
                  first_opened_at: new Date().toISOString(),
                  current_state: item.current_state === 'delivered' ? 'opened' : item.current_state,
                }
              : item
          )
        );
      } catch {
        // Ignore silent read tracking failure
      }
    }
  };

  // Mark the initially selected email opened when inbox first loads
  useEffect(() => {
    if (selectedEmail && selectedEmail.is_unread) {
      handleSelectEmail(selectedEmail);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedEmail?.recipient_id]);

  const handleOpenLink = async () => {
    if (!selectedEmail) return;
    setActionBusy(true);
    try {
      const res = await apiRequest<{ redirectTo: string }>(
        `/api/learner/inbox/${selectedEmail.recipient_id}/click`,
        { method: 'POST' }
      );
      navigate(res.redirectTo);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to process link', 'error');
    } finally {
      setActionBusy(false);
    }
  };

  const handleOpenAttachment = async () => {
    if (!selectedEmail) return;
    setActionBusy(true);
    try {
      const res = await apiRequest<{ redirectTo: string }>(
        `/api/learner/inbox/${selectedEmail.recipient_id}/attachment`,
        { method: 'POST' }
      );
      navigate(res.redirectTo);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to open attachment', 'error');
    } finally {
      setActionBusy(false);
    }
  };

  const submitPhishingReport = async (recipientId: number, selectedOption?: number) => {
    setActionBusy(true);
    try {
      const res = await apiRequest<{
        reportedBeforeClick: boolean;
        message: string;
        redirectTo: string;
      }>(`/api/learner/inbox/${recipientId}/report`, {
        method: 'POST',
        body: JSON.stringify(
          selectedOption !== undefined ? { selected_option: selectedOption } : {}
        ),
      });
      setActionQuiz(null);
      setSelectedQuizOption(null);
      showToast(res.message, 'success');
      navigate(res.redirectTo);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to submit report', 'error');
    } finally {
      setActionBusy(false);
    }
  };

  const submitMarkSafe = async (recipientId: number, selectedOption?: number) => {
    setActionBusy(true);
    try {
      const res = await apiRequest<{
        message: string;
        teachableUrl: string;
        isNonPhishing?: boolean;
        quizResult?: QuizResultPayload | null;
      }>(`/api/learner/inbox/${recipientId}/mark-safe`, {
        method: 'POST',
        body: JSON.stringify(
          selectedOption !== undefined ? { selected_option: selectedOption } : {}
        ),
      });
      setActionQuiz(null);
      setSelectedQuizOption(null);
      setSafeFeedback({
        message: res.message,
        teachableUrl: res.teachableUrl,
        isNonPhishing: res.isNonPhishing,
        quizResult: res.quizResult ?? null,
      });
      const nowIso = new Date().toISOString();
      setEmails((prev) =>
        prev.map((item) =>
          item.recipient_id === recipientId
            ? {
                ...item,
                first_opened_at: item.first_opened_at || nowIso,
                is_unread: false,
                marked_safe_at: nowIso,
              }
            : item
        )
      );
      showToast(
        res.isNonPhishing
          ? 'Email verified and marked as safe.'
          : 'Response recorded. Review the red flags below.',
        res.isNonPhishing ? 'success' : 'info'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Action failed', 'error');
    } finally {
      setActionBusy(false);
    }
  };

  const openActionQuizOrSubmit = async (mode: 'report' | 'mark_safe') => {
    if (!selectedEmail || isDecisionLocked) return;

    setActionBusy(true);
    try {
      const detail = await apiRequest<{
        email: { email_subject: string; sender_address: string };
        quiz: QuizQuestion | null;
      }>(`/api/learner/inbox/${selectedEmail.recipient_id}`);

      if (detail.quiz && !detail.quiz.answered) {
        setSelectedQuizOption(null);
        setActionQuiz({
          mode,
          recipientId: selectedEmail.recipient_id,
          emailSubject: detail.email.email_subject || selectedEmail.email_subject,
          senderAddress: detail.email.sender_address || selectedEmail.sender_address,
          quiz: detail.quiz,
        });
      } else if (mode === 'report') {
        await submitPhishingReport(selectedEmail.recipient_id, detail.quiz?.selected_option);
      } else {
        await submitMarkSafe(selectedEmail.recipient_id, detail.quiz?.selected_option);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to load Quick Micro-Quiz', 'error');
    } finally {
      setActionBusy(false);
    }
  };

  const handleReportPhishing = async () => {
    await openActionQuizOrSubmit('report');
  };

  const handleMarkSafe = async () => {
    await openActionQuizOrSubmit('mark_safe');
  };

  const handleSubmitActionQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!actionQuiz || selectedQuizOption === null) {
      showToast(
        actionQuiz?.mode === 'mark_safe'
          ? 'Please select an answer before marking this email as safe.'
          : 'Please select an answer before submitting your phishing report.',
        'error'
      );
      return;
    }
    if (actionQuiz.mode === 'report') {
      await submitPhishingReport(actionQuiz.recipientId, selectedQuizOption);
    } else {
      await submitMarkSafe(actionQuiz.recipientId, selectedQuizOption);
    }
  };

  const handleDelete = async () => {
    if (!selectedEmail) return;
    setActionBusy(true);
    try {
      await apiRequest(`/api/learner/inbox/${selectedEmail.recipient_id}`, {
        method: 'DELETE',
      });
      const remaining = emails.filter((e) => e.recipient_id !== selectedEmail.recipient_id);
      setEmails(remaining);
      setSelectedId(remaining[0]?.recipient_id ?? null);
      showToast('Simulated email deleted from inbox.', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to delete email', 'error');
    } finally {
      setActionBusy(false);
    }
  };

  const stateBadge = (email: InboxEmail) => {
    if (email.reported_at) {
      return (
        <span className="text-xs font-semibold text-emerald-700">Reported</span>
      );
    }
    if (email.marked_safe_at) {
      return email.template_type === 'non_phishing' ? (
        <span className="text-xs font-semibold text-emerald-700">Marked Safe (Verified)</span>
      ) : (
        <span className="text-xs font-semibold text-red-700">Marked Safe</span>
      );
    }
    if (email.lesson_completed_at || email.first_clicked_at) {
      return (
        <span className="text-xs font-semibold text-blue-700">Task Completed</span>
      );
    }
    if (email.is_unread) {
      return (
        <span className="text-xs font-semibold text-blue-600">Unread</span>
      );
    }
    return <span className="text-xs text-slate-500">Opened</span>;
  };

  return (
    <LearnerLayout
      title="Simulated Inbox"
      subtitle="Inspect incoming messages carefully—spot phishing cues or report suspicious emails safely"
    >
      <div className="space-y-4">
        <SimulationBanner />

        {loading ? (
          <TableSkeleton rows={5} />
        ) : emails.length === 0 ? (
          <div className="rounded-xl bg-white border border-slate-200 p-12 text-center">
            <InboxIcon className="w-10 h-10 text-slate-400 mx-auto" aria-hidden="true" />
            <h2 className="mt-3 text-base font-bold text-slate-900">Your simulated inbox is empty</h2>
            <p className="mt-1 text-sm text-slate-500">
              When an administrator launches a phishing awareness campaign for your department,
              simulated emails will appear here.
            </p>
          </div>
        ) : (
          <div className="rounded-xl bg-white border border-slate-200 overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[540px]">
            {/* Left Email List */}
            <aside
              aria-label="Inbox message list"
              className="lg:col-span-5 border-b lg:border-b-0 lg:border-r border-slate-200 divide-y divide-slate-100 max-h-[680px] overflow-y-auto"
            >
              {emails.map((email) => {
                const isSelected = email.recipient_id === selectedId;
                return (
                  <button
                    key={email.recipient_id}
                    type="button"
                    onClick={() => handleSelectEmail(email)}
                    className={`w-full text-left p-4 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500 ${
                      isSelected ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        {email.is_unread ? (
                          <Mail className="w-4 h-4 text-blue-600 shrink-0" aria-hidden="true" />
                        ) : (
                          <MailOpen className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
                        )}
                        <span
                          className={`text-sm truncate ${
                            email.is_unread ? 'font-bold text-slate-900' : 'font-medium text-slate-800'
                          }`}
                        >
                          {email.sender_name}
                        </span>
                      </div>
                      <span className="text-xs text-slate-400 tabular-nums whitespace-nowrap">
                        {formatDateTime(email.delivered_at)}
                      </span>
                    </div>

                    <div
                      className={`mt-1 text-sm truncate ${
                        email.is_unread ? 'font-semibold text-slate-900' : 'text-slate-700'
                      }`}
                    >
                      {email.email_subject}
                    </div>

                    <p className="mt-1 text-xs text-slate-500 line-clamp-2">{email.preview}</p>

                    <div className="mt-2 flex items-center justify-between text-xs">
                      <span className="text-slate-400">{email.category}</span>
                      {stateBadge(email)}
                    </div>
                  </button>
                );
              })}
            </aside>

            {/* Right Open Email View */}
            <section aria-label="Email reading pane" className="lg:col-span-7 flex flex-col min-w-0">
              {selectedEmail ? (
                <>
                  <div className="p-4 sm:p-6 border-b border-slate-200 space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="min-w-0 max-w-full">
                        <h2 className="text-lg font-bold text-slate-900 break-words">
                          {selectedEmail.email_subject}
                        </h2>
                        <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600">
                          <span className="font-semibold text-slate-900">
                            {selectedEmail.sender_name}
                          </span>
                          <span className="font-mono text-slate-500 break-all">
                            &lt;{selectedEmail.sender_address}&gt;
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">
                            {formatDateTime(selectedEmail.delivered_at)}
                          </span>
                        </div>
                      </div>
                      {stateBadge(selectedEmail)}
                    </div>

                    {/* Action Toolbar */}
                    <div className="flex flex-wrap items-center gap-2.5 pt-2">
                      {selectedEmail.has_link === 1 && (
                        <button
                          type="button"
                          disabled={actionBusy || isDecisionLocked}
                          onClick={handleOpenLink}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700 transition-colors whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Open Link</span>
                        </button>
                      )}

                      {selectedEmail.has_attachment === 1 && (
                        <button
                          type="button"
                          disabled={actionBusy || isDecisionLocked}
                          onClick={handleOpenAttachment}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-slate-800 text-white hover:bg-slate-700 transition-colors whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          <Paperclip className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Download Attachment</span>
                        </button>
                      )}

                      <button
                        type="button"
                        disabled={actionBusy || isDecisionLocked}
                        onClick={handleReportPhishing}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 transition-colors whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <Flag className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Report Phishing</span>
                      </button>

                      <button
                        type="button"
                        disabled={actionBusy || isDecisionLocked}
                        onClick={handleMarkSafe}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-white text-slate-700 border border-slate-300 hover:bg-slate-50 transition-colors whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Mark as Safe</span>
                      </button>

                      <button
                        type="button"
                        disabled={actionBusy}
                        onClick={handleDelete}
                        aria-label={`Delete ${selectedEmail.email_subject}`}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 transition-colors whitespace-nowrap ml-auto disabled:opacity-60"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>

                  <div className="p-6 flex-1 space-y-6">
                    {isDecisionLocked && (
                      <div
                        role="status"
                        className="rounded-xl border border-slate-200 bg-slate-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-800">
                          <Lock className="w-4 h-4 text-slate-600 shrink-0 mt-0.5" aria-hidden="true" />
                          <span>
                            {selectedEmail.reported_at
                              ? selectedEmail.template_type === 'non_phishing'
                                ? 'Task completed — you reported this legitimate Non-Phishing example. Response buttons are locked so your answer cannot be changed.'
                                : 'Task completed — you reported this simulation as phishing. Response buttons are locked so your answer cannot be changed.'
                              : selectedEmail.marked_safe_at
                              ? selectedEmail.template_type === 'non_phishing'
                                ? 'Task completed — you accurately verified this legitimate Non-Phishing email as safe. Response buttons are locked so your answer cannot be changed.'
                                : 'Task completed — you marked this message as safe. Response buttons are locked so your answer cannot be changed.'
                              : 'Task completed — you opened the simulated link or attachment. Remaining response buttons (Report Phishing, Mark as Safe) are disabled so your answer cannot be changed.'}
                          </span>
                        </div>
                        <Link
                          to={
                            selectedEmail.reported_at
                              ? `/simulation/reported/${selectedEmail.recipient_id}`
                              : `/simulation/teachable/${selectedEmail.recipient_id}`
                          }
                          className="text-xs font-semibold text-blue-700 hover:underline whitespace-nowrap shrink-0"
                        >
                          {selectedEmail.reported_at ? 'View Report Result' : 'View Lesson Summary'}
                        </Link>
                      </div>
                    )}

                    {safeFeedback && (
                      <div
                        role="status"
                        className={`rounded-xl border p-4 space-y-3 ${
                          safeFeedback.isNonPhishing
                            ? 'border-emerald-200 bg-emerald-50'
                            : 'border-amber-200 bg-amber-50'
                        }`}
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div
                            className={`flex items-start gap-2.5 text-xs sm:text-sm ${
                              safeFeedback.isNonPhishing ? 'text-emerald-950' : 'text-amber-950'
                            }`}
                          >
                            <ShieldCheck
                              className={`w-4 h-4 shrink-0 mt-0.5 ${
                                safeFeedback.isNonPhishing ? 'text-emerald-700' : 'text-amber-700'
                              }`}
                              aria-hidden="true"
                            />
                            <span>{safeFeedback.message}</span>
                          </div>
                          <Link
                            to={safeFeedback.teachableUrl}
                            className="text-xs font-semibold text-blue-700 hover:underline whitespace-nowrap shrink-0"
                          >
                            {safeFeedback.isNonPhishing ? 'Review Safe Cues' : 'Inspect Red Flags'}
                          </Link>
                        </div>

                        {safeFeedback.quizResult && (
                          <div className="rounded-lg border border-white/80 bg-white/80 p-3 text-xs text-slate-800 space-y-1">
                            <div className="font-bold text-slate-900">
                              Quick Micro-Quiz:{' '}
                              <span
                                className={
                                  safeFeedback.quizResult.is_correct
                                    ? 'text-emerald-700'
                                    : 'text-amber-700'
                                }
                              >
                                {safeFeedback.quizResult.is_correct ? 'Correct Answer' : 'Needs Review'}
                              </span>
                            </div>
                            <p className="text-slate-700 leading-relaxed">
                              {safeFeedback.quizResult.explanation}
                            </p>
                          </div>
                        )}
                      </div>
                    )}

                    <div className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                      {selectedEmail.email_body}
                    </div>

                    {selectedEmail.has_link === 1 && (
                      <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="text-xs text-slate-600">
                          {isDecisionLocked
                            ? 'Response locked — simulated action link is disabled.'
                            : 'Simulated action link inside message — clicking stays inside PhishGuard.'}
                        </div>
                        <button
                          type="button"
                          onClick={handleOpenLink}
                          disabled={actionBusy || isDecisionLocked}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700 hover:underline whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed disabled:no-underline"
                        >
                          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Open Simulated Link</span>
                        </button>
                      </div>
                    )}

                    {selectedEmail.has_attachment === 1 && (
                      <div>
                        <button
                          type="button"
                          onClick={handleOpenAttachment}
                          disabled={actionBusy || isDecisionLocked}
                          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3.5 py-2.5 text-xs font-medium text-slate-800 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          <Paperclip className="w-4 h-4 text-slate-500" aria-hidden="true" />
                          <span className="font-mono">Refund_Claim_Form.html</span>
                          <span className="text-blue-600 font-semibold">· Download Attachment</span>
                        </button>
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <div className="p-12 flex-1 flex items-center justify-center text-sm text-slate-500">
                  Select a message from your inbox to inspect it.
                </div>
              )}
            </section>
          </div>
        )}
      </div>

      {actionQuiz && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="quick-micro-quiz-title"
        >
          <div className="w-full max-w-xl rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden">
            <div className="bg-slate-900 text-white px-6 py-4 flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <div
                  className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 mt-0.5 ${
                    actionQuiz.mode === 'mark_safe'
                      ? 'bg-blue-500/20 border-blue-400/30'
                      : 'bg-emerald-500/20 border-emerald-400/30'
                  }`}
                >
                  <HelpCircle
                    className={`w-5 h-5 ${
                      actionQuiz.mode === 'mark_safe' ? 'text-blue-300' : 'text-emerald-300'
                    }`}
                    aria-hidden="true"
                  />
                </div>
                <div>
                  <h2 id="quick-micro-quiz-title" className="text-base font-bold">
                    Quick Micro-Quiz
                  </h2>
                  <p className="text-xs text-slate-300 mt-0.5">
                    {actionQuiz.mode === 'mark_safe'
                      ? 'Select an answer below to confirm why this email is safe or suspicious'
                      : 'Select an answer below to confirm and submit your phishing report'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close Quick Micro-Quiz"
                disabled={actionBusy}
                onClick={() => {
                  setActionQuiz(null);
                  setSelectedQuizOption(null);
                }}
                className="text-slate-300 hover:text-white p-1 rounded-lg"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSubmitActionQuiz} className="p-6 space-y-4">
              <div className="rounded-lg bg-slate-50 border border-slate-200 px-3.5 py-2.5 text-xs text-slate-600">
                {actionQuiz.mode === 'mark_safe' ? 'Confirming safe: ' : 'Reporting: '}
                <span className="font-semibold text-slate-900">“{actionQuiz.emailSubject}”</span>{' '}
                from <span className="font-mono text-slate-700">{actionQuiz.senderAddress}</span>
              </div>

              <p className="text-sm font-semibold text-slate-900 leading-relaxed">
                {actionQuiz.quiz.question_text}
              </p>

              <div className="space-y-2.5">
                {actionQuiz.quiz.options.map((opt, idx) => {
                  const isChecked = selectedQuizOption === idx;
                  return (
                    <label
                      key={idx}
                      className={`flex items-start gap-3 rounded-xl border p-3.5 text-sm cursor-pointer transition-colors ${
                        isChecked
                          ? 'border-emerald-600 bg-emerald-50/70 text-slate-900'
                          : 'border-slate-200 hover:bg-slate-50 text-slate-800'
                      }`}
                    >
                      <input
                        type="radio"
                        name="action-micro-quiz"
                        value={idx}
                        checked={isChecked}
                        disabled={actionBusy}
                        onChange={() => setSelectedQuizOption(idx)}
                        className="mt-0.5 text-emerald-600 focus:ring-emerald-500"
                      />
                      <span>{opt}</span>
                    </label>
                  );
                })}
              </div>

              <p className="text-xs text-slate-500">
                {actionQuiz.mode === 'mark_safe'
                  ? 'Your safe verdict will only be recorded after you choose an answer and confirm.'
                  : 'Your phishing report will only be submitted after you choose an answer and confirm.'}
              </p>

              <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  disabled={actionBusy}
                  onClick={() => {
                    setActionQuiz(null);
                    setSelectedQuizOption(null);
                  }}
                  className="px-4 py-2 rounded-lg text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-60"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionBusy || selectedQuizOption === null}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold text-white disabled:opacity-50 disabled:cursor-not-allowed ${
                    actionQuiz.mode === 'mark_safe'
                      ? 'bg-slate-900 hover:bg-slate-800'
                      : 'bg-emerald-600 hover:bg-emerald-700'
                  }`}
                >
                  {actionQuiz.mode === 'mark_safe' ? (
                    <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Flag className="w-4 h-4" aria-hidden="true" />
                  )}
                  <span>
                    {actionBusy
                      ? actionQuiz.mode === 'mark_safe'
                        ? 'Recording Verdict…'
                        : 'Submitting Report…'
                      : actionQuiz.mode === 'mark_safe'
                      ? 'Submit Answer & Mark Safe'
                      : 'Submit Answer & Report'}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </LearnerLayout>
  );
}
