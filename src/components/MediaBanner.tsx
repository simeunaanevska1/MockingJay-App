import { useState } from 'react';
import { PathIcon } from './PathIcon';
import type { PathId } from '../types/nexora';

interface MediaBannerProps {
  src: string;
  alt: string;
  pathId?: PathId;
  accentHex?: string;
  className?: string;
  imgClassName?: string;
}

export function MediaBanner({
  src,
  alt,
  pathId,
  accentHex = '#D8B4FE',
  className = '',
  imgClassName = '',
}: MediaBannerProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={`relative flex items-center justify-center overflow-hidden ${className}`}
        style={{
          background: `radial-gradient(circle at 70% 30%, ${accentHex}44, transparent 65%), #29213B`,
        }}
        role="img"
        aria-label={alt}
      >
        {pathId ? (
          <PathIcon pathId={pathId} className="w-10 h-10 opacity-85" style={{ color: accentHex }} />
        ) : (
          <span className="text-sm font-medium text-[#FFF0F7] px-4 text-center">{alt}</span>
        )}
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden bg-[#29213B] ${className}`}>
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`w-full h-full object-cover ${imgClassName}`}
      />
    </div>
  );
}
