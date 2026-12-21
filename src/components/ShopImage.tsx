import { useState } from 'react';
import { Sprout } from 'lucide-react';

interface ShopImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export function ShopImage({ src, alt, className = '', fallbackLabel }: ShopImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#EFF2EC] text-[#566159] px-4 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <Sprout className="w-8 h-8 text-[#1F4E35] mb-2" strokeWidth={1.5} />
        <span className="text-xs font-medium text-[#1A231C] line-clamp-2">
          {fallbackLabel || alt}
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
