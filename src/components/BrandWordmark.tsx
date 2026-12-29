import React from 'react';

interface BrandWordmarkProps {
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
}

export const BrandWordmark: React.FC<BrandWordmarkProps> = ({
  size = 'md',
  showTagline = false,
}) => {
  const sizeClass =
    size === 'lg'
      ? 'text-3xl tracking-[0.28em]'
      : size === 'sm'
      ? 'text-base tracking-[0.26em]'
      : 'text-xl tracking-[0.28em]';

  return (
    <div className="inline-flex flex-col select-none">
      <span className={`font-serif font-medium uppercase text-charcoal leading-none ${sizeClass}`}>
        VESTRA
      </span>
      {showTagline && (
        <span className="mt-1 text-[10px] uppercase tracking-[0.22em] text-stone">
          Your wardrobe. Your identity.
        </span>
      )}
    </div>
  );
};
