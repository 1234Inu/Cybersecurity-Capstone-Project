import { ShieldCheck } from 'lucide-react';

export function SimulationBanner({ className = '' }: { className?: string }) {
  return (
    <div
      role="note"
      className={`flex items-center gap-2.5 rounded-lg border border-blue-200 bg-blue-50 px-4 py-2.5 text-xs sm:text-sm font-medium text-blue-900 ${className}`}
    >
      <ShieldCheck className="w-4 h-4 text-blue-700 shrink-0" aria-hidden="true" />
      <span>
        This is a controlled educational phishing simulation. No real credentials are collected.
      </span>
    </div>
  );
}
