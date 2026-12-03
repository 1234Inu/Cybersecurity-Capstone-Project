import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  CheckCircle2,
  Crown,
  Eye,
  Flame,
  GraduationCap,
  Lock,
  Shield,
  ShieldCheck,
  Target,
} from 'lucide-react';
import { computeResilienceProfile } from '../../server/utils/analytics';
import type { BadgeTier, ComputedMetrics, LearnerBadge } from '../types';

interface PhishingResilienceBadgesProps {
  badges: LearnerBadge[];
  metrics?: ComputedMetrics;
  showFilterTabs?: boolean;
  progressLink?: boolean;
}

const TIER_STYLES: Record<
  BadgeTier,
  {
    label: string;
    cardEarned: string;
    emblemEarned: string;
    tierPill: string;
    progressBar: string;
  }
> = {
  bronze: {
    label: 'Bronze',
    cardEarned: 'border-amber-200 bg-gradient-to-br from-amber-50/80 to-white',
    emblemEarned: 'bg-amber-600 text-white shadow-sm shadow-amber-900/15',
    tierPill: 'bg-amber-100 text-amber-900 border-amber-200',
    progressBar: 'bg-amber-600',
  },
  silver: {
    label: 'Silver',
    cardEarned: 'border-sky-200 bg-gradient-to-br from-sky-50/80 to-white',
    emblemEarned: 'bg-slate-700 text-white shadow-sm shadow-slate-900/15',
    tierPill: 'bg-slate-100 text-slate-800 border-slate-300',
    progressBar: 'bg-blue-600',
  },
  gold: {
    label: 'Gold',
    cardEarned: 'border-yellow-300 bg-gradient-to-br from-yellow-50/80 to-white',
    emblemEarned: 'bg-blue-700 text-white shadow-sm shadow-blue-900/20',
    tierPill: 'bg-yellow-100 text-yellow-900 border-yellow-300',
    progressBar: 'bg-blue-600',
  },
  platinum: {
    label: 'Platinum',
    cardEarned: 'border-indigo-300 bg-gradient-to-br from-indigo-50/80 to-white',
    emblemEarned: 'bg-slate-900 text-blue-300 ring-2 ring-blue-400/50 shadow-sm',
    tierPill: 'bg-indigo-100 text-indigo-900 border-indigo-200',
    progressBar: 'bg-indigo-600',
  },
};

function renderBadgeIcon(badgeId: string, className: string) {
  switch (badgeId) {
    case 'first-report':
      return <Shield className={className} aria-hidden="true" />;
    case 'phishing-detective':
      return <Eye className={className} aria-hidden="true" />;
    case 'zero-click-streak':
      return <Flame className={className} aria-hidden="true" />;
    case 'rapid-spotter':
      return <Target className={className} aria-hidden="true" />;
    case 'security-scholar':
      return <GraduationCap className={className} aria-hidden="true" />;
    case 'resilience-champion':
      return <Crown className={className} aria-hidden="true" />;
    default:
      return <Award className={className} aria-hidden="true" />;
  }
}

