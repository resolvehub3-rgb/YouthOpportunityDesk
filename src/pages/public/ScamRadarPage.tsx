import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardPaste,
  ExternalLink,
  Globe2,
  Loader2,
  Radar,
  Search,
  ShieldAlert,
  ShieldCheck,
  X,
  XCircle,
} from 'lucide-react';
import { scanUrl, type ScanResult, type ScanCheck } from '../../services/scamRadar/scanService';

const STATUS_META: Record<ScanCheck['status'], { label: string; color: string; icon: React.ReactNode }> = {
  passed: { label: 'Passed', color: 'text-emerald-700 bg-emerald-50 border-emerald-200', icon: <CheckCircle2 className="w-4 h-4" /> },
  warning: { label: 'Warning', color: 'text-amber-700 bg-amber-50 border-amber-200', icon: <AlertCircle className="w-4 h-4" /> },
  high_risk: { label: 'High Risk', color: 'text-red-700 bg-red-50 border-red-200', icon: <XCircle className="w-4 h-4" /> },
  not_found: { label: 'Not Found', color: 'text-slate-600 bg-slate-50 border-slate-200', icon: <Search className="w-4 h-4" /> },
  unable: { label: 'Unable to Verify', color: 'text-slate-600 bg-slate-50 border-slate-200', icon: <AlertCircle className="w-4 h-4" /> },
  not_checked: { label: 'Not Checked', color: 'text-slate-500 bg-slate-50 border-slate-200', icon: <AlertCircle className="w-4 h-4" /> },
};

const VERDICT_META: Record<ScanResult['verdict'], { color: string; bg: string; border: string; icon: React.ReactNode }> = {
  'LOW RISK': { color: 'text-emerald-800', bg: 'bg-emerald-50', border: 'border-emerald-200', icon: <ShieldCheck className="w-6 h-6 text-emerald-600" /> },
  'SUSPICIOUS': { color: 'text-amber-800', bg: 'bg-amber-50', border: 'border-amber-200', icon: <ShieldAlert className="w-6 h-6 text-amber-600" /> },
  'HIGH RISK': { color: 'text-red-800', bg: 'bg-red-50', border: 'border-red-200', icon: <ShieldAlert className="w-6 h-6 text-red-600" /> },
  'UNABLE TO VERIFY': { color: 'text-slate-800', bg: 'bg-slate-50', border: 'border-slate-200', icon: <AlertCircle className="w-6 h-6 text-slate-600" /> },
};

