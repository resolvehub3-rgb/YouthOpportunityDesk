import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Archive, Edit, Eye, EyeOff, Globe, Plus } from 'lucide-react';
import type { Opportunity, OpportunityStatus } from '../../types/domain';
import { AdminLayout } from '../../layouts/AdminLayout';
import { useAuth } from '../../contexts/AuthContext';
import {
  fetchAllOpportunitiesAdmin,
  subscribeToOpportunities,
  updateOpportunityStatus,
} from '../../services/opportunities/opportunityService';
import { formatDisplayDate, getEffectiveStatus } from '../../utils/opportunityRules';
import { VerificationBadge } from '../../components/common/VerificationBadge';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';

export function AdminOpportunitiesPage() {
  const { user } = useAuth();
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<{
    opp: Opportunity;
    nextStatus: OpportunityStatus;
    title: string;
    description: string;
    confirmLabel: string;
    tone: 'primary' | 'danger';
  } | null>(null);
  const [busy, setBusy] = useState(false);

  const loadList = useCallback(async () => {
    try {
      setError(null);
      const rows = await fetchAllOpportunitiesAdmin();
      setOpportunities(rows);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load opportunities.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadList();
    return subscribeToOpportunities(() => {
      void loadList();
    });
  }, [loadList]);

  async function confirmStatusChange() {
    if (!pendingAction || !user) return;
    setBusy(true);
    try {
      await updateOpportunityStatus(
        pendingAction.opp,
        pendingAction.nextStatus,
        user.id
      );
      setPendingAction(null);
      await loadList();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Status update failed.');
    } finally {
      setBusy(false);
    }
  }

  const filtered = opportunities.filter((opp) => {
    const effective = getEffectiveStatus(opp);
    if (statusFilter !== 'all' && effective !== statusFilter) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return (
        opp.title.toLowerCase().includes(q) ||
        opp.organization_name.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <AdminLayout
      title="Opportunities Management"
      breadcrumb="Editor Desk / Opportunities"
      action={
        <Link
          to="/admin/opportunities/new"
          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 whitespace-nowrap"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>New Opportunity</span>
        </Link>
      }
    >
      <div className="space-y-5">
        {error && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
          >
            {error}
          </div>
        )}

        {/* Filter Bar */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'all', label: 'All' },
              { id: 'published', label: 'Published' },
              { id: 'draft', label: 'Drafts' },
              { id: 'unpublished', label: 'Unpublished' },
              { id: 'expired', label: 'Expired' },
              { id: 'archived', label: 'Archived' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  statusFilter === tab.id
                    ? 'bg-navy-900 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="w-full sm:w-64">
            <label htmlFor="admin-opp-search" className="sr-only">
              Search opportunities
            </label>
            <input
              id="admin-opp-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter by title or organization..."
              className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-900 focus:border-emerald-600 focus:outline-none"
            />
          </div>
        </div>

        {/* Table */}
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          {loading ? (
            <div className="p-8 text-sm text-slate-500">Loading opportunities...</div>
          ) : filtered.length === 0 ? (
            <div className="p-10 text-center">
              <p className="font-display text-base font-bold text-navy-900">
                No opportunities found
              </p>
              <p className="mt-1 text-sm text-slate-600">
                Create a new opportunity listing to begin verifying and publishing.
              </p>
              <Link
                to="/admin/opportunities/new"
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Create First Opportunity</span>
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Opportunity</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold">Verification</th>
                    <th className="px-4 py-3 font-semibold">Deadline</th>
                    <th className="px-4 py-3 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map((opp) => {
                    const effective = getEffectiveStatus(opp);
                    return (
                      <tr key={opp.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3.5">
                          <p className="font-semibold text-navy-900 text-sm">
                            {opp.title}
                            {opp.is_demo ? ' [DEMO]' : ''}
                          </p>
                          <p className="text-slate-500 mt-0.5">
                            {opp.organization_name} · {opp.category?.name ?? 'Uncategorized'}
                          </p>
                        </td>
                        <td className="px-4 py-3.5 capitalize font-semibold whitespace-nowrap">
                          <span
                            className={
                              effective === 'published'
                                ? 'text-emerald-700'
                                : effective === 'expired'
                                ? 'text-red-700'
                                : effective === 'archived'
                                ? 'text-slate-500'
                                : 'text-amber-700'
                            }
                          >
                            {effective}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <VerificationBadge status={opp.verification_status} />
                        </td>
                        <td className="px-4 py-3.5 text-slate-600 tabular-nums whitespace-nowrap">
                          {formatDisplayDate(opp.application_deadline)}
                        </td>
                        <td className="px-4 py-3.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <Link
                              to={`/admin/opportunities/${opp.id}/edit`}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                            >
                              <Edit className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Edit</span>
                            </Link>

                            {effective === 'published' ? (
                              <>
                                <Link
                                  to={`/opportunities/${opp.slug}`}
                                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-50"
                                >
                                  <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span>View</span>
                                </Link>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setPendingAction({
                                      opp,
                                      nextStatus: 'unpublished',
                                      title: 'Unpublish Opportunity',
                                      description: `Remove "${opp.title}" from active public listings? You can republish it later.`,
                                      confirmLabel: 'Unpublish',
                                      tone: 'primary',
                                    })
                                  }
                                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-amber-700 hover:bg-amber-50"
                                >
                                  <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span>Unpublish</span>
                                </button>
                              </>
                            ) : (
                              effective !== 'archived' && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setPendingAction({
                                      opp,
                                      nextStatus: 'published',
                                      title: 'Publish Opportunity',
                                      description: `Publish "${opp.title}" to public discovery? Only publish if the deadline is still in the future.`,
                                      confirmLabel: 'Publish',
                                      tone: 'primary',
                                    })
                                  }
                                  className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-medium text-emerald-800 hover:bg-emerald-100"
                                >
                                  <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span>Publish</span>
                                </button>
                              )
                            )}

                            {effective !== 'archived' && (
                              <button
                                type="button"
                                onClick={() =>
                                  setPendingAction({
                                    opp,
                                    nextStatus: 'archived',
                                    title: 'Archive Opportunity',
                                    description: `Archive "${opp.title}"? Archived opportunities are hidden from public view while remaining preserved in historical records.`,
                                    confirmLabel: 'Archive',
                                    tone: 'danger',
                                  })
                                }
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
                              >
                                <Archive className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Archive</span>
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(pendingAction)}
        title={pendingAction?.title ?? ''}
        description={pendingAction?.description ?? ''}
        confirmLabel={pendingAction?.confirmLabel ?? 'Confirm'}
        tone={pendingAction?.tone ?? 'primary'}
        busy={busy}
        onConfirm={() => void confirmStatusChange()}
        onCancel={() => setPendingAction(null)}
      />
    </AdminLayout>
  );
}
