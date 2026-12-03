import { Paperclip, ExternalLink } from 'lucide-react';
import { SimulationBanner } from './SimulationBanner';

interface EmailPreviewCardProps {
  senderName: string;
  senderAddress: string;
  subject: string;
  body: string;
  hasAttachment?: boolean;
  recipientLabel?: string;
}

export function EmailPreviewCard({
  senderName,
  senderAddress,
  subject,
  body,
  hasAttachment = false,
  recipientLabel = 'learner@university.example',
}: EmailPreviewCardProps) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
      <div className="p-4 border-b border-slate-200 bg-slate-50">
        <SimulationBanner />
        <div className="mt-4 space-y-1.5">
          <h3 className="text-base font-semibold text-slate-900">{subject}</h3>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600">
            <span className="font-semibold text-slate-800">{senderName}</span>
            <span className="font-mono text-slate-500">&lt;{senderAddress}&gt;</span>
            <span aria-hidden="true">·</span>
            <span>To: {recipientLabel}</span>
          </div>
        </div>
      </div>

      <div className="p-6 text-sm text-slate-700 leading-relaxed whitespace-pre-line font-sans">
        {body}
      </div>

      {hasAttachment && (
        <div className="px-6 pb-5">
          <div className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700">
            <Paperclip className="w-4 h-4 text-slate-500" aria-hidden="true" />
            <span className="font-mono">Refund_Claim_Form.html</span>
            <span className="text-slate-400">· Simulated Attachment</span>
          </div>
        </div>
      )}

      <div className="px-6 py-3 border-t border-slate-100 bg-slate-50 flex items-center gap-2 text-xs text-slate-500">
        <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
        <span>All links in simulated emails are intercepted safely inside PhishGuard.</span>
      </div>
    </div>
  );
}
