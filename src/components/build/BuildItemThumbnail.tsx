import React, { useState } from 'react';
import { isVietnameseLocale } from '../../i18n/locales';
import type { Locale } from '../../i18n/types';
import type { OfficeItemSpec } from '../../core/office/officeTypes';
import { getSpriteThumbnailMeta } from '../../office25d/assetManifest';

export interface BuildItemThumbnailProps {
  item: OfficeItemSpec;
  size?: 'sm' | 'card' | 'inspector';
  rotationDeg?: 0 | 90 | 180 | 270;
  locale?: Locale;
}

export const BuildItemThumbnail: React.FC<BuildItemThumbnailProps> = ({
  item,
  size = 'card',
  rotationDeg = 0,
  locale = 'en-US',
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const meta = getSpriteThumbnailMeta(item.id, rotationDeg);
  const label = isVietnameseLocale(locale) ? item.nameVi : item.nameEn;

  return (
    <div
      className={`build-iso-thumb build-iso-thumb-${size}`}
      aria-hidden={size === 'sm' ? true : undefined}
    >
      {meta && !imgFailed ? (
        <img
          src={meta.url}
          alt={label}
          width={meta.width}
          height={meta.height}
          loading="lazy"
          decoding="async"
          draggable={false}
          className="build-iso-thumb-img"
          onError={() => setImgFailed(true)}
        />
      ) : (
        <span className="build-iso-thumb-fallback">
          {label.slice(0, 2).toUpperCase()}
        </span>
      )}
    </div>
  );
};
