import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  HelpCircle,
  Lock,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { SimulationBanner } from '../../components/SimulationBanner';
import { DashboardSkeleton } from '../../components/SkeletonLoader';
import { useToast } from '../../context/ToastContext';
import { LearnerLayout } from '../../layouts/LearnerLayout';
import { apiRequest } from '../../services/api';
import { QuizQuestion } from '../../types';

interface TeachableData {
  email: {
    recipient_id: number;
    campaign_title: string;
    template_title: string;
    template_type?: 'phishing' | 'non_phishing';
    category: string;
    difficulty: 'easy' | 'medium' | 'hard';
    scenario: string;
    sender_name: string;
    sender_address: string;
    email_subject: string;
    collects_credentials: number;
    first_clicked_at?: string | null;
    reported_at: string | null;
    marked_safe_at?: string | null;
    red_flags: string[];
    teachable_content: string;
    correct_action: string;
  };
  quiz: QuizQuestion | null;
}

export function TeachableMomentPage() {
  const { recipientId } = useParams();
  const { showToast } = useToast();

  const [data, setData] = useState<TeachableData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<TeachableData>(`/api/learner/inbox/${recipientId}`)
      .then((res) => {
        setData(res);
      })
      .catch((err) => {
        showToast(err instanceof Error ? err.message : 'Failed to load lesson', 'error');
      })
      .finally(() => setLoading(false));
  }, [recipientId, showToast]);

  return (
    <LearnerLayout>
      {loading ? (
        <DashboardSkeleton />
      ) : data ? (
        <div className="max-w-4xl mx-auto space-y-6">
          <SimulationBanner />

          {/* Header */}
          <div className="rounded-2xl bg-slate-900 text-white p-6 sm:p-8 border border-slate-800">
            <div className="flex flex-col sm:flex-row sm:items-start gap-5">
              <div
                className={`w-14 h-14 rounded-2xl border flex items-center justify-center shrink-0 ${
                  data.email.template_type === 'non_phishing'
                    ? 'bg-emerald-500/15 border-emerald-400/30'
                    : 'bg-amber-500/15 border-amber-400/30'
                }`}
              >
                {data.email.template_type === 'non_phishing' ? (
                  <ShieldCheck className="w-8 h-8 text-emerald-400" aria-hidden="true" />
                ) : (
                  <ShieldAlert className="w-8 h-8 text-amber-400" aria-hidden="true" />
                )}
              </div>
              <div>
                <p
                  className={`text-xs font-semibold ${
                    data.email.template_type === 'non_phishing'
                      ? 'text-emerald-300'
                      : 'text-amber-300'
                  }`}
                >
                  {data.email.template_type === 'non_phishing'
                    ? 'Legitimate Verification Guide · Controlled Educational Example'
                    : 'Teachable Moment · This was a controlled educational simulation'}
                </p>
                <h1 className="mt-1.5 text-2xl sm:text-3xl font-bold tracking-tight text-white">
                  {data.email.template_type === 'non_phishing'
                    ? 'This was a legitimate Non-Phishing email.'
                    : data.email.marked_safe_at && !data.email.first_clicked_at
                    ? 'You marked a simulated phishing email as safe.'
                    : 'You clicked a simulated phishing link.'}
                </h1>
                <p className="mt-2 text-sm sm:text-base text-slate-300 leading-relaxed">
                  {data.email.template_type === 'non_phishing'
                    ? 'Review the authentic trust indicators below so you can confidently distinguish verified communications from lookalike phishing attempts.'
                    : data.email.marked_safe_at && !data.email.first_clicked_at
                    ? 'No harm was done—this is a controlled training scenario. Review the phishing cues below so you can spot similar lures before trusting them next time.'
                    : 'No harm was done and no personal information was collected. You spotted the risk inside a safe training environment—here is what to check next time.'}
                </p>
              </div>
            </div>
          </div>

          {data.email.collects_credentials === 1 && (
            <div className="rounded-xl border border-blue-200 bg-blue-50 p-5 flex items-start gap-3">
              <Lock className="w-5 h-5 text-blue-700 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="text-sm text-blue-950">
                <span className="font-bold">Educational Simulation — Credential Safety Notice:</span>{' '}
                In a real attack, this link would open a lookalike sign-in form designed to capture
                your campus password. PhishGuard never displays live credential harvesters or
                collects passwords.
              </div>
            </div>
          )}

          {/* What Happened */}
          <section className="rounded-xl bg-white border border-slate-200 p-6">
            <h2 className="text-base font-bold text-slate-900">What happened</h2>
            <p className="mt-2 text-sm text-slate-700 leading-relaxed">
              You opened <span className="font-semibold">“{data.email.email_subject}”</span> from{' '}
              <span className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">
                {data.email.sender_address}
              </span>{' '}
              {data.email.marked_safe_at && !data.email.first_clicked_at
                ? 'and marked it as safe.'
                : 'and followed its embedded action.'}{' '}
              {data.email.scenario}
            </p>
          </section>

          {data.quiz && data.quiz.answered && (
            <section className="rounded-xl bg-white border border-slate-200 p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-slate-900">Quick Micro-Quiz Result</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Completed with your inbox decision
                  </p>
                </div>
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold border ${
                    data.quiz.is_correct
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-amber-50 text-amber-800 border-amber-200'
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{data.quiz.is_correct ? 'Correct Answer' : 'Reviewed'}</span>
                </span>
              </div>

              <p className="text-sm font-semibold text-slate-900">{data.quiz.question_text}</p>

              <div className="space-y-2">
                {data.quiz.options.map((opt, idx) => {
                  const isCorrectOpt = data.quiz?.correct_option_index === idx;
                  const isSelected = data.quiz?.selected_option === idx;
                  const isWrongSelected = isSelected && !isCorrectOpt;

                  return (
                    <div
                      key={idx}
                      className={`rounded-xl border px-3.5 py-2.5 text-sm ${
                        isCorrectOpt
                          ? 'border-emerald-400 bg-emerald-50 text-emerald-950 font-medium'
                          : isWrongSelected
                          ? 'border-red-300 bg-red-50 text-red-950'
                          : 'border-slate-200 bg-slate-50 text-slate-600'
                      }`}
                    >
                      <span>{opt}</span>
                      {isCorrectOpt && (
                        <span className="ml-2 text-xs font-bold text-emerald-700">
                          (Correct Answer)
                        </span>
                      )}
                      {isWrongSelected && (
                        <span className="ml-2 text-xs font-bold text-red-700">
                          (Your Selection)
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>

              {data.quiz.explanation && (
                <div
                  role="status"
                  className={`rounded-xl border p-4 text-sm ${
                    data.quiz.is_correct
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-950'
                      : 'border-amber-200 bg-amber-50 text-amber-950'
                  }`}
                >
                  <div className="font-bold">
                    {data.quiz.is_correct
                      ? 'Correct — great security judgment!'
                      : 'Not quite — here is why:'}
                  </div>
                  <p className="mt-1 leading-relaxed">{data.quiz.explanation}</p>
                </div>
              )}
            </section>
          )}

          {/* Indicators / Red Flags */}
          <section className="rounded-xl bg-white border border-slate-200 p-6">
            <h2 className="text-base font-bold text-slate-900">
              {data.email.template_type === 'non_phishing'
                ? 'Trust indicators that verify authenticity'
                : 'Red flags you missed'}
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              {data.email.template_type === 'non_phishing'
                ? 'Confirm these safe signals when deciding whether an email is genuine'
                : 'Watch for these warning cues before clicking links or downloading files'}
            </p>
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
              {data.email.red_flags.map((flag, idx) => (
                <div
                  key={idx}
                  className={`rounded-xl border p-4 flex items-start gap-3 ${
                    data.email.template_type === 'non_phishing'
                      ? 'border-emerald-200 bg-emerald-50/70'
                      : 'border-amber-200 bg-amber-50/70'
                  }`}
                >
                  {data.email.template_type === 'non_phishing' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
                  )}
                  <p className="text-sm text-slate-800 leading-relaxed">{flag}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Correct Action + Why This Matters */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <section className="rounded-xl bg-white border border-slate-200 p-6">
              <div className="flex items-center gap-2 text-emerald-700">
                <ShieldCheck className="w-5 h-5" aria-hidden="true" />
                <h2 className="text-base font-bold text-slate-900">Correct action</h2>
              </div>
              <p className="mt-2.5 text-sm text-slate-700 leading-relaxed">
                {data.email.correct_action}
              </p>
            </section>

            <section className="rounded-xl bg-white border border-slate-200 p-6">
              <div className="flex items-center gap-2 text-blue-700">
                <HelpCircle className="w-5 h-5" aria-hidden="true" />
                <h2 className="text-base font-bold text-slate-900">Why this matters</h2>
              </div>
              <p className="mt-2.5 text-sm text-slate-700 leading-relaxed">
                {data.email.teachable_content}
              </p>
            </section>
          </div>

          <section className="rounded-xl border border-blue-200 bg-blue-50/70 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-blue-700 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Task Completed · Response Locked
                </h2>
                <p className="mt-0.5 text-xs sm:text-sm text-slate-700">
                  This simulation task has been marked as complete. Remaining inbox actions such as
                  Report Phishing and Mark as Safe are locked so responses cannot be altered.
                </p>
              </div>
            </div>
            <Link
              to="/inbox"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Back to Inbox</span>
            </Link>
          </section>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <Link
              to="/inbox"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold bg-slate-900 text-white hover:bg-slate-800"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Return to Inbox</span>
            </Link>
            <div className="flex items-center gap-5">
              <Link
                to="/learner/campaigns"
                className="text-sm font-semibold text-blue-600 hover:text-blue-700"
              >
                My Campaigns
              </Link>
              <Link
                to="/progress"
                className="text-sm font-semibold text-blue-600 hover:text-blue-700"
              >
                View My Progress
              </Link>
            </div>
          </div>
        </div>
      ) : null}
    </LearnerLayout>
  );
}
