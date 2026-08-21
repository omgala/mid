import React from 'react';

// Generates SVG-based Reddit-style anonymous avatars with custom colors & accessories
export const Avatar = ({
  seed = 'mindgrid-user',
  style = 'bottts', // bottts, adventurer, lorelei, snoo
  bgColor = '#0d9488',
  size = 'md', // xs, sm, md, lg, xl, 2xl
  className = '',
  showAnonymousBadge = false
}) => {
  const sizeClasses = {
    xs: 'w-6 h-6 text-[10px]',
    sm: 'w-8 h-8 text-xs',
    md: 'w-10 h-10 text-sm',
    lg: 'w-14 h-14 text-base',
    xl: 'w-20 h-20 text-lg',
    '2xl': 'w-28 h-28 text-xl'
  };

  const bgClean = bgColor.replace('#', '');
  // DiceBear 7.x bottts & adventurer are classic Reddit/Snoo-styled anonymous avatar collections
  const avatarUrl = `https://api.dicebear.com/7.x/${style === 'snoo' ? 'bottts' : (style || 'bottts')}/svg?seed=${encodeURIComponent(seed)}&backgroundColor=${bgClean}&radius=20`;

  return (
    <div className={`relative inline-flex items-center justify-center flex-shrink-0 ${className}`}>
      <img
        src={avatarUrl}
        alt="Anonymous Avatar"
        className={`${sizeClasses[size] || sizeClasses.md} rounded-2xl object-cover shadow-soft transition-transform hover:scale-105 border-2 border-white/80`}
        onError={(e) => {
          // Fallback to inline SVG initials or robot avatar if offline
          e.target.onerror = null;
          e.target.src = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="${bgColor}"><rect width="100" height="100" rx="20" fill="%23${bgClean}"/><circle cx="50" cy="40" r="22" fill="white" fill-opacity="0.9"/><circle cx="42" cy="38" r="4" fill="%231e293b"/><circle cx="58" cy="38" r="4" fill="%231e293b"/><path d="M40 52 Q50 62 60 52" stroke="%231e293b" stroke-width="4" fill="none" stroke-linecap="round"/><rect x="25" y="70" width="50" height="30" rx="10" fill="white" fill-opacity="0.9"/></svg>`;
        }}
      />
      {showAnonymousBadge && (
        <span
          title="Anonymous Reddit-Style Persona"
          className="absolute -bottom-1 -right-1 bg-slate-900 text-[9px] font-extrabold text-teal-300 px-1.5 py-0.2 rounded-full border border-teal-500/40 shadow-xs"
        >
          ANON
        </span>
      )}
    </div>
  );
};
