import { Link } from 'react-router-dom';
import { BrandMark } from '../common/BrandMark';

export function PublicFooter() {
  return (
    <footer className="bg-navy-900 text-slate-200 border-t border-navy-800">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-10">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div className="flex items-center gap-3">
            <BrandMark className="w-7 h-7 shrink-0" />
            <div>
              <p className="font-display text-sm font-bold text-white">
                Youth Opportunity Desk
              </p>
              <p className="text-xs text-slate-300">
                Nonpartisan public-interest opportunity discovery &amp; verification
              </p>
            </div>
          </div>

          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-slate-300"
          >
            <Link to="/opportunities" className="hover:text-white transition-colors">
              Opportunities
            </Link>
            <Link to="/saved" className="hover:text-white transition-colors">
              Saved Deadlines
            </Link>
            <Link to="/about" className="hover:text-white transition-colors">
              About
            </Link>
            <Link to="/how-it-works" className="hover:text-white transition-colors">
              How It Works
            </Link>
            <Link to="/privacy" className="hover:text-white transition-colors">
              Privacy
            </Link>
          </nav>
        </div>

        <div className="mt-8 border-t border-navy-800 pt-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs text-slate-400">
          <p>
            Applications are always submitted directly on official provider websites. Youth Opportunity Desk never collects CVs, IDs, or application fees.
          </p>
          <p className="tabular-nums shrink-0">
            &copy; {new Date().getFullYear()} Youth Opportunity Desk
          </p>
        </div>
      </div>
    </footer>
  );
}
