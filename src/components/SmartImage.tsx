import React, { useEffect, useState } from 'react';
import { isIndexedDbImage, loadUploadedImage } from '../utils/imageStorage';

interface SmartImageProps
  extends Omit<React.ImgHTMLAttributes<HTMLImageElement>, 'src'> {
  src?: string | null;
  alt: string;
}

/**
 * Seamlessly renders both static `/assets/...` sample photography and
 * locally persisted `idb://...` user-uploaded wardrobe photographs.
 */
export const SmartImage: React.FC<SmartImageProps> = ({
  src,
  alt,
  className = '',
  ...rest
}) => {
  const [resolvedSrc, setResolvedSrc] = useState<string | null>(() =>
    src && !isIndexedDbImage(src) ? src : null
  );
  const [errored, setErrored] = useState(false);

  useEffect(() => {
    let active = true;
    setErrored(false);

    if (!src) {
      setResolvedSrc(null);
      return;
    }

    if (!isIndexedDbImage(src)) {
      setResolvedSrc(src);
      return;
    }

    loadUploadedImage(src).then((dataUrl) => {
      if (active) {
        setResolvedSrc(dataUrl);
      }
    });

    return () => {
      active = false;
    };
  }, [src]);

  if (!resolvedSrc || errored) {
    return (
      <div
        className={`flex items-center justify-center bg-stone text-muted ${className}`}
        aria-label={alt}
      >
        <span className="text-xs font-semibold tracking-wide">Vestra</span>
      </div>
    );
  }

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      onError={() => setErrored(true)}
      className={className}
      {...rest}
    />
  );
};
