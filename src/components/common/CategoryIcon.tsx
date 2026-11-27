export interface CategoryTheme {
  iconBg: string;
  hoverBorder: string;
}

export function getCategoryTheme(icon?: string | null): CategoryTheme {
  switch (icon) {
    case 'briefcase':
      return {
        iconBg: 'bg-blue-50 border-blue-100',
        hoverBorder: 'hover:border-blue-300',
      };
    case 'graduation-cap':
      return {
        iconBg: 'bg-indigo-50 border-indigo-100',
        hoverBorder: 'hover:border-indigo-300',
      };
    case 'book-open':
      return {
        iconBg: 'bg-sky-50 border-sky-100',
        hoverBorder: 'hover:border-sky-300',
      };
    case 'wrench':
      return {
        iconBg: 'bg-teal-50 border-teal-100',
        hoverBorder: 'hover:border-teal-300',
      };
    case 'coins':
      return {
        iconBg: 'bg-amber-50 border-amber-100',
        hoverBorder: 'hover:border-amber-300',
      };
    case 'rocket':
      return {
        iconBg: 'bg-emerald-50 border-emerald-100',
        hoverBorder: 'hover:border-emerald-300',
      };
    case 'users':
      return {
        iconBg: 'bg-cyan-50 border-cyan-100',
        hoverBorder: 'hover:border-cyan-300',
      };
    case 'heart-handshake':
      return {
        iconBg: 'bg-rose-50 border-rose-100',
        hoverBorder: 'hover:border-rose-300',
      };
    case 'calendar':
      return {
        iconBg: 'bg-violet-50 border-violet-100',
        hoverBorder: 'hover:border-violet-300',
      };
    case 'grid':
    default:
      return {
        iconBg: 'bg-emerald-50/70 border-emerald-100',
        hoverBorder: 'hover:border-emerald-300',
      };
  }
}

