import React from 'react';
import { Home, Layers, LucideIcon, Shirt, User } from 'lucide-react';
import { NavTab } from '../types/vestra';
import { useVestra } from '../context/VestraContext';

const NAV_ITEMS: { id: NavTab; label: string; icon: LucideIcon }[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'closet', label: 'My Closet', icon: Shirt },
  { id: 'studio', label: 'Studio', icon: Layers },
  { id: 'profile', label: 'Profile', icon: User },
];

export const BottomNav: React.FC = () => {
  const { activeTab, setActiveTab } = useVestra();

  return (
    <nav
      aria-label="Primary Navigation"
      className="fixed bottom-4 left-1/2 z-40 w-[calc(100%-2rem)] max-w-[380px] -translate-x-1/2 sm:absolute sm:bottom-4"
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
    >
      <div className="flex items-center justify-between rounded-full border border-border/90 bg-white/90 px-2 py-1.5 shadow-nav backdrop-blur-xl">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                setActiveTab(id);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex flex-1 flex-col items-center justify-center gap-0.5 rounded-full py-2 px-2 transition-all duration-300 ${
                isActive
                  ? 'bg-charcoal text-white'
                  : 'text-stone hover:text-charcoal'
              }`}
            >
              <Icon className="h-[18px] w-[18px]" strokeWidth={isActive ? 1.85 : 1.5} />
              <span
                className={`text-[10px] font-medium tracking-[0.04em] leading-none mt-0.5 ${
                  isActive ? 'text-white' : 'text-stone'
                }`}
              >
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
