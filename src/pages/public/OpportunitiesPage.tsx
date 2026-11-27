import React, { useCallback, useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { Filter, RotateCcw, Search } from 'lucide-react';
import type { Category, Opportunity, OpportunityType } from '../../types/domain';
import { isSupabaseConfigured } from '../../services/supabase/client';
import {
  DEFAULT_CATEGORIES,
  fetchActiveOpportunities,
  fetchCategories,
  subscribeToOpportunities,
} from '../../services/opportunities/opportunityService';
import { OPPORTUNITY_TYPE_LABELS } from '../../utils/opportunityRules';
import { OpportunityCard } from '../../components/opportunities/OpportunityCard';
import { SkeletonList } from '../../components/common/SkeletonList';
import { SupabaseNotice } from '../../components/common/SupabaseNotice';

const PAGE_SIZE = 10;

export function OpportunitiesPage() {
  const { slug: categorySlugParam } = useParams<{ slug?: string }>();
  const [searchParams, setSearchParams] = useSearchParams();

  const [categories, setCategories] = useState<Category[]>([]);
  const [query, setQuery] = useState(searchParams.get('q') ?? '');
  const [selectedCategorySlug, setSelectedCategorySlug] = useState(
    categorySlugParam ?? searchParams.get('category') ?? ''
  );
  const [locationFilter, setLocationFilter] = useState(
    searchParams.get('location') ?? ''
  );
  const [eligibilityFilter, setEligibilityFilter] = useState(
    searchParams.get('eligibility') ?? ''
  );
  const [opportunityType, setOpportunityType] = useState<OpportunityType | ''>(
    (searchParams.get('type') as OpportunityType) ?? ''
  );
  const [deadlineWindow, setDeadlineWindow] = useState<'all' | '7d' | '30d' | '90d'>(
    (searchParams.get('deadline') as 'all' | '7d' | '30d' | '90d') ?? 'all'
  );
  const [sort, setSort] = useState<'newest' | 'closing_soon'>(
    searchParams.get('sort') === 'closing_soon' ? 'closing_soon' : 'newest'
  );
  const [page, setPage] = useState<number>(1);

  const [items, setItems] = useState<Opportunity[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured());
  const [error, setError] = useState<string | null>(null);

  const configured = isSupabaseConfigured();

  useEffect(() => {
    if (categorySlugParam !== undefined) {
      setSelectedCategorySlug(categorySlugParam);
      setPage(1);
    }
  }, [categorySlugParam]);

  useEffect(() => {
    const qParam = searchParams.get('q');
    if (qParam !== null) {
      setQuery(qParam);
    }
    const sortParam = searchParams.get('sort');
    if (sortParam === 'closing_soon') {
      setSort('closing_soon');
    }
  }, [searchParams]);

  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    fetchCategories()
      .then(setCategories)
      .catch(() => {
        // Categories fallback handled in UI
      });
  }, []);

  const loadOpportunities = useCallback(async () => {
    if (!isSupabaseConfigured()) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const matchedCategory = categories.find(
        (c) => c.slug === selectedCategorySlug
      );

      if (selectedCategorySlug && categories.length > 0 && !matchedCategory) {
        setItems([]);
        setTotal(0);
        setLoading(false);
        return;
      }

      const res = await fetchActiveOpportunities({
        query,
        categoryId: matchedCategory?.id,
        location: locationFilter,
        eligibility: eligibilityFilter,
        opportunityType,
        deadlineWindow,
        sort,
        page,
        pageSize: PAGE_SIZE,
      });
      setItems(res.items);
      setTotal(res.total);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load opportunities.'
      );
    } finally {
      setLoading(false);
    }
  }, [
    categories,
    deadlineWindow,
    eligibilityFilter,
    locationFilter,
    opportunityType,
    page,
    query,
    selectedCategorySlug,
    sort,
  ]);

  useEffect(() => {
    void loadOpportunities();
  }, [loadOpportunities]);

  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    return subscribeToOpportunities(() => {
      void loadOpportunities();
    });
  }, [loadOpportunities]);

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPage(1);
    const next = new URLSearchParams();
    if (query.trim()) next.set('q', query.trim());
    if (selectedCategorySlug) next.set('category', selectedCategorySlug);
    if (locationFilter.trim()) next.set('location', locationFilter.trim());
    if (eligibilityFilter.trim()) next.set('eligibility', eligibilityFilter.trim());
    if (opportunityType) next.set('type', opportunityType);
    if (deadlineWindow !== 'all') next.set('deadline', deadlineWindow);
    if (sort !== 'newest') next.set('sort', sort);
    setSearchParams(next, { replace: true });
  }

  function resetFilters() {
    setQuery('');
    setSelectedCategorySlug(categorySlugParam ?? '');
    setLocationFilter('');
    setEligibilityFilter('');
    setOpportunityType('');
    setDeadlineWindow('all');
    setSort('newest');
    setPage(1);
    setSearchParams({}, { replace: true });
  }

  const categoryOptions =
    categories.length > 0
      ? categories
      : DEFAULT_CATEGORIES.map((c) => ({ ...c, id: c.slug }));

  const activeCategoryName = categoryOptions.find(
    (c) => c.slug === selectedCategorySlug
  )?.name;

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="bg-slate-50/60 min-h-[75vh] py-10">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mb-8">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-navy-900">
            {activeCategoryName ? `${activeCategoryName}` : 'Discover Opportunities'}
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Active, published opportunities whose application deadlines have not passed.
          </p>
        </div>

        {!configured && (
          <div className="mb-6">
            <SupabaseNotice />
          </div>
        )}

        {/* Search & Filter Panel */}
        <form
          onSubmit={handleSearchSubmit}
          className="rounded-xl border border-slate-200 bg-white p-5 mb-6"
        >
          <div className="flex items-center justify-between gap-4 mb-4">
            <h2 className="text-sm font-bold text-navy-900 flex items-center gap-2">
              <Filter className="w-4 h-4 text-emerald-700" aria-hidden="true" />
              <span>Search &amp; Filter Listings</span>
            </h2>
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-navy-900"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reset Filters</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-5">
              <label
                htmlFor="filter-query"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Title, Organization, or Keyword
              </label>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  id="filter-query"
                  type="search"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setPage(1);
                  }}
                  placeholder="e.g., engineering, scholarship, Accra..."
                  className="w-full rounded-lg border border-slate-200 pl-9 pr-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
                />
              </div>
            </div>

            <div className="md:col-span-4">
              <label
                htmlFor="filter-category"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Category
              </label>
              <select
                id="filter-category"
                value={selectedCategorySlug}
                onChange={(e) => {
                  setSelectedCategorySlug(e.target.value);
                  setPage(1);
                }}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
              >
                <option value="">All Categories</option>
                {categoryOptions.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-3">
              <label
                htmlFor="filter-type"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Opportunity Type
              </label>
              <select
                id="filter-type"
                value={opportunityType}
                onChange={(e) => {
                  setOpportunityType(e.target.value as OpportunityType | '');
                  setPage(1);
                }}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
              >
                <option value="">All Types</option>
                {Object.entries(OPPORTUNITY_TYPE_LABELS).map(([val, label]) => (
                  <option key={val} value={val}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-3">
              <label
                htmlFor="filter-location"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Location
              </label>
              <input
                id="filter-location"
                type="text"
                value={locationFilter}
                onChange={(e) => {
                  setLocationFilter(e.target.value);
                  setPage(1);
                }}
                placeholder="e.g., Remote, Ghana..."
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
              />
            </div>

            <div className="md:col-span-3">
              <label
                htmlFor="filter-eligibility"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Eligibility Keyword
              </label>
              <input
                id="filter-eligibility"
                type="text"
                value={eligibilityFilter}
                onChange={(e) => {
                  setEligibilityFilter(e.target.value);
                  setPage(1);
                }}
                placeholder="e.g., undergraduate, 18-24..."
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
              />
            </div>

            <div className="md:col-span-3">
              <label
                htmlFor="filter-deadline"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Application Deadline
              </label>
              <select
                id="filter-deadline"
                value={deadlineWindow}
                onChange={(e) => {
                  setDeadlineWindow(
                    e.target.value as 'all' | '7d' | '30d' | '90d'
                  );
                  setPage(1);
                }}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
              >
                <option value="all">All Upcoming Deadlines</option>
                <option value="7d">Closing Within 7 Days</option>
                <option value="30d">Closing Within 30 Days</option>
                <option value="90d">Closing Within 90 Days</option>
              </select>
            </div>

            <div className="md:col-span-3">
              <label
                htmlFor="filter-sort"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Sort Order
              </label>
              <select
                id="filter-sort"
                value={sort}
                onChange={(e) => {
                  setSort(
                    e.target.value === 'closing_soon' ? 'closing_soon' : 'newest'
                  );
                  setPage(1);
                }}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
              >
                <option value="newest">Newest Published</option>
                <option value="closing_soon">Closing Soonest</option>
              </select>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-slate-500 tabular-nums">
              {configured
                ? `Showing ${items.length} of ${total} active opportunities`
                : '0 opportunities loaded (database connection required)'}
            </p>
            <button
              type="submit"
              className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 transition-colors"
            >
              Apply Filters
            </button>
          </div>
        </form>

        {error && (
          <div
            role="alert"
            className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
          >
            {error}
          </div>
        )}

        {loading ? (
          <SkeletonList count={4} />
        ) : items.length > 0 ? (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {items.map((opp) => (
                <OpportunityCard key={opp.id} opportunity={opp} />
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <nav
                aria-label="Pagination"
                className="mt-8 flex items-center justify-between border-t border-slate-200 pt-5"
              >
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                >
                  Previous
                </button>
                <span className="text-xs font-medium text-slate-600 tabular-nums">
                  Page {page} of {totalPages}
                </span>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                >
                  Next
                </button>
              </nav>
            )}
          </>
        ) : (
          <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
            <h3 className="font-display text-lg font-bold text-navy-900">
              No matching active opportunities
            </h3>
            <p className="mt-2 text-sm text-slate-600 max-w-md mx-auto">
              {configured
                ? 'Try clearing one or more filters, or check back as editors publish new verified opportunities.'
                : 'Connect Supabase and publish opportunities to populate public discovery.'}
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-navy-900 hover:bg-slate-50"
            >
              Clear All Filters
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
