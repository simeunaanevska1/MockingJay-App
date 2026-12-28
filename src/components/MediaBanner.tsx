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
  accentHex = '#10B981',
  className = '',
  imgClassName = '',
}: MediaBannerProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={`relative flex items-center justify-center overflow-hidden ${className}`}
        style={{
          background: `radial-gradient(circle at 70% 30%, ${accentHex}33, transparent 65%), #17181B`,
        }}
        role="img"
        aria-label={alt}
      >
        {pathId ? (
          <PathIcon pathId={pathId} className="w-10 h-10 opacity-85" style={{ color: accentHex }} />
        ) : (
          <span className="text-sm font-medium text-[#F4F4F5] px-4 text-center">{alt}</span>
        )}
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden bg-[#17181B] ${className}`}>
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
