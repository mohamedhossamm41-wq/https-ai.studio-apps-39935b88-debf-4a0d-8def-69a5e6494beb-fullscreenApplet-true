interface MoodyLogoProps {
  className?: string;
}

export function MoodyLogo({ className = 'w-7 h-7' }: MoodyLogoProps) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="36" height="36" rx="10" fill="#171C28" />
      <rect
        x="0.5"
        y="0.5"
        width="35"
        height="35"
        rx="9.5"
        stroke="rgba(255,255,255,0.12)"
      />
      <path
        d="M9.5 24V12.5C9.5 11.67 10.52 11.27 11.09 11.88L17.34 18.6C17.71 19 18.33 19 18.7 18.6L24.91 11.88C25.48 11.27 26.5 11.67 26.5 12.5V24"
        stroke="url(#moody-logo-grad)"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="18" cy="24.2" r="1.8" fill="#818CF8" />
      <defs>
        <linearGradient
          id="moody-logo-grad"
          x1="9.5"
          y1="11.5"
          x2="26.5"
          y2="24"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#E0E7FF" />
          <stop offset="0.55" stopColor="#818CF8" />
          <stop offset="1" stopColor="#6366F1" />
        </linearGradient>
      </defs>
    </svg>
  );
}
