import { Link } from 'react-router-dom';
import { CheckCircle2, Lock, ShieldCheck } from 'lucide-react';

export function AboutPage() {
  return (
    <div className="bg-white py-12">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 space-y-8">
        <div>
          <h1 className="font-display text-3xl font-bold text-navy-900">
            About Youth Opportunity Desk
          </h1>
          <p className="mt-3 text-base text-slate-600 leading-relaxed">
            Youth Opportunity Desk is a nonpartisan public-interest information platform dedicated to helping young people find credible internships, scholarships, training programmes, grants, and early-career development opportunities.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="rounded-xl border border-slate-200 p-6">
            <h2 className="font-display text-lg font-bold text-navy-900">
              Why This Service Exists
            </h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Genuine opportunities are often scattered across social media posts, PDF flyers, and institutional portals. Young people frequently struggle to know whether an opportunity is legitimate, still open, or suited to their qualifications.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 p-6">
            <h2 className="font-display text-lg font-bold text-navy-900">
              Strictly Nonpartisan &amp; Public-Interest
            </h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              We do not run political campaigns, paid opportunity promotions, advertising funnels, or fee-based recruitment. Every listing points directly to the official provider.
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-6">
          <h2 className="font-display text-lg font-bold text-navy-900">
            Ready to Explore?
          </h2>
          <p className="mt-1.5 text-sm text-slate-600">
            Browse currently active opportunities or read how we verify sources.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link
              to="/opportunities"
              className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              Browse Opportunities
            </Link>
            <Link
              to="/how-it-works"
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-navy-900 hover:bg-slate-50"
            >
              How It Works
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export function HowItWorksPage() {
  return (
    <div className="bg-white py-12">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 space-y-8">
        <div>
          <h1 className="font-display text-3xl font-bold text-navy-900">
            How Youth Opportunity Desk Works
          </h1>
          <p className="mt-3 text-base text-slate-600 leading-relaxed">
            From editorial verification to AI-assisted eligibility guidance and automatic deadline expiry, here is how listings stay reliable.
          </p>
        </div>

        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 p-6 flex items-start gap-4">
            <ShieldCheck className="w-6 h-6 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <h2 className="font-display text-lg font-bold text-navy-900">
                1. Editorial Verification &amp; Source Transparency
              </h2>
              <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                Authorized editors research opportunities, record the official source URL, and log verification notes and check dates. Listings are never automatically marked verified; unverified or pending listings are clearly labelled.
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 p-6 flex items-start gap-4">
            <CheckCircle2 className="w-6 h-6 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <h2 className="font-display text-lg font-bold text-navy-900">
                2. Plain-English AI Eligibility Guidance
              </h2>
              <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                On any opportunity page, you can ask the AI Opportunity Assistant to explain requirements in simple English or compare your voluntary background against the listed criteria. The assistant never invents missing requirements or guarantees acceptance.
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 p-6 flex items-start gap-4">
            <Lock className="w-6 h-6 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <h2 className="font-display text-lg font-bold text-navy-900">
                3. Automatic Deadline Expiry &amp; Direct Official Applications
              </h2>
              <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                Once an opportunity&apos;s deadline passes, database policies exclude it from active public feeds while preserving historical records for editors. Bookmarks you save remain on your device and clearly display if an opportunity has expired.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function PrivacyPage() {
  return (
    <div className="bg-white py-12">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 space-y-6">
        <h1 className="font-display text-3xl font-bold text-navy-900">
          Privacy &amp; Data Protection
        </h1>
        <p className="text-base text-slate-600 leading-relaxed">
          Youth Opportunity Desk is built with privacy by design for young people.
        </p>

        <div className="rounded-xl border border-slate-200 p-6 space-y-4 text-sm text-slate-700 leading-relaxed">
          <div>
            <h2 className="font-display text-base font-bold text-navy-900">
              No Public Account Required
            </h2>
            <p className="mt-1">
              You can browse, search, filter, ask the AI Assistant, and save opportunities without creating an account or signing in.
            </p>
          </div>
          <div>
            <h2 className="font-display text-base font-bold text-navy-900">
              No Document or Sensitive Data Collection
            </h2>
            <p className="mt-1">
              We never ask for or store identity documents, certificates, CVs, phone numbers, or political preferences. Applications are submitted solely on official provider websites.
            </p>
          </div>
          <div>
            <h2 className="font-display text-base font-bold text-navy-900">
              Local Browser Bookmarks
            </h2>
            <p className="mt-1">
              Saved opportunities are stored locally in your browser&apos;s localStorage containing only opportunity identifiers, titles, organizations, and deadlines. You can remove any saved entry at any time on the Saved page.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
