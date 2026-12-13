import React, { useState } from 'react';
import type { OfficeItemSpec } from '../../core/office/officeTypes';
import { getDirectionalSpriteInfo } from '../../office25d/assetManifest';

export interface BuildItemThumbnailProps {
  item: OfficeItemSpec;
  size?: 'sm' | 'card' | 'lg';
  locale?: 'en' | 'vi';
  rotationDeg?: 0 | 90 | 180 | 270;
}

export const BuildItemThumbnail: React.FC<BuildItemThumbnailProps> = ({
  item,
  size = 'card',
  locale = 'en',
  rotationDeg = 0,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const spriteInfo = getDirectionalSpriteInfo(item.id, rotationDeg);
  const spriteSrc = spriteInfo?.dir?.path
    ? `/assets/office25d/sprites/${spriteInfo.dir.path}`
    : null;

  const boxStyle: React.CSSProperties =
    size === 'sm'
      ? {
          width: 24,
          height: 24,
          borderRadius: 6,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'var(--surface-secondary)',
          flexShrink: 0,
          overflow: 'hidden',
        }
      : size === 'lg'
      ? {
          width: 68,
          height: 68,
          borderRadius: 12,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'var(--surface-secondary)',
          border: '1px solid var(--border-subtle)',
          flexShrink: 0,
          overflow: 'hidden',
        }
      : {
          width: '100%',
          height: 54,
          borderRadius: 9,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'var(--surface-secondary)',
          border: '1px solid var(--border-subtle)',
          overflow: 'hidden',
          marginBottom: 4,
        };

  const label = locale === 'vi' ? item.nameVi : item.nameEn;

  return (
    <div style={boxStyle}>
      {spriteSrc && !imgFailed ? (
        <img
          src={spriteSrc}
          alt={label}
          draggable={false}
          onError={() => setImgFailed(true)}
          style={{
            maxWidth: size === 'sm' ? '92%' : '84%',
            maxHeight: size === 'sm' ? '92%' : '84%',
            objectFit: 'contain',
            imageRendering: 'auto',
          }}
        />
      ) : (
        <span
          className="mono"
          style={{
            fontSize: size === 'sm' ? 9 : 11,
            fontWeight: 800,
            color: 'var(--text-muted)',
          }}
        >
          {item.width}×{item.height}
        </span>
      )}
    </div>
  );
};
