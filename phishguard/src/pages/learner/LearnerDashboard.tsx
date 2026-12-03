import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  ClipboardCheck,
  Inbox,
  ShieldAlert,
  ShieldCheck,
  Target,
} from 'lucide-react';
import { computeResilienceProfile } from '../../../server/utils/analytics';
import { PhishingResilienceBadges } from '../../components/PhishingResilienceBadges';
import { DashboardSkeleton } from '../../components/SkeletonLoader';
import { useAuth } from '../../context/AuthContext';
import { LearnerLayout } from '../../layouts/LearnerLayout';
import { apiRequest } from '../../services/api';
import { ComputedMetrics, LearnerBadge } from '../../types';
import { formatDateTime } from '../../utils/formatting';

interface LearnerDashboardData {
  metrics: ComputedMetrics;
  badges: LearnerBadge[];
  recentActivity: Array<{
    id: number;
    recipient_id: number;
    event_type: string;
    event_time: string;
    campaign_title: string;
    email_subject: string;
  }>;
}

const EVENT_LABELS: Record<string, string> = {
  email_delivered: 'Simulation received in inbox',
  email_opened: 'Opened simulated email',
  link_clicked: 'Clicked simulated link',
  attachment_opened: 'Opened simulated attachment',
  credential_form_opened: 'Viewed credential safety notice',
  reported_phishing: 'Reported email as phishing',
  lesson_viewed: 'Viewed teachable moment',
  lesson_completed: 'Completed micro-quiz lesson',
};

