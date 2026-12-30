import type { CSSProperties } from 'react';
import { Box, Cloud, Code2, Compass, ShieldCheck } from 'lucide-react';
import type { PathId } from '../types/nexora';

interface PathIconProps {
  pathId: PathId;
  className?: string;
  style?: CSSProperties;
}

export function PathIcon({ pathId, className = 'w-5 h-5', style }: PathIconProps) {
  switch (pathId) {
    case 'cybersecurity':
      return <ShieldCheck className={className} style={style} aria-hidden="true" />;
    case 'cloud':
      return <Cloud className={className} style={style} aria-hidden="true" />;
    case 'devops':
      return <Box className={className} style={style} aria-hidden="true" />;
    case 'programming':
      return <Code2 className={className} style={style} aria-hidden="true" />;
    default:
      return <Compass className={className} style={style} aria-hidden="true" />;
  }
}
