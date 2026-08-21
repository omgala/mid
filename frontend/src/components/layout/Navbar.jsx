import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  HeartHandshake, 
  LifeBuoy, 
  Sparkles, 
  User, 
  LogOut, 
  ShieldCheck, 
  Flame, 
  ChevronDown,
  Menu,
  Building,
  Shield
} from 'lucide-react';
import { Button } from '../ui/Button';
import { Avatar } from '../ui/Avatar';
import { useAuth } from '../../context/AuthContext';
import { useWellness } from '../../context/WellnessContext';

export const Navbar = () => {
  const { user, logout, isAdmin, isStudent, isSidebarOpen, setIsSidebarOpen } = useAuth();
  const { streak, isTodayLogged, openCrisisModal } = useWellness();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const navigate = useNavigate();

  const handleSignOut = () => {
    logout();
    navigate('/login');
    setDropdownOpen(false);
  };

  return (
    <header className="sticky top-0 z-[1100] bg-white/95 backdrop-blur-md border-b border-slate-200/80 transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Left: Brand & Sidebar Sliding Toggle */}
          <div className="flex items-center gap-3">
            {/* Sliding Sidebar Toggle (Visible in Student View) */}
            {isStudent && (
              <button
                type="button"
                onClick={() => setIsSidebarOpen(prev => !prev)}
                className="p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors focus:outline-none"
                title="Toggle Sidebar"
                aria-label="Toggle navigation"
              >
                <Menu className="w-5 h-5" />
              </button>
            )}

            <Link to={isAdmin ? '/admin' : '/dashboard'} className="flex items-center gap-2.5 group">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-calm-600 to-teal-500 flex items-center justify-center text-white shadow-soft group-hover:scale-105 transition-transform">
                <HeartHandshake className="w-5 h-5" />
              </div>
              <div className="flex flex-col">
                <span className="font-bold text-lg text-slate-800 tracking-tight leading-tight group-hover:text-calm-700 transition-colors">
                  MindGrid
                </span>
                <span className="text-[10px] text-slate-500 font-medium tracking-wide uppercase">
                  {isAdmin ? 'Institutional Admin' : 'Student Wellness Sanctuary'}
                </span>
              </div>
            </Link>

            {/* Portal Role Pill */}
            <span className={`hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-0.5 rounded-full ml-2 border ${
              isAdmin
                ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                : 'bg-teal-50 text-teal-800 border-teal-200'
            }`}>
              {isAdmin ? <Building className="w-3 h-3 text-indigo-600" /> : <Shield className="w-3 h-3 text-teal-600" />}
              {isAdmin ? 'Campus Admin Space' : 'Confidential Student Space'}
            </span>
          </div>

          {/* Right: Actions, Streaks & Profile */}
          <div className="flex items-center gap-2.5 sm:gap-3">
            {/* Daily Streak Status (Student View) */}
            {!isAdmin && (
              <div className="hidden md:flex items-center gap-2 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200/60">
                <div className="flex items-center gap-1 text-xs font-bold text-amber-700">
                  <Flame className="w-4 h-4 fill-amber-500 text-amber-500 animate-pulse" />
                  <span>{streak}d streak</span>
                </div>
                <div className="h-3 w-px bg-slate-200" />
                <span className={`text-[11px] font-medium flex items-center gap-1 ${
                  isTodayLogged ? 'text-emerald-700 font-semibold' : 'text-slate-500'
                }`}>
                  {isTodayLogged ? '✓ Checked in' : 'Daily check-in ready'}
                </span>
              </div>
            )}

            {/* Emergency Crisis Button (One-tap on every screen) */}
            <Button
              onClick={() => openCrisisModal('hotlines')}
              variant="crisis"
              size="sm"
              icon={LifeBuoy}
              className="bg-rose-500 hover:bg-rose-600 text-white font-semibold shadow-sm hover:shadow-crisis-glow transition-all"
            >
              Get Help Now
            </Button>

            {/* User Avatar & Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setDropdownOpen(!dropdownOpen)}
                className="flex items-center gap-2 p-1 rounded-xl hover:bg-slate-100 border border-transparent hover:border-slate-200 transition-all focus:outline-none"
              >
                <Avatar
                  seed={user?.avatarSeed || user?.email || 'mindgrid-anonymous'}
                  style={user?.avatarStyle || 'bottts'}
                  bgColor={user?.avatarBgColor || (isAdmin ? '#4f46e5' : '#0d9488')}
                  size="sm"
                  showAnonymousBadge={!isAdmin}
                />
                <span className="hidden lg:block text-xs font-semibold text-slate-700 text-left">
                  <span className="block truncate max-w-[110px]">{user?.name || user?.email}</span>
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 hidden lg:block" />
              </button>

              {dropdownOpen && (
                <>
                  <div
                    className="fixed inset-0 z-20"
                    onClick={() => setDropdownOpen(false)}
                  />
                  <div className="absolute right-0 mt-2 w-64 rounded-2xl bg-white shadow-xl border border-slate-100 py-2 z-30 animate-in fade-in-50 zoom-in-95">
                    <div className="px-4 py-2.5 border-b border-slate-100">
                      <p className="text-xs font-bold text-slate-800 truncate">{user?.name || 'MindGrid User'}</p>
                      <p className="text-[11px] text-slate-500 truncate">{user?.email}</p>
                      <div className="mt-1.5 flex items-center gap-1.5">
                        <span className={`inline-block text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-md ${
                          isAdmin ? 'bg-indigo-100 text-indigo-800' : 'bg-teal-100 text-teal-800'
                        }`}>
                          {isAdmin ? 'Campus Admin' : `Student ID: ${user?.anonymousId || 'MG-Anon'}`}
                        </span>
                      </div>
                    </div>

                    <div className="p-1 space-y-0.5">
                      {!isAdmin && (
                        <Link
                          to="/profile"
                          onClick={() => setDropdownOpen(false)}
                          className="flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 rounded-xl transition-colors"
                        >
                          <User className="w-4 h-4 text-slate-400" />
                          <span>Profile & Reddit Avatar Settings</span>
                        </Link>
                      )}

                      <button
                        type="button"
                        onClick={handleSignOut}
                        className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 rounded-xl transition-colors text-left"
                      >
                        <LogOut className="w-4 h-4" />
                        <span>Sign Out</span>
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};
