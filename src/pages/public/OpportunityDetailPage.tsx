import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  Calendar,
  ExternalLink,
  Globe,
  Info,
  MapPin,
} from 'lucide-react';
import type { Opportunity } from '../../types/domain';
import { isSupabaseConfigured } from '../../services/supabase/client';
import {
  fetchOpportunityBySlug,
  subscribeToOpportunities,
} from '../../services/opportunities/opportunityService';
import {
  DELIVERY_MODE_LABELS,
  OPPORTUNITY_TYPE_LABELS,
  formatDisplayDate,
  isRecentlyChecked,
  isValidHttpUrl,
} from '../../utils/opportunityRules';
import { VerificationBadge } from '../../components/common/VerificationBadge';
import { useBookmarks } from '../../contexts/BookmarkContext';
import { AiOpportunityAssistant } from '../../components/assistant/AiOpportunityAssistant';
import { SupabaseNotice } from '../../components/common/SupabaseNotice';

export function OpportunityDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { isSaved, toggleSave } = useBookmarks();

  const [opportunity, setOpportunity] = useState<Opportunity | null>(null);
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured());
  const [error, setError] = useState<string | null>(null);

  const configured = isSupabaseConfigured();

  const loadDetail = useCallback(async () => {
    if (!slug || !isSupabaseConfigured()) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await fetchOpportunityBySlug(slug);
      setOpportunity(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load opportunity details.'
      );
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    void loadDetail();
    if (!isSupabaseConfigured()) return;
    return subscribeToOpportunities(() => {
      void loadDetail();
    });
  }, [loadDetail]);

  if (!configured) {
    return (
      <div className="mx-auto max-w-4xl px-4 sm:px-6 py-12 space-y-6">
        <Link
          to="/opportunities"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-navy-900"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to Opportunities</span>
        </Link>
        <SupabaseNotice />
      </div>
    );
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 sm:px-6 py-12 animate-pulse space-y-6">
        <div className="h-5 w-40 rounded bg-slate-200" />
        <div className="h-10 w-3/4 rounded bg-slate-200" />
        <div className="h-64 rounded-xl bg-slate-100" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-4xl px-4 sm:px-6 py-12 space-y-4">
        <Link
          to="/opportunities"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-navy-900"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to Opportunities</span>
        </Link>
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-800"
        >
          {error}
        </div>
      </div>
    );
  }

  if (!opportunity) {
    return (
      <div className="mx-auto max-w-4xl px-4 sm:px-6 py-12">
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
          <h1 className="font-display text-xl font-bold text-navy-900">
            Opportunity unavailable or expired
          </h1>
          <p className="mt-2 text-sm text-slate-600 max-w-md mx-auto">
            This listing may have passed its application deadline, been archived, or does not exist in active public listings.
          </p>
          <Link
            to="/opportunities"
            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-navy-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-navy-800"
          >
            Browse Active Opportunities
          </Link>
        </div>
      </div>
    );
  }

  const saved = isSaved(opportunity.id);
  const recentCheck = isRecentlyChecked(opportunity.last_checked_at);
  const safeApplyUrl = isValidHttpUrl(opportunity.application_url)
    ? opportunity.application_url
    : '#';
  const safeSourceUrl = isValidHttpUrl(opportunity.source_url)
    ? opportunity.source_url
    : '#';

  return (
    <div className="bg-slate-50/50 py-10">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mb-6">
          <Link
            to="/opportunities"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-navy-900"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back to Opportunities</span>
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Main Opportunity Details */}
          <div className="lg:col-span-7 space-y-6">
            <article className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
              {opportunity.is_demo && (
                <div className="mb-5 flex items-center gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-900">
                  <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>DEMO DATA — NOT A REAL OPPORTUNITY</span>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3">
                <VerificationBadge
                  status={opportunity.verification_status}
                  lastCheckedAt={opportunity.last_checked_at}
                  showLastChecked
                />
              </div>

              <h1 className="mt-4 font-display text-2xl sm:text-3xl font-bold text-navy-900 leading-tight">
                {opportunity.title}
              </h1>
              <p className="mt-2 text-base font-semibold text-slate-700">
                {opportunity.organization_name}
              </p>

              {/* Metadata line (zero-pill) */}
              <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-slate-600">
                <span>
                  {opportunity.category?.name ??
                    OPPORTUNITY_TYPE_LABELS[opportunity.opportunity_type]}
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                  <span>
                    {opportunity.location} (
                    {DELIVERY_MODE_LABELS[opportunity.delivery_mode]})
                  </span>
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 tabular-nums">
                  <Calendar className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                  <span>
                    Deadline: {formatDisplayDate(opportunity.application_deadline)}
                  </span>
                </span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">
                  Published: {formatDisplayDate(opportunity.published_at)}
                </span>
              </div>

              {/* Primary Actions */}
              <div className="mt-6 flex flex-wrap items-center gap-3 pb-6 border-b border-slate-100">
                <a
                  href={safeApplyUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 transition-colors whitespace-nowrap"
                >
                  <span>Apply on Official Website</span>
                  <ExternalLink className="w-4 h-4" aria-hidden="true" />
                </a>

                <button
                  type="button"
                  onClick={() => toggleSave(opportunity)}
                  aria-pressed={saved}
                  className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap ${
                    saved
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                      : 'border-slate-200 bg-white text-navy-900 hover:bg-slate-50'
                  }`}
                >
                  {saved ? (
                    <>
                      <BookmarkCheck className="w-4 h-4" aria-hidden="true" />
                      <span>Saved to Device</span>
                    </>
                  ) : (
                    <>
                      <Bookmark className="w-4 h-4" aria-hidden="true" />
                      <span>Save Opportunity</span>
                    </>
                  )}
                </button>
              </div>

              {/* Official Provider Notice */}
              <div className="mt-5 rounded-lg border border-slate-200 bg-slate-50 p-3.5 flex items-start gap-2.5 text-xs text-slate-700">
                <Info className="w-4 h-4 text-navy-900 shrink-0 mt-0.5" aria-hidden="true" />
                <p className="leading-relaxed">
                  Applications are submitted directly through the official provider ({opportunity.organization_name}). Youth Opportunity Desk does not process applications or collect personal documents.
                </p>
              </div>

              {/* Structured Details */}
              <div className="mt-6 space-y-6">
                <section>
                  <h2 className="font-display text-base font-bold text-navy-900">
                    Overview &amp; Description
                  </h2>
                  <p className="mt-2 text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                    {opportunity.description}
                  </p>
                </section>

                <section className="pt-5 border-t border-slate-100">
                  <h2 className="font-display text-base font-bold text-navy-900">
                    Eligibility &amp; Requirements
                  </h2>
                  <p className="mt-2 text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                    {opportunity.eligibility}
                  </p>

                  <dl className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-lg border border-slate-200 bg-slate-50/60 p-4 text-xs">
                    <div>
                      <dt className="font-semibold text-slate-500">Age Requirements</dt>
                      <dd className="mt-1 text-sm text-navy-900">
                        {opportunity.age_requirements || 'Not specified in listing'}
                      </dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-slate-500">
                        Educational Requirements
                      </dt>
                      <dd className="mt-1 text-sm text-navy-900">
                        {opportunity.education_requirements ||
                          'Not specified in listing'}
                      </dd>
                    </div>
                    <div className="sm:col-span-2">
                      <dt className="font-semibold text-slate-500">
                        Required Qualifications
                      </dt>
                      <dd className="mt-1 text-sm text-navy-900">
                        {opportunity.qualifications || 'Not specified in listing'}
                      </dd>
                    </div>
                  </dl>
                </section>

                {(opportunity.benefits || opportunity.funding_information) && (
                  <section className="pt-5 border-t border-slate-100">
                    <h2 className="font-display text-base font-bold text-navy-900">
                      Benefits &amp; Funding
                    </h2>
                    <div className="mt-2 space-y-3 text-sm text-slate-700 leading-relaxed">
                      {opportunity.benefits && <p>{opportunity.benefits}</p>}
                      {opportunity.funding_information && (
                        <p>
                          <span className="font-semibold text-navy-900">
                            Funding details:{' '}
                          </span>
                          {opportunity.funding_information}
                        </p>
                      )}
                    </div>
                  </section>
                )}

                <section className="pt-5 border-t border-slate-100">
                  <h2 className="font-display text-base font-bold text-navy-900">
                    Verification &amp; Official Source
                  </h2>
                  <div className="mt-3 rounded-lg border border-slate-200 p-4 space-y-2.5 text-xs text-slate-700">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <VerificationBadge
                        status={opportunity.verification_status}
                        lastCheckedAt={opportunity.last_checked_at}
                        showLastChecked
                      />
                    </div>
                    {!recentCheck && (
                      <p className="text-amber-800">
                        Note: This listing has not been re-checked within the past 30 days. Always verify details on the official source below before applying.
                      </p>
                    )}
                    {opportunity.verification_status !== 'verified' && (
                      <p className="text-slate-600">
                        This listing has not completed full source verification. Review the official provider page carefully.
                      </p>
                    )}
                    {opportunity.verification_notes && (
                      <p className="text-slate-600">
                        <span className="font-semibold text-navy-900">
                          Editor Verification Notes:{' '}
                        </span>
                        {opportunity.verification_notes}
                      </p>
                    )}
                    <div className="pt-1">
                      <a
                        href={safeSourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 font-semibold text-emerald-700 hover:text-emerald-800 break-all"
                      >
                        <Globe className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>Official Source: {opportunity.source_url}</span>
                        <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                      </a>
                    </div>
                  </div>
                </section>
              </div>
            </article>
          </div>

          {/* Contextual AI Opportunity Assistant */}
          <aside className="lg:col-span-5 lg:sticky lg:top-24">
            <AiOpportunityAssistant opportunity={opportunity} />
          </aside>
        </div>
      </div>
    </div>
  );
}