export function ScamRadarPage() {
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleScan(e?: React.FormEvent) {
    e?.preventDefault();
    const trimmed = url.trim();
    if (!trimmed) {
      setError('Please paste a link to check.');
      return;
    }
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const r = await scanUrl(trimmed);
      setResult(r);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete the scan.');
    } finally {
      setLoading(false);
    }
  }

  async function handlePaste() {
    try {
      const text = await navigator.clipboard.readText();
      if (text) setUrl(text.trim());
    } catch {
      setError('Clipboard access is not available. Please paste manually.');
    }
  }

  function handleClear() {
    setUrl('');
    setResult(null);
    setError(null);
  }

  return (
    <div className="bg-slate-50/60 min-h-[75vh] py-10">
      <div className="mx-auto max-w-4xl px-4 sm:px-6">
        <div className="mb-8">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-navy-900 text-emerald-400">
              <Radar className="w-6 h-6" aria-hidden="true" />
            </div>
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-navy-900">
                Scam Radar
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                Not sure whether an opportunity is genuine? Check the link before you apply.
              </p>
            </div>
          </div>
        </div>

        <form
          onSubmit={handleScan}
          className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm"
        >
          <label htmlFor="scam-url" className="block text-sm font-medium text-slate-700">
            Opportunity link
          </label>
          <div className="mt-2 flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <input
                id="scam-url"
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="Paste a scholarship, internship, job or funding opportunity link..."
                className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 pr-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none"
                disabled={loading}
              />
              {url && (
                <button
                  type="button"
                  onClick={handleClear}
                  aria-label="Clear"
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:text-slate-700"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={handlePaste}
              disabled={loading}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              <ClipboardPaste className="w-4 h-4" />
              <span>Paste</span>
            </button>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:bg-slate-300 transition-colors whitespace-nowrap"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Radar className="w-4 h-4" />}
              <span>{loading ? 'Scanning...' : 'Check This Link'}</span>
            </button>
          </div>
          {error && (
            <div role="alert" className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}
        </form>

        {loading && (
          <div className="mt-6 rounded-xl border border-slate-200 bg-white p-8 text-center">
            <Loader2 className="mx-auto w-8 h-8 animate-spin text-emerald-600" />
            <p className="mt-3 text-sm font-medium text-slate-700">Scanning link...</p>
            <p className="mt-1 text-xs text-slate-500">Validating URL, inspecting website, checking deadlines and payment signals.</p>
          </div>
        )}

        {result && <ScanReport result={result} />}
      </div>
    </div>
  );
}

function ScanReport({ result }: { result: ScanResult }) {
  const vm = VERDICT_META[result.verdict];
  return (
    <div className="mt-6 space-y-5">
      {/* Verdict */}
      <section className={`rounded-xl border ${vm.border} ${vm.bg} p-5 sm:p-6`}>
        <div className="flex items-start gap-3">
          {vm.icon}
          <div className="flex-1">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">Overall verdict</p>
            <h2 className={`font-display text-xl sm:text-2xl font-bold ${vm.color}`}>{result.verdict}</h2>
            {result.riskScore !== null && (
              <p className="mt-1 text-sm text-slate-700">
                Risk score: <span className="font-semibold tabular-nums">{result.riskScore}/100</span>
                <span className="text-xs text-slate-500"> (transparent, deterministic, based on detected evidence)</span>
              </p>
            )}
            {result.error && (
              <p className="mt-2 text-sm text-slate-700">{result.error}</p>
            )}
            {result.finalUrl && (
              <p className="mt-2 text-xs text-slate-600 break-all">
                Final destination: <span className="font-mono">{result.finalUrl}</span>
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Extracted info */}
      {result.extracted && (result.extracted.title || result.extracted.siteName) && (
        <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
          <h3 className="font-display text-base font-bold text-navy-900">Extracted page information</h3>
          <dl className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            {result.extracted.title && (
              <div>
                <dt className="text-xs font-medium text-slate-500">Website title</dt>
                <dd className="text-slate-800">{result.extracted.title}</dd>
              </div>
            )}
            {result.extracted.siteName && (
              <div>
                <dt className="text-xs font-medium text-slate-500">Organization / site name</dt>
                <dd className="text-slate-800">{result.extracted.siteName}</dd>
              </div>
            )}
            {result.extracted.deadlineRaw && (
              <div>
                <dt className="text-xs font-medium text-slate-500">Deadline (extracted)</dt>
                <dd className="text-slate-800">{result.extracted.deadlineRaw}</dd>
              </div>
            )}
            {result.extracted.applicationFormDestination && (
              <div>
                <dt className="text-xs font-medium text-slate-500">Application form destination</dt>
                <dd className="text-slate-800 break-all">{result.extracted.applicationFormDestination}</dd>
              </div>
            )}
            {result.extracted.emails.length > 0 && (
              <div>
                <dt className="text-xs font-medium text-slate-500">Contact emails</dt>
                <dd className="text-slate-800">{result.extracted.emails.join(', ')}</dd>
              </div>
            )}
            {result.extracted.phones.length > 0 && (
              <div>
                <dt className="text-xs font-medium text-slate-500">Contact phones</dt>
                <dd className="text-slate-800">{result.extracted.phones.join(', ')}</dd>
              </div>
            )}
          </dl>
          {result.extracted.isGoogleForm && (
            <p className="mt-3 text-xs text-slate-600">Application uses Google Forms (not automatically fraudulent; verify the owner).</p>
          )}
        </section>
      )}

      {/* Checks */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
        <h3 className="font-display text-base font-bold text-navy-900">Checks</h3>
        <ul className="mt-3 space-y-3">
          {result.checks.map((c) => {
            const m = STATUS_META[c.status];
            return (
              <li key={c.id} className="rounded-lg border border-slate-100 p-3">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm font-medium text-slate-800">{c.label}</span>
                  <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${m.color}`}>
                    {m.icon}
                    {m.label}
                  </span>
                </div>
                {c.evidence.length > 0 && (
                  <ul className="mt-2 space-y-0.5 text-xs text-slate-600 list-disc pl-4">
                    {c.evidence.map((ev, i) => (
                      <li key={i} className="break-words">{ev}</li>
                    ))}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      {/* Findings */}
      {result.findings.length > 0 && (
        <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
          <h3 className="font-display text-base font-bold text-navy-900">Warning signs (evidence-based)</h3>
          <ul className="mt-3 space-y-3">
            {result.findings.map((f) => (
              <li key={f.id} className={`rounded-lg border p-3 ${f.severity === 'high' ? 'border-red-200 bg-red-50/50' : f.severity === 'warning' ? 'border-amber-200 bg-amber-50/50' : 'border-slate-200 bg-slate-50/50'}`}>
                <div className="flex items-center gap-2">
                  <span className={`text-xs font-semibold uppercase ${f.severity === 'high' ? 'text-red-700' : f.severity === 'warning' ? 'text-amber-700' : 'text-slate-600'}`}>
                    {f.severity}
                  </span>
                  <span className="text-sm font-semibold text-slate-800">{f.title}</span>
                </div>
                {f.evidence.length > 0 && (
                  <p className="mt-1 text-xs text-slate-600">
                    Evidence: {f.evidence.join('; ')}
                  </p>
                )}
                <p className="mt-1 text-xs text-slate-700">{f.explanation}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* AI analysis */}
      {result.aiAnalysis && (
        <section className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-5 sm:p-6">
          <h3 className="font-display text-base font-bold text-navy-900 flex items-center gap-2">
            <Globe2 className="w-4 h-4" /> AI interpretation (based on collected evidence)
          </h3>
          {result.aiAnalysis.summary && (
            <p className="mt-2 text-sm text-slate-800">{result.aiAnalysis.summary}</p>
          )}
          {result.aiAnalysis.additionalWarnings.length > 0 && (
            <ul className="mt-3 space-y-2">
              {result.aiAnalysis.additionalWarnings.map((w, i) => (
                <li key={i} className="rounded-lg border border-amber-200 bg-amber-50/50 p-3">
                  <p className="text-sm font-semibold text-slate-800">{w.title}</p>
                  <p className="mt-0.5 text-xs text-slate-600">Evidence: {w.evidence}</p>
                  <p className="mt-0.5 text-xs text-slate-700">{w.explanation}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {/* Redirect chain */}
      {result.redirectChain.length > 1 && (
        <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
          <h3 className="font-display text-base font-bold text-navy-900">Redirect chain</h3>
          <ol className="mt-2 space-y-1 text-xs font-mono text-slate-700 list-decimal pl-4 break-all">
            {result.redirectChain.map((u, i) => (
              <li key={i}>{u}</li>
            ))}
          </ol>
        </section>
      )}

      {/* Recommendations */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
        <h3 className="font-display text-base font-bold text-navy-900">Recommendations</h3>
        <ul className="mt-2 space-y-1.5 text-sm text-slate-700 list-disc pl-5">
          {result.recommendations.map((r, i) => (
            <li key={i}>{r}</li>
          ))}
        </ul>
        {result.finalUrl && (
          <a
            href={result.finalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700 hover:text-emerald-800"
          >
            <span>Visit final destination</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        )}
      </section>

      <p className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
        Scam Radar helps identify suspicious signs but cannot guarantee that an opportunity is genuine or fraudulent. Always verify important information with the official organization.
      </p>
    </div>
  );
}
