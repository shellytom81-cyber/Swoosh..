import React from 'react';
import { Archive, FileText, PhoneCall, Shield } from 'lucide-react';
import type { TabId } from '../types';

interface BottomNavProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
}

const TABS: { id: TabId; label: string; Icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'shield', label: 'DB Shield', Icon: Shield },
  { id: 'simulator', label: 'Bow-Tie Call', Icon: PhoneCall },
  { id: 'studio', label: 'Case PDF', Icon: FileText },
  { id: 'vault', label: 'Gadget Vault', Icon: Archive },
];

export const BottomNav: React.FC<BottomNavProps> = ({ activeTab, onSelectTab }) => {
  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed bottom-0 left-0 right-0 z-40 border-t border-zinc-800/90 bg-[#0D1016]/95 backdrop-blur-md md:hidden pb-safe"
    >
      <div className="grid h-16 grid-cols-4 items-center">
        {TABS.map(({ id, label, Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectTab(id)}
              aria-current={active ? 'page' : undefined}
              className={`flex min-h-[44px] flex-col items-center justify-center gap-1 px-1 transition-colors focus-visible:outline-2 focus-visible:outline-sky-300 ${
                active ? 'text-sky-300' : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
              <span className="text-[11px] font-medium leading-none tracking-tight whitespace-nowrap">
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
