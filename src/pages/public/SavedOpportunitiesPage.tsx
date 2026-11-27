import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bookmark,
  Calendar,
  Clock,
  ExternalLink,
  Trash2,
} from 'lucide-react';
import type { Opportunity } from '../../types/domain';
import { useBookmarks } from '../../contexts/BookmarkContext';
import { isSupabaseConfigured } from '../../services/supabase/client';
import { fetchSavedOpportunitiesLive } from '../../services/opportunities/opportunityService';
import {
  daysUntilDeadline,
  formatDisplayDate,
  getEffectiveStatus,
  isValidHttpUrl,
} from '../../utils/opportunityRules';
import { VerificationBadge } from '../../components/common/VerificationBadge';

export function SavedOpportunitiesPage() {
  const { bookmarks, removeSaved } = useBookmarks();
  const [liveMap, setLiveMap] = useState<Record<string, Opportunity>>({});
  const [loading, setLoading] = useState(false);

  const configured = isSupabaseConfigured();

  useEffect(() => {
    if (!configured || bookmarks.length === 0) {
      setLiveMap({});
      return;
    }

    let mounted = true;
    setLoading(true);
    fetchSavedOpportunitiesLive(bookmarks.map((b) => b.id))
      .then((rows) => {
        if (!mounted) return;
        const map: Record<string, Opportunity> = {};
        for (const row of rows) {
          map[row.id] = row;
        }
        setLiveMap(map);
      })
      .catch(() => {
        // Fallback to local snapshot metadata if RPC unavailable
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [bookmarks, configured]);

  const sortedBookmarks = [...bookmarks].sort((a, b) => {
    const aTime = new Date(
      liveMap[a.id]?.application_deadline ?? a.application_deadline
    ).getTime();
    const bTime = new Date(
      liveMap[b.id]?.application_deadline ?? b.application_deadline
    ).getTime();
    return aTime - bTime;
  });

  return (
    <div className="bg-slate-50/60 min-h-[75vh] py-10">
      <div className="mx-auto max-w-4xl px-4 sm:px-6">
        <div className="mb-8">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-navy-900">
            Saved Opportunities &amp; Deadlines
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Bookmarked opportunities are stored privately in your browser without requiring an account. Deadlines are checked against live records.
          </p>
        </div>

        {bookmarks.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
            <Bookmark
              className="mx-auto w-8 h-8 text-slate-300"
              aria-hidden="true"
            />
            <h2 className="mt-4 font-display text-lg font-bold text-navy-900">
              No saved opportunities yet
            </h2>
            <p className="mt-2 text-sm text-slate-600 max-w-md mx-auto">
              Save opportunities while browsing to keep track of their application deadlines here on your device.
            </p>
            <Link
              to="/opportunities"
              className="mt-5 inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              Browse Opportunities
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {loading && (
              <p className="text-xs text-slate-500">
                Checking latest opportunity deadlines and statuses...
              </p>
            )}

            {sortedBookmarks.map((bm) => {
              const live = liveMap[bm.id];
              const title = live?.title ?? bm.title;
              const org = live?.organization_name ?? bm.organization_name;
              const deadline =
                live?.application_deadline ?? bm.application_deadline;
              const effectiveStatus = live
                ? getEffectiveStatus(live)
                : new Date(deadline).getTime() <= Date.now()
                ? 'expired'
                : 'published';
              const isExpiredOrArchived =
                effectiveStatus === 'expired' || effectiveStatus === 'archived';
              const daysLeft = daysUntilDeadline(deadline);

              return (
                <article
                  key={bm.id}
                  className={`rounded-xl border bg-white p-5 ${
                    isExpiredOrArchived ? 'border-slate-200 bg-slate-50/70' : 'border-slate-200'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2.5 text-xs">
                        {isExpiredOrArchived ? (
                          <span className="inline-flex items-center gap-1 font-semibold text-red-700">
                            <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>
                              {effectiveStatus === 'archived'
                                ? 'Archived'
                                : 'Expired'}
                            </span>
                          </span>
                        ) : live ? (
                          <VerificationBadge status={live.verification_status} />
                        ) : (
                          <span className="font-medium text-emerald-700">
                            Saved locally
                          </span>
                        )}
                        <span className="text-slate-300" aria-hidden="true">
                          ·
                        </span>
                        <span className="inline-flex items-center gap-1 text-slate-600 tabular-nums">
                          <Calendar className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                          <span>
                            Deadline: {formatDisplayDate(deadline)}
                            {!isExpiredOrArchived && daysLeft > 0
                              ? ` (${daysLeft} days left)`
                              : ''}
                          </span>
                        </span>
                      </div>

                      <h2 className="mt-2 font-display text-lg font-bold text-navy-900">
                        {title}
                      </h2>
                      <p className="mt-0.5 text-sm text-slate-600">{org}</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {!isExpiredOrArchived && (
                        <Link
                          to={`/opportunities/${live?.slug ?? bm.slug}`}
                          className="rounded-lg bg-navy-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 transition-colors"
                        >
                          View Details
                        </Link>
                      )}
                      {live &&
                        !isExpiredOrArchived &&
                        isValidHttpUrl(live.application_url) && (
                          <a
                            href={live.application_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                          >
                            <span>Official Site</span>
                            <ExternalLink className="w-3 h-3" aria-hidden="true" />
                          </a>
                        )}
                      <button
                        type="button"
                        onClick={() => removeSaved(bm.id)}
                        aria-label={`Remove ${title} from saved opportunities`}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-red-50 hover:text-red-700 hover:border-red-200 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Remove</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
