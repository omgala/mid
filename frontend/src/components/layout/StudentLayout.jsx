import React from 'react';
import { Outlet } from 'react-router-dom';
import { Navbar } from './Navbar';
import { Sidebar } from './Sidebar';
import { BottomNav } from './BottomNav';
import { CrisisModal } from '../crisis/CrisisModal';
import { useAuth } from '../../context/AuthContext';

export const StudentLayout = () => {
  const { isSidebarCollapsed } = useAuth();

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col antialiased">
      <Navbar />
      <div className="flex-1 flex max-w-7xl w-full mx-auto relative">
        <Sidebar />
        <main className="flex-1 p-4 sm:p-6 lg:p-8 pb-24 md:pb-8 max-w-5xl mx-auto w-full transition-all duration-300">
          <Outlet />
        </main>
      </div>
      <BottomNav />
      <CrisisModal />
    </div>
  );
};
