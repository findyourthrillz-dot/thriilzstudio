import { useState } from 'react';
import { Film } from 'lucide-react';

interface SafeImageProps {
  src?: string | null;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}

export function SafeImage({ src, alt, className = '', fallbackTitle }: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#181818] via-[#121212] to-[#0A0A0A] border border-[#262626] p-6 text-center ${className}`}
      >
        <Film className="w-7 h-7 text-[#FF4D00]/75 mb-2" aria-hidden="true" />
        <span className="text-xs font-medium text-[#A3A3A3] line-clamp-2">
          {fallbackTitle || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
