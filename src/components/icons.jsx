// Icons in the site's thin cream line style.
const CREAM = '#FEF1DE';

export const BackIcon = () => (
  <svg width="16" height="28" viewBox="0 0 131 260" fill="none" stroke={CREAM} strokeWidth="12" strokeLinecap="round" aria-hidden="true">
    <path d="M130 258.5L1.5 130L130 1.5" />
  </svg>
);

export const EditIcon = () => (
  <svg width="22" height="22" viewBox="0 0 260 260" fill="none" stroke={CREAM} strokeWidth="14" strokeLinejoin="round" aria-hidden="true">
    <path d="M190 20L240 70L90 220L20 240L40 170L190 20Z" />
    <path d="M160 50L210 100" />
  </svg>
);

export const HeartIcon = ({ on, size = 22 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={on ? '#D9946F' : 'none'} stroke={CREAM} strokeWidth="1.6" aria-hidden="true">
    <path d="M12 21s-8-5.3-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.7-8 11-8 11z" />
  </svg>
);

export const SearchIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={CREAM} strokeWidth="2" aria-hidden="true">
    <circle cx="11" cy="11" r="7" />
    <path d="M20 20l-4-4" />
  </svg>
);

export const PlusIcon = () => (
  <svg width="30" height="30" viewBox="0 0 30 30" stroke={CREAM} strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
    <path d="M15 2V28M2 15H28" />
  </svg>
);

export const PlayIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="#242424" aria-hidden="true"><path d="M7 4v16l13-8z" /></svg>
);

export const PauseIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="#242424" aria-hidden="true"><path d="M6 4h4v16H6zM14 4h4v16h-4z" /></svg>
);

export const PrevIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill={CREAM} aria-hidden="true"><path d="M18 4v16L7 12zM4 4h3v16H4z" /></svg>
);

export const NextIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill={CREAM} aria-hidden="true"><path d="M6 4v16l11-8zM17 4h3v16h-3z" /></svg>
);

// The small song card from the list, drawn in the same shapes as before.
export const SongThumb = ({ size = 58 }) => (
  <svg width={size} height={size} viewBox="0 0 58 58" aria-hidden="true" className="song-thumb">
    <rect x="2" y="2" width="52" height="52" rx="6" fill="#FFF2DF" />
    <path d="M10 7H50V26C38 34 20 32 14 24C10 18 10 12 10 7Z" fill="#B46E4C" />
    <path d="M36 20C36 12 43 10 50 11V33C44 34 36 31 36 20Z" fill="#8C5B3B" />
    <circle cx="27" cy="51" r="7" fill="#242424" />
    <path d="M25 48v6l5-3z" fill="#FEF1DE" />
  </svg>
);

// Telegram's paper plane, in the same line style.
export const TelegramIcon = ({ size = 22, color = CREAM }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
    <path d="M21.5 3.5L2.8 10.6c-.9.3-.9 1.3 0 1.6l4.7 1.6 1.8 5.6c.2.7 1.1.9 1.6.4l2.7-2.6 4.8 3.5c.6.4 1.4.1 1.6-.6L22.6 4.6c.2-.8-.5-1.4-1.1-1.1z" />
    <path d="M7.5 13.8L18 6.8l-8.3 8.7" />
  </svg>
);
