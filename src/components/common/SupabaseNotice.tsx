import { Database, ExternalLink } from 'lucide-react';
import { Link } from 'react-router-dom';

export function SupabaseNotice({ compact = false }: { compact?: boolean }) {
  return (
    <div
      className={`rounded-xl border border-amber-200 bg-amber-50/70 ${
        compact ? 'p-4' : 'p-6'
      }`}
      role="status"
    >
      <div className="flex items-start gap-3">
        <Database className="w-5 h-5 text-amber-700 mt-0.5 shrink-0" aria-hidden="true" />
        <div className="space-y-2 text-sm text-slate-800">
          <p className="font-semibold text-navy-900">
            Supabase database connection is not configured yet
          </p>
          <p className="text-slate-700 leading-relaxed">
            Youth Opportunity Desk connects directly to a live Supabase PostgreSQL database and does not display fabricated listings. Configure{' '}
            <code className="font-mono text-xs bg-white px-1.5 py-0.5 rounded border border-amber-200">
              VITE_SUPABASE_URL
            </code>{' '}
            and{' '}
            <code className="font-mono text-xs bg-white px-1.5 py-0.5 rounded border border-amber-200">
              VITE_SUPABASE_ANON_KEY
            </code>{' '}
            and apply the SQL migrations in <code className="font-mono text-xs">supabase/migrations/</code> to view and publish live opportunities.
          </p>
          {!compact && (
            <div className="pt-1 flex flex-wrap items-center gap-4 text-xs font-medium">
              <Link
                to="/how-it-works"
                className="text-emerald-700 hover:text-emerald-800 underline underline-offset-2 inline-flex items-center gap-1"
              >
                <span>How verification works</span>
              </Link>
              <a
                href="https://supabase.com/docs"
                target="_blank"
                rel="noopener noreferrer"
                className="text-navy-800 hover:text-navy-900 inline-flex items-center gap-1"
              >
                <span>Supabase Documentation</span>
                <ExternalLink className="w-3 h-3" aria-hidden="true" />
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
