import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, RefreshCw } from 'lucide-react';
import type { AuditLog, Opportunity } from '../../types/domain';
import { AdminLayout } from '../../layouts/AdminLayout';
import {
  fetchAllOpportunitiesAdmin,
  fetchAuditLogs,
  runAutoExpireSweep,
  subscribeToOpportunities,
} from '../../services/opportunities/opportunityService';
import {
  computeDashboardMetrics,
  formatDisplayDate,
} from '../../utils/opportunityRules';

export function AdminDashboardPage() {
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sweepMsg, setSweepMsg] = useState<string | null>(null);
  const [sweeping, setSweeping] = useState(false);

  const loadDashboard = useCallback(async () => {
    try {
      setError(null);
      const [opps, logs] = await Promise.all([
        fetchAllOpportunitiesAdmin(),
        fetchAuditLogs(10),
      ]);
      setOpportunities(opps);
      setAuditLogs(logs);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
    return subscribeToOpportunities(() => {
      void loadDashboard();
    });
  }, [loadDashboard]);

  async function handleRunExpireSweep() {
    setSweeping(true);
    setSweepMsg(null);
    try {
      const count = await runAutoExpireSweep();
      setSweepMsg(
        count > 0
          ? `Expiration sweep complete: ${count} overdue listing(s) transitioned to Expired.`
          : 'Expiration sweep complete: no overdue published listings found.'
      );
      await loadDashboard();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to run expiration sweep.'
      );
    } finally {
      setSweeping(false);
    }
  }

  const metrics = computeDashboardMetrics(opportunities);

  const metricCards = [
    { label: 'Total Records', value: metrics.total, tone: 'text-navy-900' },
    { label: 'Active Published', value: metrics.publishedActive, tone: 'text-emerald-700' },
    { label: 'Drafts', value: metrics.draft, tone: 'text-slate-700' },
    { label: 'Verified Sources', value: metrics.verified, tone: 'text-emerald-700' },
    { label: 'Needs Review', value: metrics.needsReview, tone: 'text-amber-700' },
    { label: 'Expired', value: metrics.expired, tone: 'text-red-700' },
    { label: 'Archived', value: metrics.archived, tone: 'text-slate-600' },
  ];

  return (
    <AdminLayout
      title="Management Overview"
      breadcrumb="Editor Desk / Dashboard"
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
      <div className="space-y-6">
        {error && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
          >
            {error}
          </div>
        )}

        {sweepMsg && (
          <div
            role="status"
            className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900"
          >
            {sweepMsg}
          </div>
        )}

        {/* Real Database Metrics */}
        <section aria-label="Database opportunity statistics">
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
            {metricCards.map((card) => (
              <div
                key={card.label}
                className="rounded-xl border border-slate-200 bg-white p-4"
              >
                <p className="text-xs font-medium text-slate-500">{card.label}</p>
                <p
                  className={`mt-2 font-display text-2xl font-bold tabular-nums ${card.tone}`}
                >
                  {loading ? '—' : card.value}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Actions Bar */}
        <section className="rounded-xl border border-slate-200 bg-white p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-bold text-navy-900">
              Automatic Expiration &amp; Queue Maintenance
            </h2>
            <p className="mt-0.5 text-xs text-slate-600">
              Overdue published opportunities are automatically excluded from public queries and can be synced to Expired status in the database.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleRunExpireSweep}
              disabled={sweeping}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-navy-900 hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${sweeping ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>{sweeping ? 'Running Sweep...' : 'Run Expiration Sweep'}</span>
            </button>
            <Link
              to="/admin/verification"
              className="rounded-lg bg-navy-900 px-4 py-2 text-xs font-semibold text-white hover:bg-navy-800"
            >
              Open Verification Queue
            </Link>
          </div>
        </section>

        {/* Recent Audit Trail */}
        <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="border-b border-slate-200 px-5 py-4 flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-navy-900">
              Recent Editor Audit Log
            </h2>
            <span className="text-xs text-slate-500 tabular-nums">
              {auditLogs.length} recent entries
            </span>
          </div>

          {loading ? (
            <div className="p-6 text-sm text-slate-500">Loading audit log...</div>
          ) : auditLogs.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No administrative actions recorded yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Action</th>
                    <th className="px-4 py-3 font-semibold">Description</th>
                    <th className="px-4 py-3 font-semibold">Actor</th>
                    <th className="px-4 py-3 font-semibold text-right">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {auditLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-mono font-medium text-navy-900 whitespace-nowrap">
                        {log.action}
                      </td>
                      <td className="px-4 py-3 text-slate-700">{log.description}</td>
                      <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                        {log.actor?.full_name || 'System'}
                      </td>
                      <td className="px-4 py-3 text-slate-500 text-right tabular-nums whitespace-nowrap">
                        {formatDisplayDate(log.created_at)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </AdminLayout>
  );
}
