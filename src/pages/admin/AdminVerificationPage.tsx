import React, { useCallback, useEffect, useState } from 'react';
import { ExternalLink, ShieldCheck } from 'lucide-react';
import type {
  Opportunity,
  OpportunityVerificationLog,
  VerificationStatus,
} from '../../types/domain';
import { AdminLayout } from '../../layouts/AdminLayout';
import { useAuth } from '../../contexts/AuthContext';
import {
  fetchAllOpportunitiesAdmin,
  fetchVerificationLogs,
  subscribeToOpportunities,
  verifyOpportunity,
} from '../../services/opportunities/opportunityService';
import {
  formatDisplayDate,
  isValidHttpUrl,
} from '../../utils/opportunityRules';
import { VerificationBadge } from '../../components/common/VerificationBadge';

export function AdminVerificationPage() {
  const { user } = useAuth();
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [logs, setLogs] = useState<OpportunityVerificationLog[]>([]);
  const [selectedOpp, setSelectedOpp] = useState<Opportunity | null>(null);
  const [status, setStatus] = useState<VerificationStatus>('verified');
  const [sourceUrl, setSourceUrl] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      setError(null);
      const [opps, history] = await Promise.all([
        fetchAllOpportunitiesAdmin(),
        fetchVerificationLogs(),
      ]);
      setOpportunities(opps);
      setLogs(history);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load verification queue.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
    return subscribeToOpportunities(() => {
      void loadData();
    });
  }, [loadData]);

  function openVerificationEditor(opp: Opportunity) {
    setSelectedOpp(opp);
    setStatus(opp.is_demo ? 'needs_review' : opp.verification_status);
    setSourceUrl(opp.source_url);
    setNotes(opp.verification_notes ?? '');
    setFeedback(null);
    setError(null);
  }

  async function handleSaveVerification(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedOpp || !user) return;
    if (!isValidHttpUrl(sourceUrl)) {
      setError('Enter a valid official source URL starting with https:// or http://.');
      return;
    }
    if (status === 'verified' && !notes.trim()) {
      setError('Verification notes are required when marking an opportunity as Verified.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await verifyOpportunity(selectedOpp, status, sourceUrl, notes, user.id);
      setFeedback(`Updated verification status for "${selectedOpp.title}".`);
      setSelectedOpp(null);
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to save verification.'
      );
    } finally {
      setSaving(false);
    }
  }

  const queue = opportunities.filter(
    (o) =>
      o.verification_status === 'needs_review' ||
      o.verification_status === 'unverified'
  );

  return (
    <AdminLayout
      title="Verification Management"
      breadcrumb="Editor Desk / Verification"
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

        {feedback && (
          <div
            role="status"
            className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900"
          >
            {feedback}
          </div>
        )}

        {/* Active Verification Editor */}
        {selectedOpp && (
          <form
            onSubmit={handleSaveVerification}
            className="rounded-xl border border-emerald-200 bg-white p-6 space-y-4"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="font-display text-base font-bold text-navy-900">
                  Verify Source: {selectedOpp.title}
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  {selectedOpp.organization_name}
                  {selectedOpp.is_demo ? ' — DEMO RECORD (cannot be marked Verified)' : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOpp(null)}
                className="text-xs font-medium text-slate-600 hover:text-navy-900"
              >
                Close
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="verif-status"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  New Verification Status
                </label>
                <select
                  id="verif-status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as VerificationStatus)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
                >
                  <option value="unverified">Unverified</option>
                  <option value="needs_review">Needs Review</option>
                  {!selectedOpp.is_demo && <option value="verified">Verified</option>}
                </select>
              </div>

              <div>
                <label
                  htmlFor="verif-source-url"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Official Source URL Checked *
                </label>
                <input
                  id="verif-source-url"
                  type="url"
                  required
                  value={sourceUrl}
                  onChange={(e) => setSourceUrl(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
                />
              </div>

              <div className="md:col-span-2">
                <label
                  htmlFor="verif-notes"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Verification Notes {status === 'verified' ? '*' : ''}
                </label>
                <textarea
                  id="verif-notes"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Describe how the official announcement and deadline were confirmed..."
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setSelectedOpp(null)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                {saving ? 'Recording...' : 'Save Verification Record'}
              </button>
            </div>
          </form>
        )}

        {/* Queue awaiting verification */}
        <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="border-b border-slate-200 px-5 py-4 flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-navy-900 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-700" aria-hidden="true" />
              <span>Awaiting Verification ({queue.length})</span>
            </h2>
          </div>

          {loading ? (
            <div className="p-6 text-sm text-slate-500">Loading queue...</div>
          ) : queue.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No opportunities are currently awaiting verification.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Opportunity</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold">Source URL</th>
                    <th className="px-4 py-3 font-semibold">Last Checked</th>
                    <th className="px-4 py-3 font-semibold text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {queue.map((opp) => (
                    <tr key={opp.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-navy-900">{opp.title}</p>
                        <p className="text-slate-500">{opp.organization_name}</p>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <VerificationBadge status={opp.verification_status} />
                      </td>
                      <td className="px-4 py-3.5 max-w-xs truncate">
                        {isValidHttpUrl(opp.source_url) ? (
                          <a
                            href={opp.source_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-emerald-700 hover:underline"
                          >
                            <span className="truncate max-w-[200px]">
                              {opp.source_url}
                            </span>
                            <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                          </a>
                        ) : (
                          <span className="text-slate-400">Invalid URL</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-slate-600 tabular-nums whitespace-nowrap">
                        {formatDisplayDate(opp.last_checked_at)}
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openVerificationEditor(opp)}
                          className="rounded-lg bg-navy-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                        >
                          Review &amp; Verify
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Verification History Logs */}
        <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="border-b border-slate-200 px-5 py-4">
            <h2 className="font-display text-base font-bold text-navy-900">
              Verification History Log
            </h2>
          </div>
          {logs.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No verification log entries recorded yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Transition</th>
                    <th className="px-4 py-3 font-semibold">Notes</th>
                    <th className="px-4 py-3 font-semibold">Editor</th>
                    <th className="px-4 py-3 font-semibold text-right">Checked</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {logs.map((log) => (
                    <tr key={log.id}>
                      <td className="px-4 py-3 font-medium text-navy-900 whitespace-nowrap">
                        {log.previous_status} &rarr; {log.new_status}
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {log.notes || '—'}
                      </td>
                      <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                        {log.editor?.full_name || 'Editor'}
                      </td>
                      <td className="px-4 py-3 text-slate-500 text-right tabular-nums whitespace-nowrap">
                        {formatDisplayDate(log.checked_at)}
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
