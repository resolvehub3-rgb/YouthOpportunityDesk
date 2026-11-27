import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Archive, Edit, RefreshCw, RotateCcw } from 'lucide-react';
import type { Opportunity } from '../../types/domain';
import { AdminLayout } from '../../layouts/AdminLayout';
import { useAuth } from '../../contexts/AuthContext';
import {
  fetchAllOpportunitiesAdmin,
  runAutoExpireSweep,
  subscribeToOpportunities,
  updateOpportunityStatus,
} from '../../services/opportunities/opportunityService';
import {
  formatDisplayDate,
  getEffectiveStatus,
} from '../../utils/opportunityRules';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';

export function AdminArchivedPage() {
  const { user } = useAuth();
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [loading, setLoading] = useState(true);
  const [sweeping, setSweeping] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [confirmOpp, setConfirmOpp] = useState<{
    opp: Opportunity;
    action: 'archive' | 'restore_draft';
  } | null>(null);
  const [busy, setBusy] = useState(false);

  const loadRecords = useCallback(async () => {
    try {
      setError(null);
      const all = await fetchAllOpportunitiesAdmin();
      setOpportunities(all);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load expired/archived records.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRecords();
    return subscribeToOpportunities(() => {
      void loadRecords();
    });
  }, [loadRecords]);

  async function handleSweep() {
    setSweeping(true);
    setFeedback(null);
    try {
      const count = await runAutoExpireSweep();
      setFeedback(`Synced ${count} overdue listing(s) to Expired status.`);
      await loadRecords();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sweep failed.');
    } finally {
      setSweeping(false);
    }
  }

  async function handleConfirmAction() {
    if (!confirmOpp || !user) return;
    setBusy(true);
    try {
      await updateOpportunityStatus(
        confirmOpp.opp,
        confirmOpp.action === 'archive' ? 'archived' : 'draft',
        user.id
      );
      setConfirmOpp(null);
      await loadRecords();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Action failed.');
    } finally {
      setBusy(false);
    }
  }

  const historical = opportunities.filter((opp) => {
    const eff = getEffectiveStatus(opp);
    return eff === 'expired' || eff === 'archived';
  });

  return (
    <AdminLayout
      title="Expired & Archived Records"
      breadcrumb="Editor Desk / Archived"
      action={
        <button
          type="button"
          onClick={handleSweep}
          disabled={sweeping}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-navy-900 hover:bg-slate-50"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 ${sweeping ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          <span>{sweeping ? 'Syncing...' : 'Sync Expired Status'}</span>
        </button>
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
        {feedback && (
          <div
            role="status"
            className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900"
          >
            {feedback}
          </div>
        )}

        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          {loading ? (
            <div className="p-8 text-sm text-slate-500">Loading records...</div>
          ) : historical.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              No expired or archived opportunities in historical records yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Opportunity</th>
                    <th className="px-4 py-3 font-semibold">Effective State</th>
                    <th className="px-4 py-3 font-semibold">Deadline</th>
                    <th className="px-4 py-3 font-semibold">Archived Date</th>
                    <th className="px-4 py-3 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {historical.map((opp) => {
                    const eff = getEffectiveStatus(opp);
                    return (
                      <tr key={opp.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3.5">
                          <p className="font-semibold text-navy-900 text-sm">
                            {opp.title}
                          </p>
                          <p className="text-slate-500">{opp.organization_name}</p>
                        </td>
                        <td className="px-4 py-3.5 capitalize font-semibold whitespace-nowrap">
                          <span
                            className={
                              eff === 'expired' ? 'text-red-700' : 'text-slate-600'
                            }
                          >
                            {eff}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-slate-600 tabular-nums whitespace-nowrap">
                          {formatDisplayDate(opp.application_deadline)}
                        </td>
                        <td className="px-4 py-3.5 text-slate-500 tabular-nums whitespace-nowrap">
                          {opp.archived_at ? formatDisplayDate(opp.archived_at) : '—'}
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
                            {eff === 'expired' && (
                              <button
                                type="button"
                                onClick={() =>
                                  setConfirmOpp({ opp, action: 'archive' })
                                }
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                              >
                                <Archive className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Archive</span>
                              </button>
                            )}
                            {eff === 'archived' && (
                              <button
                                type="button"
                                onClick={() =>
                                  setConfirmOpp({ opp, action: 'restore_draft' })
                                }
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-50"
                              >
                                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Restore to Draft</span>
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
        open={Boolean(confirmOpp)}
        title={
          confirmOpp?.action === 'archive'
            ? 'Archive Expired Opportunity'
            : 'Restore to Draft'
        }
        description={
          confirmOpp?.action === 'archive'
            ? `Archive "${confirmOpp.opp.title}"? The record will remain preserved in historical archives.`
            : `Restore "${confirmOpp?.opp.title}" to Draft so it can be updated with a new deadline and republished?`
        }
        confirmLabel={confirmOpp?.action === 'archive' ? 'Archive' : 'Restore'}
        busy={busy}
        onConfirm={() => void handleConfirmAction()}
        onCancel={() => setConfirmOpp(null)}
      />
    </AdminLayout>
  );
}
