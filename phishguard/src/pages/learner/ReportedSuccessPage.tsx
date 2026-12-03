import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Award, CheckCircle2, ClipboardCheck, ShieldCheck } from 'lucide-react';
import { SimulationBanner } from '../../components/SimulationBanner';
import { DashboardSkeleton } from '../../components/SkeletonLoader';
import { LearnerLayout } from '../../layouts/LearnerLayout';
import { apiRequest } from '../../services/api';
import { QuizQuestion } from '../../types';

interface ReportedDetail {
  email: {
    recipient_id: number;
    template_type?: 'phishing' | 'non_phishing';
    email_subject: string;
    sender_address: string;
    first_clicked_at: string | null;
    red_flags: string[];
    teachable_content: string;
    correct_action: string;
  };
  quiz: QuizQuestion | null;
}

export function ReportedSuccessPage() {
  const { recipientId } = useParams();
  const [data, setData] = useState<ReportedDetail | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<ReportedDetail>(`/api/learner/inbox/${recipientId}`)
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [recipientId]);

  const clickedBeforeReport = Boolean(data?.email?.first_clicked_at);

  return (
    <LearnerLayout>
      {loading ? (
        <DashboardSkeleton />
      ) : (
        <div className="max-w-3xl mx-auto space-y-6">
          <SimulationBanner />

          <div
            className={`rounded-2xl text-white p-6 sm:p-8 border ${
              data?.email?.template_type === 'non_phishing'
                ? 'bg-amber-900 border-amber-800'
                : 'bg-emerald-900 border-emerald-800'
            }`}
          >
            <div className="flex flex-col sm:flex-row sm:items-start gap-5">
              <div
                className={`w-14 h-14 rounded-2xl border flex items-center justify-center shrink-0 ${
                  data?.email?.template_type === 'non_phishing'
                    ? 'bg-amber-500/20 border-amber-400/40'
                    : 'bg-emerald-500/20 border-emerald-400/40'
                }`}
              >
                <ShieldCheck
                  className={`w-8 h-8 ${
                    data?.email?.template_type === 'non_phishing'
                      ? 'text-amber-300'
                      : 'text-emerald-300'
                  }`}
                  aria-hidden="true"
                />
              </div>
              <div>
                <p
                  className={`text-xs font-semibold ${
                    data?.email?.template_type === 'non_phishing'
                      ? 'text-amber-200'
                      : 'text-emerald-200'
                  }`}
                >
                  {data?.email?.template_type === 'non_phishing'
                    ? 'Legitimate Email Notice · Verification Review'
                    : clickedBeforeReport
                    ? 'Phishing Report Submitted · Lesson Completed'
                    : 'Excellent Security Instinct'}
                </p>
                <h1 className="mt-1.5 text-2xl sm:text-3xl font-bold tracking-tight">
                  {data?.email?.template_type === 'non_phishing'
                    ? 'Note: This was actually a legitimate Non-Phishing email.'
                    : clickedBeforeReport
                    ? 'Thanks for reporting this phishing simulation.'
                    : 'Great job — you identified this as a phishing simulation.'}
                </h1>
                <p
                  className={`mt-2 text-sm sm:text-base leading-relaxed ${
                    data?.email?.template_type === 'non_phishing'
                      ? 'text-amber-100'
                      : 'text-emerald-100'
                  }`}
                >
                  {data?.email?.template_type === 'non_phishing'
                    ? 'Better safe than sorry when unsure! Review the authentic verification cues below to recognize trusted institutional communications.'
                    : clickedBeforeReport
                    ? 'Your report and Quick Micro-Quiz response have been recorded. Reviewing the cues below will help you spot similar lures before clicking next time.'
                    : 'You spotted the risk before clicking any links or attachments. Reporting suspicious messages protects everyone across the organization.'}
                </p>
              </div>
            </div>
          </div>

          {data?.quiz && data.quiz.answered && (
            <section className="rounded-xl bg-white border border-slate-200 p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-slate-900">Quick Micro-Quiz Result</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Completed with your phishing report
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

          {data && (
            <div className="rounded-xl bg-white border border-slate-200 p-6 space-y-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  {data.email.template_type === 'non_phishing'
                    ? 'Verification cues in this legitimate message'
                    : 'Red flags in this simulation'}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Subject: {data.email.email_subject} · From: {data.email.sender_address}
                </p>
              </div>
              <ul className="space-y-2">
                {data.email.red_flags.map((rf, i) => (
                  <li key={i} className="flex items-start gap-2.5 text-sm text-slate-700">
                    <CheckCircle2
                      className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span>{rf}</span>
                  </li>
                ))}
              </ul>
              <div className="pt-3 border-t border-slate-100 text-sm text-slate-600 leading-relaxed">
                {data.email.teachable_content}
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/inbox"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold bg-slate-900 text-white hover:bg-slate-800"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Return to Inbox</span>
            </Link>
            <Link
              to="/learner/campaigns"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold bg-white border border-slate-300 text-slate-800 hover:bg-slate-50"
            >
              <ClipboardCheck className="w-4 h-4" aria-hidden="true" />
              <span>My Campaigns</span>
            </Link>
            <Link
              to="/progress"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold bg-blue-600 text-white hover:bg-blue-700"
            >
              <Award className="w-4 h-4" aria-hidden="true" />
              <span>View My Progress</span>
            </Link>
          </div>
        </div>
      )}
    </LearnerLayout>
  );
}
