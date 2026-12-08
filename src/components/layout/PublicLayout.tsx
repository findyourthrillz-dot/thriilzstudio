import React from 'react';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import { MobileBottomNav } from './MobileBottomNav';
import { SavedShortlistDrawer } from './SavedShortlistDrawer';
import { QuickBriefModal } from './QuickBriefModal';

export function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col bg-[#0A0A0A] text-[#FFFFFF]">
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
      <MobileBottomNav />
      <SavedShortlistDrawer />
      <QuickBriefModal />
    </div>
  );
}
