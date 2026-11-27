import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Bookmark, Lock, Menu, Radar, X } from 'lucide-react';
import { BrandMark } from '../common/BrandMark';
import { useAuth } from '../../contexts/AuthContext';
import { useBookmarks } from '../../contexts/BookmarkContext';

export function PublicNavbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { isAuthorizedEditor } = useAuth();
  const { bookmarks } = useBookmarks();

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `text-sm font-medium whitespace-nowrap shrink-0 transition-colors py-1 border-b-2 ${
      isActive
        ? 'text-emerald-700 border-emerald-600'
        : 'text-slate-700 border-transparent hover:text-navy-900 hover:border-slate-300'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 h-16">
        {/* Zone 1: Brand Title */}
        <Link
          to="/"
          className="inline-flex items-center gap-2.5 text-base sm:text-lg font-bold tracking-tight text-navy-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-emerald-600 rounded-md"
        >
          <BrandMark className="w-7 h-7 shrink-0" />
          <span className="font-display">Youth Opportunity Desk</span>
        </Link>

        {/* Zone 2: Concise single-line navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-6"
        >
          <NavLink to="/opportunities" className={linkClass}>
            Opportunities
          </NavLink>
          <NavLink to="/scam-radar" className={linkClass}>
            <span className="inline-flex items-center gap-1.5">
              <Radar className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Scam Radar</span>
            </span>
          </NavLink>
          <NavLink to="/categories/internships" className={linkClass}>
            Categories
          </NavLink>
          <NavLink to="/about" className={linkClass}>
            About
          </NavLink>
          <NavLink to="/how-it-works" className={linkClass}>
            How It Works
          </NavLink>
          <NavLink to="/saved" className={linkClass}>
            <span className="inline-flex items-center gap-1.5">
              <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Saved</span>
              <span className="tabular-nums text-xs text-slate-500">
                ({bookmarks.length})
              </span>
            </span>
          </NavLink>
        </nav>

        {/* Zone 3: Single Primary Action + Mobile Trigger */}
        <div className="flex items-center gap-3 shrink-0">
          <Link
            to={isAuthorizedEditor ? '/admin/dashboard' : '/admin/login'}
            className="hidden sm:inline-flex items-center gap-2 rounded-lg bg-navy-900 px-4 py-2 text-xs font-medium text-white hover:bg-navy-800 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
          >
            <Lock className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{isAuthorizedEditor ? 'Editor Dashboard' : 'Admin Login'}</span>
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex md:hidden items-center justify-center rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-50"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="border-t border-slate-200 bg-white px-4 py-4 md:hidden"
        >
          <div className="flex flex-col gap-1">
            <Link
              to="/"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50"
            >
              Home
            </Link>
            <Link
              to="/opportunities"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50"
            >
              Opportunities
            </Link>
            <Link
              to="/scam-radar"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50 flex items-center gap-2"
            >
              <Radar className="w-4 h-4" aria-hidden="true" />
              <span>Scam Radar</span>
            </Link>
            <Link
              to="/categories/internships"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50"
            >
              Categories
            </Link>
            <Link
              to="/about"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50"
            >
              About
            </Link>
            <Link
              to="/how-it-works"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50"
            >
              How It Works
            </Link>
            <Link
              to="/saved"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50 flex items-center justify-between"
            >
              <span>Saved Opportunities</span>
              <span className="tabular-nums text-xs text-slate-500">
                {bookmarks.length}
              </span>
            </Link>
            <div className="pt-2 mt-2 border-t border-slate-100">
              <Link
                to={isAuthorizedEditor ? '/admin/dashboard' : '/admin/login'}
                onClick={() => setMobileOpen(false)}
                className="flex items-center justify-center gap-2 rounded-lg bg-navy-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-navy-800"
              >
                <Lock className="w-4 h-4" aria-hidden="true" />
                <span>{isAuthorizedEditor ? 'Editor Dashboard' : 'Admin Login'}</span>
              </Link>
            </div>
          </div>
        </nav>
      )}
    </header>
  );
}
