import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Compass,
  Search,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type { Category, Opportunity } from '../../types/domain';
import { isSupabaseConfigured } from '../../services/supabase/client';
import {
  DEFAULT_CATEGORIES,
  fetchActiveOpportunities,
  fetchCategories,
  fetchUpcomingDeadlines,
  subscribeToOpportunities,
} from '../../services/opportunities/opportunityService';
import { formatDisplayDate } from '../../utils/opportunityRules';
import { CategoryIcon, getCategoryTheme } from '../../components/common/CategoryIcon';
import { OpportunityCard } from '../../components/opportunities/OpportunityCard';
import { SupabaseNotice } from '../../components/common/SupabaseNotice';
import { SkeletonList } from '../../components/common/SkeletonList';
import { AiOpportunityAssistant } from '../../components/assistant/AiOpportunityAssistant';

export function HomePage() {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [categories, setCategories] = useState<
    Array<Pick<Category, 'name' | 'slug' | 'icon'>>
  >(DEFAULT_CATEGORIES);
  const [latest, setLatest] = useState<Opportunity[]>([]);
  const [verifiedHighlights, setVerifiedHighlights] = useState<Opportunity[]>([]);
  const [upcoming, setUpcoming] = useState<Opportunity[]>([]);
  const [activeTotal, setActiveTotal] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured());
  const [error, setError] = useState<string | null>(null);

  const configured = isSupabaseConfigured();

  const loadHomeData = useCallback(async () => {
    if (!isSupabaseConfigured()) {
      setLoading(false);
      return;
    }

    try {
      setError(null);
      const [cats, latestRes, deadlinesRes] = await Promise.all([
        fetchCategories(),
        fetchActiveOpportunities({ sort: 'newest', page: 1, pageSize: 6 }),
        fetchUpcomingDeadlines(5),
      ]);
      if (cats.length > 0) setCategories(cats);
      setLatest(latestRes.items.slice(0, 4));
      setActiveTotal(latestRes.total);
      setVerifiedHighlights(
        latestRes.items
          .filter((o) => o.verification_status === 'verified')
          .slice(0, 3)
      );
      setUpcoming(deadlinesRes);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load opportunities from the database.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadHomeData();
    if (!isSupabaseConfigured()) return;
    const unsubscribe = subscribeToOpportunities(() => {
      void loadHomeData();
    });
    return unsubscribe;
  }, [loadHomeData]);

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    const q = searchTerm.trim();
    navigate(q ? `/opportunities?q=${encodeURIComponent(q)}` : '/opportunities');
  }

  return (
    <div>
      {/* Hero Section */}
      <section className="border-b border-slate-200 bg-gradient-to-br from-sky-50 via-white to-emerald-50/70">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            <div className="lg:col-span-7 flex flex-col justify-center">
              <p className="text-xs font-semibold tracking-wide text-emerald-700">
                Nonpartisan Public-Interest Discovery Desk
              </p>
              <h1
                className="mt-3 font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-bold tracking-tight text-navy-900 leading-[1.12]"
                style={{ textWrap: 'balance' }}
              >
                Find opportunities. Understand your options.{' '}
                <span className="text-emerald-700">Take your next step.</span>
              </h1>
              <p className="mt-4 max-w-2xl text-base sm:text-lg text-slate-600 leading-relaxed">
                Discover internships, scholarships, training and funding opportunities from credible sources. Understand the requirements and find out how to apply.
              </p>

              <form
                onSubmit={handleSearchSubmit}
                role="search"
                aria-label="Search opportunities"
                className="mt-7 flex flex-col sm:flex-row gap-2.5 max-w-xl"
              >
                <div className="relative flex-1">
                  <label htmlFor="hero-search-input" className="sr-only">
                    Search for opportunities
                  </label>
                  <Search
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    id="hero-search-input"
                    type="search"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search by title, organization, or keyword..."
                    className="w-full rounded-lg border border-slate-300 bg-white pl-10 pr-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="rounded-lg bg-emerald-600 px-6 py-3 text-sm font-semibold text-white hover:bg-emerald-700 transition-colors whitespace-nowrap shrink-0"
                >
                  Search
                </button>
              </form>

              <div className="mt-5 flex flex-wrap items-center gap-4">
                <Link
                  to="/opportunities"
                  className="inline-flex items-center gap-2 text-sm font-semibold text-navy-900 hover:text-emerald-700 transition-colors"
                >
                  <span>Browse all opportunities</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
                <span className="hidden sm:inline text-slate-300" aria-hidden="true">
                  ·
                </span>
                <Link
                  to="/how-it-works"
                  className="text-sm font-medium text-slate-600 hover:text-navy-900 transition-colors"
                >
                  How verification works
                </Link>
              </div>
            </div>

            {/* Right Trust & Live Status Panel */}
            <div className="lg:col-span-5 flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6">
              <div>
                <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-4">
                  <div>
                    <p className="text-xs font-medium text-slate-500">
                      Active Published Listings
                    </p>
                    <p className="mt-1 font-display text-3xl font-bold text-navy-900 tabular-nums">
                      {configured ? activeTotal : 0}
                    </p>
                  </div>
                  <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                    <ShieldCheck className="w-6 h-6" aria-hidden="true" />
                  </div>
                </div>

                <dl className="mt-5 space-y-4">
                  <div className="flex items-start gap-3">
                    <CheckCircle2
                      className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0"
                      aria-hidden="true"
                    />
                    <div>
                      <dt className="text-sm font-semibold text-navy-900">
                        Transparent Source Verification
                      </dt>
                      <dd className="mt-0.5 text-xs text-slate-600 leading-relaxed">
                        Every verified listing shows the official source URL, last checked date, and editor review status.
                      </dd>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <Calendar
                      className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0"
                      aria-hidden="true"
                    />
                    <div>
                      <dt className="text-sm font-semibold text-navy-900">
                        Automatic Deadline Filtering
                      </dt>
                      <dd className="mt-0.5 text-xs text-slate-600 leading-relaxed">
                        Expired opportunities automatically leave active discovery so young people never waste time on closed calls.
                      </dd>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <Compass
                      className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0"
                      aria-hidden="true"
                    />
                    <div>
                      <dt className="text-sm font-semibold text-navy-900">
                        Direct Official Applications
                      </dt>
                      <dd className="mt-0.5 text-xs text-slate-600 leading-relaxed">
                        No account needed to browse or save locally. We send you directly to the official provider to apply.
                      </dd>
                    </div>
                  </div>
                </dl>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Categories Explorer */}
      <section
        aria-labelledby="categories-heading"
        className="border-b border-slate-200 bg-gradient-to-b from-[#EFF5FA] to-[#F8FAFC]"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-10">
          <div className="flex items-center justify-between gap-4 mb-6">
            <div>
              <h2
                id="categories-heading"
                className="font-display text-lg font-bold text-navy-900"
              >
                Explore Categories
              </h2>
              <p className="mt-0.5 text-xs text-slate-600">
                Browse credible pathways organized by opportunity type
              </p>
            </div>
            <Link
              to="/opportunities"
              className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 inline-flex items-center gap-1 whitespace-nowrap"
            >
              <span>All Opportunities</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3.5">
            {categories.map((cat) => {
              const theme = getCategoryTheme(cat.icon);
              return (
                <Link
                  key={cat.slug}
                  to={`/categories/${cat.slug}`}
                  className={`group flex flex-col items-center justify-center rounded-xl border border-slate-200/90 bg-white px-3 py-5 text-center shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm ${theme.hoverBorder}`}
                >
                  <span
                    className={`flex h-12 w-12 items-center justify-center rounded-xl border transition-transform duration-200 group-hover:scale-105 ${theme.iconBg}`}
                  >
                    <CategoryIcon icon={cat.icon} className="w-7 h-7" />
                  </span>
                  <span className="mt-3 text-xs font-semibold text-navy-900 leading-snug">
                    {cat.name}
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Main Content: Latest Opportunities + AI Assistant + Upcoming Deadlines */}
      <section className="bg-slate-50/60 py-10">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          {!configured && (
            <div className="mb-8">
              <SupabaseNotice />
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="mb-8 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
            >
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Column: Latest & Verified Opportunities */}
            <div className="lg:col-span-8 space-y-8">
              <div>
                <div className="flex items-center justify-between gap-4 mb-4">
                  <h2 className="font-display text-xl font-bold text-navy-900">
                    Recently Published Opportunities
                  </h2>
                  <Link
                    to="/opportunities"
                    className="text-sm font-semibold text-emerald-700 hover:text-emerald-800 inline-flex items-center gap-1 whitespace-nowrap"
                  >
                    <span>View All</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                </div>

                {loading ? (
                  <SkeletonList count={3} />
                ) : latest.length > 0 ? (
                  <div className="space-y-4">
                    {latest.map((opp) => (
                      <OpportunityCard key={opp.id} opportunity={opp} />
                    ))}
                  </div>
                ) : (
                  <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
                    <p className="font-display text-base font-semibold text-navy-900">
                      No active opportunities published yet
                    </p>
                    <p className="mt-1.5 text-sm text-slate-600 max-w-md mx-auto">
                      {configured
                        ? 'Authorized editors can publish verified opportunities from the Editor Dashboard.'
                        : 'Once Supabase is connected and editors publish opportunities, active listings will appear here in real time.'}
                    </p>
                    <div className="mt-5 flex flex-wrap justify-center gap-3">
                      <Link
                        to="/opportunities"
                        className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-navy-900 hover:bg-slate-50"
                      >
                        Open Discovery Page
                      </Link>
                      <Link
                        to="/admin/login"
                        className="rounded-lg bg-navy-900 px-4 py-2 text-xs font-semibold text-white hover:bg-navy-800"
                      >
                        Editor Login
                      </Link>
                    </div>
                  </div>
                )}
              </div>

              {verifiedHighlights.length > 0 && (
                <div>
                  <div className="flex items-center gap-2 mb-4">
                    <ShieldCheck
                      className="w-5 h-5 text-emerald-700"
                      aria-hidden="true"
                    />
                    <h2 className="font-display text-xl font-bold text-navy-900">
                      Verified Opportunity Highlights
                    </h2>
                  </div>
                  <div className="space-y-4">
                    {verifiedHighlights.map((opp) => (
                      <OpportunityCard key={`verified-${opp.id}`} opportunity={opp} />
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Right Sidebar: AI Assistant + Upcoming Deadlines */}
            <aside className="lg:col-span-4 space-y-6">
              <AiOpportunityAssistant compact />

              <section
                aria-labelledby="upcoming-deadlines-heading"
                className="rounded-xl border border-slate-200 bg-white p-5"
              >
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
                  <h2
                    id="upcoming-deadlines-heading"
                    className="font-display text-base font-bold text-navy-900 flex items-center gap-2"
                  >
                    <Calendar className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                    <span>Upcoming Deadlines</span>
                  </h2>
                  <Link
                    to="/opportunities?sort=closing_soon"
                    className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 whitespace-nowrap"
                  >
                    View All
                  </Link>
                </div>

                {loading ? (
                  <div className="mt-4 space-y-3 animate-pulse">
                    <div className="h-4 w-3/4 bg-slate-100 rounded" />
                    <div className="h-4 w-2/3 bg-slate-100 rounded" />
                  </div>
                ) : upcoming.length > 0 ? (
                  <ul className="mt-3 divide-y divide-slate-100">
                    {upcoming.map((opp) => (
                      <li key={opp.id} className="py-3 first:pt-1 last:pb-0">
                        <Link
                          to={`/opportunities/${opp.slug}`}
                          className="group block"
                        >
                          <p className="text-sm font-semibold text-navy-900 group-hover:text-emerald-700 transition-colors">
                            {opp.title}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                            {opp.organization_name} · Closes{' '}
                            {formatDisplayDate(opp.application_deadline)}
                          </p>
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-4 text-xs text-slate-500 leading-relaxed">
                    No upcoming deadlines are available yet. Active closing dates will appear here automatically.
                  </p>
                )}
              </section>
            </aside>
          </div>
        </div>
      </section>

      {/* How It Works & Trust Explanation */}
      <section className="border-t border-slate-200 bg-white py-12">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-10">
          <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-6 sm:p-8">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
              <div>
                <h2 className="font-display text-lg font-bold text-navy-900 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                  <span>How Youth Opportunity Desk Works</span>
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  Three clear steps from discovery to official application.
                </p>
              </div>
              <Link
                to="/how-it-works"
                className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 whitespace-nowrap"
              >
                Read full guide &rarr;
              </Link>
            </div>

            <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="flex items-start gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-xs font-bold text-white tabular-nums">
                  1
                </span>
                <div>
                  <h3 className="text-sm font-bold text-navy-900">Find Opportunities</h3>
                  <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                    Search and filter active internships, scholarships, grants, and training by category, location, and deadline.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-xs font-bold text-white tabular-nums">
                  2
                </span>
                <div>
                  <h3 className="text-sm font-bold text-navy-900">Check the Fit</h3>
                  <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                    Review eligibility rules, check the verification record and last-checked date, or ask the AI Assistant in plain English.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-xs font-bold text-white tabular-nums">
                  3
                </span>
                <div>
                  <h3 className="text-sm font-bold text-navy-900">Take Action</h3>
                  <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                    Save deadlines locally without creating an account and apply directly on the official provider&apos;s website.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="rounded-xl border border-slate-200 p-6">
              <h3 className="font-display text-base font-bold text-navy-900">
                Verification Transparency Standard
              </h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Listings are never automatically marked verified. Authorized editors explicitly verify the official provider URL, record verification notes, and log the date checked. Listings awaiting checks display &ldquo;Needs Review&rdquo; or &ldquo;Unverified&rdquo;.
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 p-6">
              <h3 className="font-display text-base font-bold text-navy-900">
                Nonpartisan &amp; Privacy-Conscious
              </h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Youth Opportunity Desk is a public-interest information service. We never collect CVs, identity documents, payment information, or political data. Saved bookmarks stay privately in your own browser.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
