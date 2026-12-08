import React from 'react';
import type { TabId } from '../types';
import { PWAInstallButton } from './PWAInstallButton';

interface TopBarProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  onQuickDisguise: () => void;
}

const NAV_ITEMS: { id: TabId; label: string }[] = [
  { id: 'shield', label: 'DB Shield' },
  { id: 'simulator', label: 'Bow-Tie Call' },
  { id: 'studio', label: 'Case Studio' },
  { id: 'vault', label: 'Gadget & Vault' },
];

export const TopBar: React.FC<TopBarProps> = ({
  activeTab,
  onSelectTab,
  onQuickDisguise,
}) => {
  return (
    <header className="sticky top-0 z-30 border-b border-zinc-800/80 bg-[#090B0E]/90 backdrop-blur-md">
      <div className="mx-auto flex h-[52px] max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 md:h-16">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            onSelectTab('shield');
          }}
          className="font-display text-lg font-bold tracking-tight text-zinc-100 whitespace-nowrap shrink-0"
        >
          1..2..3..Swoosh!
        </a>

        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-6">
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`relative min-h-[44px] px-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300 ${
                  active ? 'text-sky-300' : 'text-zinc-400 hover:text-zinc-100'
                }`}
              >
                {item.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-0.5 bg-sky-300"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center shrink-0">
          <PWAInstallButton
            onFallbackAction={onQuickDisguise}
            fallbackLabel="Disguise Home"
          />
        </div>
      </div>
    </header>
  );
};
