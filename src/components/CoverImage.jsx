import { useState } from 'react';
import { CoverFallback } from './CoverFallback';
import { getCoverImageSources } from '../utils/image';

export function CoverImage({
  coverImage,
  coverImageAlt,
  alt,
  eager = false,
  preset = 'secondary',
  category = 'Bizagist story',
  className = '',
}) {
  const [failed, setFailed] = useState(false);
  const imageAlt = alt || coverImageAlt || `${category} story`;
  const sources = getCoverImageSources(coverImage, preset);
  const imageSizes = preset === 'lead'
    ? '(min-width: 992px) 66vw, 100vw'
    : sources.sizes;

  if (!coverImage || failed) {
    return (
      <div className={`cover-image-frame ${className}`.trim()}>
        <CoverFallback category={category} className="cover-image-fallback" />
      </div>
    );
  }

  return (
    <div className={`cover-image-frame ${className}`.trim()}>
      <img
        className="cover-image"
        src={sources.src}
        srcSet={sources.srcSet || undefined}
        sizes={imageSizes || undefined}
        alt={imageAlt}
        width="1200"
        height="675"
        loading={eager ? 'eager' : 'lazy'}
        fetchPriority={eager ? 'high' : 'auto'}
        onError={() => setFailed(true)}
      />
    </div>
  );
}
