import { useState } from 'react';
import { ImageOff } from 'lucide-react';

interface MediaFrameProps {
  src: string;
  alt: string;
  title: string;
  className?: string;
}

export function MediaFrame({ src, alt, title, className = '' }: MediaFrameProps) {
  const [hasError, setHasError] = useState(false);

  if (hasError) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-slate-200 to-slate-300 text-slate-700 p-8 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <ImageOff className="w-8 h-8 mb-3 opacity-60" strokeWidth={1.5} />
        <p className="text-sm font-medium">{title}</p>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={className}
    />
  );
}
