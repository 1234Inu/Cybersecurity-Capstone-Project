import { CampaignStatus, TemplateType } from '../types';

const STATUS_STYLES: Record<CampaignStatus, { label: string; className: string }> = {
  draft: {
    label: 'Draft',
    className: 'bg-slate-100 text-slate-700 border-slate-200',
  },
  scheduled: {
    label: 'Scheduled',
    className: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  active: {
    label: 'Active',
    className: 'bg-blue-50 text-blue-700 border-blue-200',
  },
  completed: {
    label: 'Completed',
    className: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  cancelled: {
    label: 'Cancelled',
    className: 'bg-red-50 text-red-700 border-red-200',
  },
};

export function StatusBadge({ status }: { status?: CampaignStatus | string | null }) {
  const safeStatus = typeof status === 'string' && status ? status : 'draft';
  const config =
    STATUS_STYLES[safeStatus as CampaignStatus] || {
      label: safeStatus.charAt(0).toUpperCase() + safeStatus.slice(1),
      className: 'bg-slate-100 text-slate-700 border-slate-200',
    };

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium border whitespace-nowrap ${config.className}`}
    >
      {config.label}
    </span>
  );
}

export function DifficultyLabel({ difficulty }: { difficulty?: 'easy' | 'medium' | 'hard' | string | null }) {
  const safe = typeof difficulty === 'string' && difficulty.trim() ? difficulty.trim().toLowerCase() : 'easy';
  const styles =
    safe === 'hard'
      ? 'text-red-700 bg-red-50 border-red-200'
      : safe === 'medium'
      ? 'text-amber-800 bg-amber-50 border-amber-200'
      : 'text-emerald-700 bg-emerald-50 border-emerald-200';

  const label = safe.charAt(0).toUpperCase() + safe.slice(1);

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium border whitespace-nowrap ${styles}`}
    >
      {label}
    </span>
  );
}

export function TemplateTypeBadge({ templateType }: { templateType?: TemplateType | string | null }) {
  const isNonPhishing = templateType === 'non_phishing';
  const styles = isNonPhishing
    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
    : 'bg-rose-50 text-rose-700 border-rose-200';
  const label = isNonPhishing ? 'Non-Phishing Template' : 'Phishing Template';

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold border whitespace-nowrap ${styles}`}
    >
      {label}
    </span>
  );
}
