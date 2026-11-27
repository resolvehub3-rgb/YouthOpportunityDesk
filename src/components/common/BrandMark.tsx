export function BrandMark({ className = 'w-7 h-7' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="36" height="36" rx="8" fill="#0B2545" />
      <path
        d="M18 8L7 13.5L18 19L29 13.5L18 8Z"
        fill="#10B981"
      />
      <path
        d="M11.5 17V23.2C11.5 24.7 14.4 26.5 18 26.5C21.6 26.5 24.5 24.7 24.5 23.2V17L18 20.3L11.5 17Z"
        fill="#FFFFFF"
      />
      <path
        d="M27.5 15V22.5"
        stroke="#34D399"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}
