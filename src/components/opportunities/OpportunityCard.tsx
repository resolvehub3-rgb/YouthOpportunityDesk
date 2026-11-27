import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  Calendar,
  MapPin,
} from 'lucide-react';
import type { Opportunity } from '../../types/domain';
import {
  DELIVERY_MODE_LABELS,
  OPPORTUNITY_TYPE_LABELS,
  daysUntilDeadline,
  formatDisplayDate,
} from '../../utils/opportunityRules';
import { VerificationBadge } from '../common/VerificationBadge';
import { useBookmarks } from '../../contexts/BookmarkContext';

export function OpportunityCard({ opportunity }: { opportunity: Opportunity }) {
  const { isSaved, toggleSave } = useBookmarks();
  const saved = isSaved(opportunity.id);
  const daysLeft = daysUntilDeadline(opportunity.application_deadline);
  const typeLabel =
    OPPORTUNITY_TYPE_LABELS[opportunity.opportunity_type] ?? opportunity.opportunity_type;
  const modeLabel =
    DELIVERY_MODE_LABELS[opportunity.delivery_mode] ?? opportunity.delivery_mode;

  return (
    <article className="rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-emerald-300">
      {opportunity.is_demo && (
        <div className="mb-3 flex items-center gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>DEMO DATA — NOT A REAL OPPORTUNITY</span>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <VerificationBadge status={opportunity.verification_status} />
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <span>{opportunity.category?.name ?? typeLabel}</span>
          <span aria-hidden="true">·</span>
          <span>{typeLabel}</span>
        </div>
      </div>

      <div className="mt-2.5">
        <Link
          to={`/opportunities/${opportunity.slug}`}
          className="group block focus-visible:outline-2 focus-visible:outline-emerald-600 rounded"
        >
          <h3 className="font-display text-lg font-bold text-navy-900 group-hover:text-emerald-700 transition-colors">
            {opportunity.title}
          </h3>
        </Link>
        <p className="mt-1 text-sm font-medium text-slate-700">
          {opportunity.organization_name}
        </p>
        <p className="mt-2 text-sm text-slate-600 line-clamp-2 leading-relaxed">
          {opportunity.summary}
        </p>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-600">
        <span className="inline-flex items-center gap-1.5">
          <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
          <span>
            {opportunity.location} · {modeLabel}
          </span>
        </span>
        <span className="inline-flex items-center gap-1.5 tabular-nums">
          <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
          <span>
            Deadline: {formatDisplayDate(opportunity.application_deadline)}
            {daysLeft > 0 && daysLeft <= 7 ? ` (${daysLeft}d left)` : ''}
          </span>
        </span>
      </div>

      <div className="mt-4 pt-3.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => toggleSave(opportunity)}
          aria-pressed={saved}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
            saved
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
          }`}
        >
          {saved ? (
            <>
              <BookmarkCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Saved</span>
            </>
          ) : (
            <>
              <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Save Opportunity</span>
            </>
          )}
        </button>

        <Link
          to={`/opportunities/${opportunity.slug}`}
          className="inline-flex items-center gap-1.5 rounded-lg bg-navy-900 px-4 py-2 text-xs font-medium text-white hover:bg-emerald-700 transition-colors whitespace-nowrap shrink-0"
        >
          <span>View Details</span>
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}
