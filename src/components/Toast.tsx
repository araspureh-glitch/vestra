import React from 'react';
import { useVestra } from '../context/VestraContext';

export const Toast: React.FC = () => {
  const { toast } = useVestra();
  if (!toast) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed bottom-24 left-1/2 z-50 -translate-x-1/2 animate-fade-up sm:absolute sm:bottom-24"
    >
      <div className="flex items-center gap-2 rounded-full border border-charcoal/10 bg-charcoal px-4 py-2.5 text-xs font-medium tracking-wide text-alabaster shadow-nav whitespace-nowrap">
        <span className="h-1.5 w-1.5 rounded-full bg-taupe" />
        {toast.text}
      </div>
    </div>
  );
};