export function PhishingResilienceBadges({
  badges,
  metrics,
  showFilterTabs = true,
  progressLink = true,
}: PhishingResilienceBadgesProps) {
  const [filter, setFilter] = useState<'all' | 'earned' | 'in_progress'>('all');

  const profile = useMemo(() => computeResilienceProfile(badges), [badges]);

  const filteredBadges = useMemo(() => {
    if (filter === 'earned') return badges.filter((b) => b.earned);
    if (filter === 'in_progress') return badges.filter((b) => !b.earned);
    return badges;
  }, [badges, filter]);

  return (
    <section
      aria-labelledby="phishing-resilience-heading"
      className="rounded-xl bg-white border border-slate-200 overflow-hidden"
    >
      {/* Resilience Rank Header */}
      <div className="bg-slate-900 text-white p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-blue-300">
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
            <span>Phishing Resilience Program</span>
          </div>
          <h2 id="phishing-resilience-heading" className="text-lg sm:text-xl font-bold tracking-tight">
            Phishing Resilience Badges
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 max-w-2xl">
            Unlock digital milestone badges by accurately spotting and reporting phishing
            simulations before clicking risky links.
          </p>
        </div>

        <div className="rounded-xl bg-slate-800/90 border border-slate-700 px-4 py-3.5 sm:min-w-[290px] space-y-2 shrink-0">
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="text-xs text-slate-400">Current Resilience Rank</div>
              <div className="text-base font-bold text-white">{profile.rankTitle}</div>
            </div>
            <div className="text-right tabular-nums">
              <div className="text-lg font-bold text-blue-300">
                {profile.earnedCount} / {profile.totalCount}
              </div>
              <div className="text-xs text-slate-400">Badges Earned</div>
            </div>
          </div>

          <div
            className="w-full h-2 rounded-full bg-slate-700 overflow-hidden"
            role="progressbar"
            aria-valuenow={profile.completionPercent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Phishing Resilience milestone completion"
          >
            <div
              className="h-full bg-blue-500 rounded-full transition-all duration-300"
              style={{ width: `${profile.completionPercent}%` }}
            />
          </div>

          <div className="flex items-center justify-between gap-4 text-xs text-slate-300">
            <span className="truncate">
              {profile.nextRankTitle
                ? `Next rank: ${profile.nextRankTitle}`
                : 'Maximum resilience rank achieved'}
            </span>
            {metrics && (
              <span className="tabular-nums text-emerald-300 font-medium whitespace-nowrap shrink-0">
                {metrics.reportRate.toFixed(0)}% Report Rate
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Filter & Actions Bar */}
      <div className="px-6 py-4 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-3">
        {showFilterTabs ? (
          <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Badge milestone filter">
            {[
              { id: 'all' as const, label: `All Milestones (${badges.length})` },
              { id: 'earned' as const, label: `Unlocked (${profile.earnedCount})` },
              {
                id: 'in_progress' as const,
                label: `In Progress (${badges.length - profile.earnedCount})`,
              },
            ].map((tab) => {
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-blue-600 text-white'
                      : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        ) : (
          <div className="text-xs font-medium text-slate-600">
            {profile.earnedCount} of {profile.totalCount} resilience milestones unlocked
          </div>
        )}

        {progressLink && (
          <Link
            to="/progress"
            className="text-xs font-semibold text-blue-600 hover:text-blue-700 hover:underline whitespace-nowrap"
          >
            View Full Security Progress
          </Link>
        )}
      </div>

      {/* Digital Badges Grid */}
      <div className="p-6">
        {filteredBadges.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center space-y-2">
            <Award className="w-8 h-8 text-slate-400 mx-auto" aria-hidden="true" />
            <p className="text-sm font-semibold text-slate-900">
              {filter === 'earned'
                ? 'No Phishing Resilience badges unlocked yet'
                : 'Every Phishing Resilience badge is already unlocked!'}
            </p>
            <p className="text-xs text-slate-600 max-w-md mx-auto">
              {filter === 'earned'
                ? 'Inspect emails in your Simulated Inbox and report suspicious messages accurately to earn your first digital badge.'
                : 'Outstanding vigilance across all simulated phishing exercises.'}
            </p>
            {filter === 'earned' && (
              <div className="pt-2">
                <Link
                  to="/inbox"
                  className="inline-flex items-center px-3.5 py-2 rounded-lg text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700"
                >
                  Open Simulated Inbox
                </Link>
              </div>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredBadges.map((badge) => {
              const style = TIER_STYLES[badge.tier] || TIER_STYLES.bronze;
              const pct =
                badge.progressTarget > 0
                  ? Math.min(100, Math.round((badge.progressCurrent / badge.progressTarget) * 100))
                  : 0;

              return (
                <article
                  key={badge.id}
                  data-badge-id={badge.id}
                  data-earned={badge.earned ? 'true' : 'false'}
                  className={`rounded-xl border p-4 flex flex-col justify-between gap-4 transition-shadow ${
                    badge.earned
                      ? `${style.cardEarned} shadow-sm`
                      : 'border-slate-200 bg-slate-50/60'
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                            badge.earned
                              ? style.emblemEarned
                              : 'bg-slate-200 text-slate-500 border border-slate-300'
                          }`}
                        >
                          {renderBadgeIcon(badge.id, 'w-5 h-5')}
                        </div>
                        <div className="min-w-0">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold border ${
                              badge.earned
                                ? style.tierPill
                                : 'bg-slate-100 text-slate-600 border-slate-200'
                            }`}
                          >
                            {style.label} Milestone
                          </span>
                          <h3 className="mt-1 text-sm font-bold text-slate-900 truncate">
                            {badge.name}
                          </h3>
                        </div>
                      </div>

                      {badge.earned ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Earned</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium bg-white text-slate-600 border border-slate-200 shrink-0">
                          <Lock className="w-3 h-3" aria-hidden="true" />
                          <span>Locked</span>
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-slate-600 leading-relaxed">{badge.description}</p>
                  </div>

                  <div className="space-y-1.5 pt-2 border-t border-slate-200/70">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="text-slate-500 font-medium">Milestone Progress</span>
                      <span className="font-semibold text-slate-800 tabular-nums">
                        {badge.progressLabel}
                      </span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-slate-200 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          badge.earned ? 'bg-emerald-600' : style.progressBar
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <p className="text-[11px] text-slate-500 leading-snug pt-0.5">
                      Goal: {badge.criteria}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