export function LearnerDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState<LearnerDashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<LearnerDashboardData>('/api/learner/dashboard')
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const profile = useMemo(
    () => (data ? computeResilienceProfile(data.badges) : null),
    [data]
  );

  return (
    <LearnerLayout
      title={`Welcome back, ${user?.full_name || 'Learner'}`}
      subtitle={`${user?.department || 'Campus'} · Practice spotting phishing safely inside your simulated inbox`}
    >
      {loading ? (
        <DashboardSkeleton />
      ) : data ? (
        <div className="space-y-8">
          {/* Primary Action Banner */}
          <div className="rounded-2xl bg-slate-900 text-white p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div>
              <p className="text-xs font-medium text-blue-300">Controlled Educational Training</p>
              <h2 className="mt-1 text-xl sm:text-2xl font-bold tracking-tight">
                Check your Simulated Inbox for new exercises
              </h2>
              <p className="mt-1.5 text-sm text-slate-300 max-w-2xl">
                Review incoming simulated messages carefully. Inspect sender domains, urgency
                cues, and links—then report suspicious emails to unlock Phishing Resilience badges.
              </p>
            </div>
            <Link
              to="/inbox"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-lg text-sm font-semibold bg-blue-600 text-white hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0"
            >
              <Inbox className="w-4 h-4" aria-hidden="true" />
              <span>Open Simulated Inbox</span>
            </Link>
          </div>

          {/* Metrics Row */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            <div className="rounded-xl bg-white border border-slate-200 p-4">
              <div className="text-xs font-medium text-slate-500">Security Score</div>
              <div className="mt-2 text-2xl font-bold text-blue-700 tabular-nums">
                {data.metrics.securityScore.toFixed(1)} / 100
              </div>
            </div>
            <div className="rounded-xl bg-white border border-slate-200 p-4">
              <div className="text-xs font-medium text-slate-500">Simulations Received</div>
              <div className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
                {data.metrics.deliveredCount}
              </div>
            </div>
            <div className="rounded-xl bg-white border border-slate-200 p-4">
              <div className="text-xs font-medium text-slate-500">Correctly Reported</div>
              <div className="mt-2 text-2xl font-bold text-emerald-700 tabular-nums">
                {data.metrics.reportedCount}
              </div>
            </div>
            <div className="rounded-xl bg-white border border-slate-200 p-4">
              <div className="text-xs font-medium text-slate-500">Clicked Simulations</div>
              <div className="mt-2 text-2xl font-bold text-red-600 tabular-nums">
                {data.metrics.clickedCount}
              </div>
            </div>
            <div className="rounded-xl bg-white border border-slate-200 p-4">
              <div className="text-xs font-medium text-slate-500">Lessons Completed</div>
              <div className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
                {data.metrics.lessonCompletedCount}
              </div>
            </div>
          </div>

          {/* Phishing Resilience Digital Badge System */}
          <PhishingResilienceBadges badges={data.badges} metrics={data.metrics} />

          {/* Next Milestone Focus + Recent Activity */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section className="lg:col-span-5 rounded-xl bg-white border border-slate-200 p-6 flex flex-col justify-between gap-4">
              {profile?.nextBadge ? (
                <>
                  <div className="space-y-3">
                    <div className="inline-flex items-center gap-2 text-xs font-semibold text-blue-700">
                      <Target className="w-4 h-4" aria-hidden="true" />
                      <span>Next Resilience Milestone</span>
                    </div>
                    <h2 className="text-base font-bold text-slate-900">
                      {profile.nextBadge.name}
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                      {profile.nextBadge.criteria}
                    </p>
                    <div className="rounded-lg bg-slate-50 border border-slate-200 p-3.5 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-500 font-medium">Current Progress</span>
                        <span className="font-semibold text-slate-900 tabular-nums">
                          {profile.nextBadge.progressLabel}
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-slate-200 overflow-hidden">
                        <div
                          className="h-full bg-blue-600 rounded-full"
                          style={{
                            width: `${
                              profile.nextBadge.progressTarget > 0
                                ? Math.round(
                                    (profile.nextBadge.progressCurrent /
                                      profile.nextBadge.progressTarget) *
                                      100
                                  )
                                : 0
                            }%`,
                          }}
                        />
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5 pt-2">
                    <Link
                      to="/inbox"
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700"
                    >
                      <Inbox className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Check Inbox</span>
                    </Link>
                    <Link
                      to="/learner/campaigns"
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-slate-100 text-slate-800 hover:bg-slate-200"
                    >
                      <ClipboardCheck className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>My Campaigns</span>
                    </Link>
                  </div>
                </>
              ) : (
                <div className="space-y-3">
                  <div className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-700">
                    <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                    <span>Phishing Sentinel Rank Achieved</span>
                  </div>
                  <h2 className="text-base font-bold text-slate-900">
                    All 6 Phishing Resilience Badges Unlocked
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    You have reached every phishing-reporting and awareness milestone. Keep
                    inspecting incoming messages and reviewing campaign takeaways to stay sharp.
                  </p>
                  <div className="pt-2">
                    <Link
                      to="/learner/campaigns"
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700"
                    >
                      <ClipboardCheck className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Review My Campaigns</span>
                    </Link>
                  </div>
                </div>
              )}
            </section>

            <section className="lg:col-span-7 rounded-xl bg-white border border-slate-200 p-6">
              <h2 className="text-base font-bold text-slate-900">Recent Activity</h2>
              <p className="text-xs text-slate-500 mb-4">Latest simulation interactions</p>
              {data.recentActivity.length === 0 ? (
                <div className="py-10 text-center text-sm text-slate-500">
                  No activity recorded yet. Visit your Simulated Inbox to get started.
                </div>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {data.recentActivity.map((act) => (
                    <li key={act.id} className="py-3 flex items-start justify-between gap-3">
                      <div className="flex items-start gap-2.5 min-w-0">
                        {act.event_type === 'reported_phishing' ||
                        act.event_type === 'lesson_completed' ? (
                          <CheckCircle2
                            className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                        ) : act.event_type === 'link_clicked' ? (
                          <ShieldAlert
                            className="w-4 h-4 text-amber-600 shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                        ) : (
                          <Inbox className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" aria-hidden="true" />
                        )}
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-slate-900">
                            {EVENT_LABELS[act.event_type] || act.event_type}
                          </div>
                          <div className="text-xs text-slate-500 truncate">{act.email_subject}</div>
                        </div>
                      </div>
                      <span className="text-xs text-slate-400 tabular-nums whitespace-nowrap">
                        {formatDateTime(act.event_time)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </div>
      ) : null}
    </LearnerLayout>
  );
}
