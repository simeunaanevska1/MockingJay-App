import { useId } from 'react';

interface MockingjayLogoProps {
  className?: string;
}

/**
 * Borderless warm Flame Orange soaring Mockingjay silhouette matching the
 * user's reference logo (fanned left wing, raised rear wing, right-facing
 * beak, curved chest, and forked sweeping tail).
 */
export function MockingjayLogo({ className = 'w-8 h-8' }: MockingjayLogoProps) {
  const gradId = useId();

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id={gradId}
          x1="8"
          y1="10"
          x2="52"
          y2="56"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#ECC27A" />
          <stop offset="55%" stopColor="#E0A44D" />
          <stop offset="100%" stopColor="#BA7C2C" />
        </linearGradient>
      </defs>

      {/* Rear raised wing */}
      <path
        d="M39.5 24.5C37 18.2 33 12 28.5 7.5C29.8 11.4 30.8 15 31.3 18.4C29 15.6 26.8 13.4 24.2 11.4C26.5 16.5 29.2 21.5 32.5 26.5L39.5 24.5Z"
        fill={`url(#${gradId})`}
        opacity="0.92"
      />

      {/* Main bird: fanned left wing, rounded head & right-facing beak, chest, forked tail */}
      <path
        d="M55.5 24C52.6 22.8 49.4 22 46.2 21.6C43.2 21.2 40.3 22 38.2 24.2C36.6 25.8 35.1 26.9 33.4 27.6C25.5 21 17.5 14.5 9.2 9.5C12.8 13.8 16.4 17.8 20.1 21.3C15.5 19.2 10.9 17.2 6.8 15.6C10.9 19 15.2 22.1 19.7 24.8C15 23.6 10.5 22.4 6.5 21.6C11.1 24.8 16.1 27.6 21.3 29.6C17.1 29 12.9 28.3 9.2 27.8C13.6 30.8 18.6 33.2 23.8 34.4C20.2 34.3 16.8 34.2 13.8 34.1C18.2 36.6 23.4 38.4 29 38.9C27.2 42.2 24.1 45.8 20.2 49.5C18.2 51.4 16.3 53.3 15 55.2C18.5 53 22.1 50.4 25.4 47.6C24.2 50.8 22.8 53.8 21.4 56.6C25.1 53.2 28.9 49.3 32.3 44.8C36.4 42.4 40.2 39.2 42.7 35.2C44.5 32.4 45.8 29.8 47.6 27.9C49.7 25.8 52.8 24.8 55.5 24Z"
        fill={`url(#${gradId})`}
      />
    </svg>
  );
}
