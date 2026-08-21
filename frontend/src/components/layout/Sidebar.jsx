import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Smile,
  ClipboardList,
  Bot,
  BookOpen,
  CalendarCheck,
  User,
  Wind,
  X
} from 'lucide-react';
import { useWellness } from '../../context/WellnessContext';
import { useAuth } from '../../context/AuthContext';

export const Sidebar = () => {
  const { openCrisisModal } = useWellness();
  const { isSidebarOpen, setIsSidebarOpen , isSidebarCollapsed , toggleSidebarCollapse } = useAuth();

  const navItems = [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/mood-tracker', label: 'Mood & Wellness', icon: Smile },
    { to: '/assessments', label: 'Assessments', icon: ClipboardList },
    { to: '/ai-assistant', label: 'AI Support Companion', icon: Bot, badge: 'AI' },
    { to: '/resources', label: 'Resources Library', icon: BookOpen },
    { to: '/counselors', label: 'Book Counselor', icon: CalendarCheck },
    { to: '/profile', label: 'Profile & Privacy', icon: User },
    
  ];

  return (
    <>
      {isSidebarOpen && (
        <div
          className="fixed inset-0 bg-black/15 z-[999] transition-opacity"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      <aside
        className={`
          fixed top-16 left-0
          z-[1000]
          w-[260px] h-[calc(100vh-4rem)]
          bg-white/95 backdrop-blur-md
          border-r border-slate-200/80
          flex flex-col justify-between
          shadow-xl
          transition-transform duration-300 ease-in-out
          ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}
        `}
      >
        {/* Top Header & Collapse Button */}
        <div className="p-3.5 flex items-center justify-between border-b border-slate-100">
           <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider px-2">
           Student Wellness Hub
             </span>

  <div className="flex items-center gap-1 ml-auto">

            {/* Mobile Close Button */}
            <button
              type="button"
              onClick={() => setIsSidebarOpen(false)}
              className="flex items-center justify-center w-8 h-8 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-100"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Nav Navigation Links */}
        <div className="flex-1 px-3 py-3 space-y-1.5 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => {
                  if (window.innerWidth < 768) setIsSidebarOpen(false);
                }}
               className={({ isActive }) =>
               `flex items-center justify-between px-3.5 py-2.5 rounded-2xl text-sm font-medium transition-all group ${
                    isActive
                      ? 'bg-calm-50 text-calm-800 font-semibold shadow-xs border border-calm-200/70'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`
                }
            
              >
                <div className="flex items-center gap-3">
                  <Icon className="w-4 h-4 text-calm-600 group-hover:scale-110 transition-transform" />
                  <span>{item.label}</span>
                </div>

                {item.badge && (
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-teal-100 text-teal-700">
                    {item.badge}
                  </span>
                )}
              </NavLink>
            );
          })}
        </div>

        {/* Calming Micro Widget (Shown in Expanded View) */}
        { (
          <div className="p-3.5 m-3 rounded-2xl bg-gradient-to-br from-calm-50/90 to-teal-50/60 border border-calm-100">
            <div className="flex items-center gap-2 mb-1.5">
              <Wind className="w-4 h-4 text-calm-600 animate-pulse" />
              <span className="text-xs font-bold text-slate-800">Need a 60s pause?</span>
            </div>
            <p className="text-[11px] text-slate-500 mb-2.5 leading-relaxed">
              Reset your focus before your next lecture or study session.
            </p>
            <button
              onClick={() => openCrisisModal('breathe')}
              className="w-full text-xs font-semibold py-1.5 px-3 rounded-xl bg-white hover:bg-calm-100 text-calm-800 border border-calm-200 transition-colors shadow-2xs"
            >
              Quick Breath Reset
            </button>
          </div>
        ) }
      </aside>
    </>
  );
};
