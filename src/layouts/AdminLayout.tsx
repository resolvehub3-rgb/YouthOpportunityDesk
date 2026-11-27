import React, { useState } from 'react';
import { Link, NavLink, Navigate, useLocation, useNavigate } from 'react-router-dom';
import {
  Archive,
  Briefcase,
  CheckSquare,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Menu,
  PlusCircle,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { BrandMark } from '../components/common/BrandMark';

export function AdminLayout({
  title,
  breadcrumb,
  action,
  children,
}: {
  title: string;
  breadcrumb?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  const { loading, isAuthorizedEditor, profile, signOut } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-sm font-medium text-slate-600">
          Verifying editor session...
        </div>
      </div>
    );
  }

  if (!isAuthorizedEditor) {
    return <Navigate to="/admin/login" state={{ from: location.pathname }} replace />;
  }

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
      isActive
        ? 'bg-emerald-50 text-emerald-800'
        : 'text-slate-700 hover:bg-slate-100 hover:text-navy-900'
    }`;

  async function handleSignOut() {
    await signOut();
    navigate('/admin/login');
  }

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between p-4">
      <div>
        <Link
          to="/admin/dashboard"
          className="flex items-center gap-2.5 px-2 py-2 text-navy-900"
        >
          <BrandMark className="w-7 h-7 shrink-0" />
          <span className="font-display text-sm font-bold tracking-tight">
            Editor Desk
          </span>
        </Link>

        <nav aria-label="Editor navigation" className="mt-6 space-y-1">
          <NavLink
            to="/admin/dashboard"
            className={navLinkClass}
            onClick={() => setSidebarOpen(false)}
          >
            <LayoutDashboard className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Overview</span>
          </NavLink>
          <NavLink
            to="/admin/opportunities"
            end
            className={navLinkClass}
            onClick={() => setSidebarOpen(false)}
          >
            <Briefcase className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Opportunities</span>
          </NavLink>
          <NavLink
            to="/admin/opportunities/new"
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-emerald-700 text-white'
                  : 'bg-emerald-600 text-white hover:bg-emerald-700'
              }`
            }
          >
            <PlusCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>New Opportunity</span>
          </NavLink>
          <NavLink
            to="/admin/verification"
            className={navLinkClass}
            onClick={() => setSidebarOpen(false)}
          >
            <CheckSquare className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Verification Queue</span>
          </NavLink>
          <NavLink
            to="/admin/archived"
            className={navLinkClass}
            onClick={() => setSidebarOpen(false)}
          >
            <Archive className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Expired &amp; Archived</span>
          </NavLink>
        </nav>
      </div>

      <div className="border-t border-slate-200 pt-4 space-y-3">
        <div className="px-2">
          <p className="text-xs font-semibold text-navy-900 truncate">
            {profile?.full_name}
          </p>
          <p className="text-xs text-slate-500 truncate">{profile?.email}</p>
          <p className="mt-1 text-xs font-medium text-emerald-700 capitalize">
            Role: {profile?.role}
          </p>
        </div>
        <Link
          to="/"
          className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100"
        >
          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          <span>View Public Site</span>
        </Link>
        <button
          type="button"
          onClick={handleSignOut}
          className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-red-700 hover:bg-red-50 transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block lg:sticky lg:top-0 lg:h-screen lg:overflow-y-auto w-64 shrink-0 border-r border-slate-200 bg-white">
        {sidebarContent}
      </aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-64 bg-white h-full border-r border-slate-200">
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close sidebar"
              className="absolute right-3 top-4 rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
            >
              <X className="w-5 h-5" />
            </button>
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open editor menu"
              className="lg:hidden rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-50"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              {breadcrumb && (
                <p className="text-xs text-slate-500 truncate">{breadcrumb}</p>
              )}
              <h1 className="text-base sm:text-lg font-bold text-navy-900 truncate">
                {title}
              </h1>
            </div>
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-6xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
