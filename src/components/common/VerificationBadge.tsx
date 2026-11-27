import { AlertCircle, CheckCircle2, HelpCircle } from 'lucide-react';
import type { VerificationStatus } from '../../types/domain';
import { formatDisplayDate, isRecentlyChecked } from '../../utils/opportunityRules';

export function VerificationBadge({
  status,
  lastCheckedAt,
  showLastChecked = false,
}: {
  status: VerificationStatus;
  lastCheckedAt?: string | null;
  showLastChecked?: boolean;
}) {
  const recent = isRecentlyChecked(lastCheckedAt ?? null);

  const config: Record<
    VerificationStatus,
    { label: string; textColor: string; Icon: typeof CheckCircle2 }
  > = {
    verified: {
      label: 'Verified Source',
      textColor: 'text-emerald-700',
      Icon: CheckCircle2,
    },
    needs_review: {
      label: 'Needs Review',
      textColor: 'text-amber-700',
      Icon: AlertCircle,
    },
    unverified: {
      label: 'Unverified',
      textColor: 'text-slate-600',
      Icon: HelpCircle,
    },
  };

  const current = config[status] ?? config.unverified;
  const Icon = current.Icon;

  return (
    <div className="inline-flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium">
      <span className={`inline-flex items-center gap-1.5 whitespace-nowrap ${current.textColor}`}>
        <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>{current.label}</span>
      </span>
      {showLastChecked && (
        <>
          <span className="text-slate-300" aria-hidden="true">
            ·
          </span>
          <span className="text-slate-600 tabular-nums">
            Last checked: {formatDisplayDate(lastCheckedAt ?? null)}
            {!recent && lastCheckedAt ? ' (Not checked recently)' : ''}
          </span>
        </>
      )}
    </div>
  );
}