export function CategoryIcon({
  icon,
  className = 'w-7 h-7',
}: {
  icon?: string | null;
  className?: string;
}) {
  switch (icon) {
    case 'briefcase':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <path
            d="M12 8.5V7a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v1.5"
            stroke="#0B2545"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <rect x="4" y="9" width="24" height="17" rx="3" fill="#1E40AF" />
          <path d="M4 12a3 3 0 0 1 3-3h18a3 3 0 0 1 3 3v4.2c0 .6-.4 1.1-1 1.3-3.5 1-7.2 1.5-11 1.5s-7.5-.5-11-1.5c-.6-.2-1-.7-1-1.3V12Z" fill="#2563EB" />
          <rect x="13.5" y="15.5" width="5" height="3.2" rx="1" fill="#FBBF24" />
          <path d="M7 22.5h18" stroke="#60A5FA" strokeWidth="1.2" strokeLinecap="round" opacity="0.5" />
        </svg>
      );

    case 'graduation-cap':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <path d="M16 6L3 12.2L16 18.4L29 12.2L16 6Z" fill="#0B2545" />
          <path d="M16 7.5L6.5 12.2L16 16.8L25.5 12.2L16 7.5Z" fill="#1D4ED8" opacity="0.45" />
          <path
            d="M8.5 15.6V21.5C8.5 23.4 11.9 25.5 16 25.5C20.1 25.5 23.5 23.4 23.5 21.5V15.6L16 19.2L8.5 15.6Z"
            fill="#13315C"
          />
          <path d="M26.5 13.5V21" stroke="#F59E0B" strokeWidth="2" strokeLinecap="round" />
          <circle cx="26.5" cy="22.2" r="1.8" fill="#FBBF24" />
        </svg>
      );

    case 'book-open':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <rect x="3.5" y="7.5" width="25" height="18" rx="2.5" fill="#0284C7" />
          <path d="M5.5 7.5H15.5V23.5H5.5C4.7 23.5 4 22.8 4 22V9C4 8.2 4.7 7.5 5.5 7.5Z" fill="#F8FAFC" />
          <path d="M16.5 7.5H26.5C27.3 7.5 28 8.2 28 9V22C28 22.8 27.3 23.5 26.5 23.5H16.5V7.5Z" fill="#EFF6FF" />
          <rect x="15.2" y="7.5" width="1.6" height="17" fill="#0369A1" />
          <path d="M7.5 11.5H13M7.5 14.8H13M7.5 18.1H11.5" stroke="#64748B" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M19 11.5H24.5M19 14.8H24.5M19 18.1H23" stroke="#0284C7" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );

    case 'wrench':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <circle cx="16" cy="16" r="10.5" fill="#CCFBF1" />
          <path
            d="M16 6.5L17.9 8.4L20.5 8L21.3 10.6L23.8 11.4L23.4 14L25.3 15.9L23.4 17.8L23.8 20.4L21.3 21.2L20.5 23.8L17.9 23.4L16 25.3L14.1 23.4L11.5 23.8L10.7 21.2L8.2 20.4L8.6 17.8L6.7 15.9L8.6 14L8.2 11.4L10.7 10.6L11.5 8L14.1 8.4L16 6.5Z"
            fill="#0F766E"
          />
          <circle cx="16" cy="16" r="4.8" fill="#F0FDFA" />
          <circle cx="16" cy="16" r="2.3" fill="#14B8A6" />
        </svg>
      );

    case 'coins':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <ellipse cx="14" cy="22.5" rx="8.5" ry="3.2" fill="#B45309" />
          <path d="M5.5 19V22.5C5.5 24.3 9.3 25.7 14 25.7C18.7 25.7 22.5 24.3 22.5 22.5V19H5.5Z" fill="#D97706" />
          <ellipse cx="14" cy="19" rx="8.5" ry="3.2" fill="#FBBF24" />
          <path d="M5.5 15V18.5C5.5 20.3 9.3 21.7 14 21.7C18.7 21.7 22.5 20.3 22.5 18.5V15H5.5Z" fill="#F59E0B" />
          <ellipse cx="14" cy="15" rx="8.5" ry="3.2" fill="#FDE68A" />
          <circle cx="21.5" cy="13.5" r="5.5" fill="#F59E0B" stroke="#FEF3C7" strokeWidth="1.2" />
          <path d="M21.5 10.7V16.3M19.8 12.2C19.8 11.5 20.5 11.1 21.5 11.1C22.4 11.1 23 11.5 23 12.1C23 13.3 20 13.1 20 14.5C20 15.1 20.6 15.6 21.5 15.6C22.5 15.6 23.1 15.2 23.2 14.5" stroke="#78350F" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
      );

    case 'rocket':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <path d="M9.5 18.5L5.5 22L8.5 23.5L11.5 20.5L9.5 18.5Z" fill="#059669" />
          <path d="M13.5 22.5L10 26.5L11.5 23.5L13.5 22.5Z" fill="#047857" />
          <path d="M8.2 24.8C7 26 6.8 27.4 6.8 27.4C6.8 27.4 8.2 27.2 9.4 26C10 25.4 10 24.4 9.4 23.8C8.8 23.2 8.8 24.2 8.2 24.8Z" fill="#F59E0B" />
          <path
            d="M25.5 6.5C20.2 6.8 15.4 9.4 11.8 13.8L18.2 20.2C22.6 16.6 25.2 11.8 25.5 6.5Z"
            fill="#0B2545"
          />
          <path d="M25.5 6.5C22.4 6.7 19.6 7.7 17.1 9.4L22.6 14.9C24.3 12.4 25.3 9.6 25.5 6.5Z" fill="#10B981" />
          <circle cx="18.2" cy="13.8" r="2.3" fill="#ECFDF5" />
        </svg>
      );

    case 'users':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <circle cx="21" cy="11.5" r="3.5" fill="#0E7490" />
          <path d="M16.5 23.5C16.5 19.8 18.6 17.5 21.5 17.5C24.4 17.5 26.5 19.8 26.5 23.5H16.5Z" fill="#06B6D4" />
          <circle cx="12.5" cy="11" r="4.2" fill="#0B2545" />
          <path d="M5.5 24.5C5.5 19.8 8.4 16.8 12.5 16.8C16.6 16.8 19.5 19.8 19.5 24.5H5.5Z" fill="#059669" />
          <path d="M10.5 17L12.5 19.5L14.5 17" stroke="#ECFDF5" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'heart-handshake':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <path
            d="M16 26.2C16 26.2 6 20 6 12.5C6 9.3 8.4 7 11.4 7C13.3 7 15 8 16 9.5C17 8 18.7 7 20.6 7C23.6 7 26 9.3 26 12.5C26 20 16 26.2 16 26.2Z"
            fill="#E11D48"
          />
          <path
            d="M11.4 7C8.4 7 6 9.3 6 12.5C6 19.5 14.9 25.5 16 26.2V9.5C15 8 13.3 7 11.4 7Z"
            fill="#F43F5E"
          />
          <path
            d="M11.5 15.2L14.5 17.8L20.5 12.8"
            stroke="#FFFFFF"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'calendar':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <rect x="5" y="7" width="22" height="19.5" rx="3" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
          <path d="M5 10C5 8.3 6.3 7 8 7H24C25.7 7 27 8.3 27 10V13H5V10Z" fill="#6D28D9" />
          <path d="M10.5 5V9M21.5 5V9" stroke="#0B2545" strokeWidth="2.2" strokeLinecap="round" />
          <rect x="9" y="16" width="3.5" height="3.2" rx="0.8" fill="#DDD6FE" />
          <rect x="14.2" y="16" width="3.5" height="3.2" rx="0.8" fill="#10B981" />
          <rect x="19.5" y="16" width="3.5" height="3.2" rx="0.8" fill="#DDD6FE" />
          <rect x="9" y="20.8" width="3.5" height="3.2" rx="0.8" fill="#DDD6FE" />
          <rect x="14.2" y="20.8" width="3.5" height="3.2" rx="0.8" fill="#DDD6FE" />
        </svg>
      );

    case 'grid':
    default:
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <rect x="5.5" y="5.5" width="9" height="9" rx="2.2" fill="#0B2545" />
          <rect x="17.5" y="5.5" width="9" height="9" rx="2.2" fill="#059669" />
          <rect x="5.5" y="17.5" width="9" height="9" rx="2.2" fill="#0D9488" />
          <rect x="17.5" y="17.5" width="9" height="9" rx="2.2" fill="#1D4ED8" />
        </svg>
      );
  }
}
