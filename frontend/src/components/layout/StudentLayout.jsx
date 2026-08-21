import React from 'react';
import { Outlet } from 'react-router-dom';
import { Navbar } from './Navbar';
import { Sidebar } from './Sidebar';
import { BottomNav } from './BottomNav';
import { CrisisModal } from '../crisis/CrisisModal';

export const StudentLayout = () => {
  return (
    <div className="min-h-screen bg-slate-50 antialiased">
      <Navbar />

      <div className="relative w-full">
        <Sidebar />

        <main className="w-full p-4 sm:p-6 lg:p-8 pb-24 md:pb-8">
          <Outlet />
        </main>
      </div>

      <BottomNav />
      <CrisisModal />
    </div>
  );
};
