import { memo, useState } from 'react';
import { Cpu, Hammer, Home } from 'lucide-react';
import { getDict } from '../i18n';
import { getSimplifiedUi } from '../i18n/simplifiedUiCopy';
import { Locale } from '../i18n/types';
import { PhysicalSpaceCanvas25D } from '../office25d/PhysicalSpaceCanvas25D';
import { PhysicalOutdoorDebugMode } from '../office25d/roomDebugOverlay';
import { StudioSceneState, StudioZoneKey } from '../office25d/physicalTypes';
import {
  ActiveSpaceMode,
  VirtualStudioStageId,
  WorldStageId,
} from '../types/game';
import { GameIcon, GameIconKey } from './visuals';
import {
  formatComboForDisplay,
  getEffectivePrimaryCombo,
  shortcutManager,
} from '../core/shortcuts';

interface StudioCanvasProps {
  locale: Locale;
  sceneState: StudioSceneState;
  onSelectZone: (zone: StudioZoneKey) => void;
  onSwitchSpace?: (space: ActiveSpaceMode) => void;
  onViewStage?: (
    space: ActiveSpaceMode,
    stageId: WorldStageId | VirtualStudioStageId | null
  ) => void;
  onOpenWorldRoadmap?: () => void;
  modalOpen?: boolean;
  debugOverlay?: boolean;
  physicalOutdoorDebugMode?: PhysicalOutdoorDebugMode;
  officeBuildMode?: boolean;
  showBuildButton?: boolean;
  virtualBadgeLabel?: string;
  onToggleOfficeBuildMode?: () => void;
  virtualOfficeView?: React.ReactNode;
}

const ZONE_ICON_MAP: Record<StudioZoneKey, GameIconKey> = {
  computer: 'dev',
  notice_board: 'workflow',
  academy: 'skills',
  ai_agents: 'router',
  server_rack: 'upgrades',
  products: 'milestone',
  bed: 'milestone',
};

const ZONE_DICT_KEY: Record<
  Exclude<StudioZoneKey, 'bed'>,
  'computer' | 'notice_board' | 'academy' | 'ai_agents' | 'server_rack' | 'products'
> = {
  computer: 'computer',
  notice_board: 'notice_board',
  academy: 'academy',
  ai_agents: 'ai_agents',
  server_rack: 'server_rack',
  products: 'products',
};

export const StudioCanvas = memo(function StudioCanvas({
  locale,
  sceneState,
  onSelectZone,
  onSwitchSpace,
  modalOpen = false,
  debugOverlay = false,
  physicalOutdoorDebugMode = 'off',
  officeBuildMode = false,
  showBuildButton = true,
  onToggleOfficeBuildMode,
  virtualOfficeView,
}: StudioCanvasProps) {
  const [hoveredZone, setHoveredZone] = useState<StudioZoneKey | null>(null);

  const activeSpace: ActiveSpaceMode =
    sceneState.activeSpace === 'virtual' ? 'virtual' : 'physical';

  const d = getDict(locale);
  const spaceCopy = getSimplifiedUi(locale).spaceNav;
  const hoveredLabel = hoveredZone
    ? hoveredZone === 'bed'
      ? spaceCopy.bedTooltip
      : d.zones[ZONE_DICT_KEY[hoveredZone]]
    : null;

  return (
    <div className="studio-stage">
      {activeSpace === 'physical' ? (
        <div style={{ position: 'absolute', inset: 0 }}>
          <PhysicalSpaceCanvas25D
            sceneState={sceneState}
            locale={locale}
            modalOpen={modalOpen}
            debugOverlay={debugOverlay}
            outdoorDebugMode={physicalOutdoorDebugMode}
            onHoverZone={setHoveredZone}
            onSelectZone={onSelectZone}
          />
        </div>
      ) : (
        <div style={{ position: 'absolute', inset: 0 }}>
          {virtualOfficeView}
        </div>
      )}

      {/* Clean Physical Office / Virtual Studio Switcher (no stage numbers or redundant badges) */}
      {onSwitchSpace && (() => {
        const overrides = shortcutManager.getOverrides();
        const switchKey = getEffectivePrimaryCombo('world.switch_space', overrides);
        const buildKey = getEffectivePrimaryCombo('world.toggle_build', overrides);
        const switchHint = switchKey ? ` (${formatComboForDisplay(switchKey)})` : '';
        const buildHint = buildKey ? ` (${formatComboForDisplay(buildKey)})` : '';
        return (
        <div
          data-testid="space-switcher"
          className="hud-glass"
          style={{
            position: 'fixed',
            top: 66,
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 18,
            display: 'flex',
            alignItems: 'center',
            gap: 4,
            padding: 4,
            borderRadius: 12,
            boxShadow: 'var(--shadow-sm)',
            maxWidth: 'calc(100vw - 24px)',
          }}
        >
          <button
            type="button"
            data-testid="space-btn-physical"
            aria-pressed={activeSpace === 'physical'}
            className={`btn btn-sm ${activeSpace === 'physical' ? 'btn-primary' : 'btn-ghost'}`}
            style={{ fontSize: 12, padding: '5px 12px', whiteSpace: 'nowrap' }}
            title={`${spaceCopy.physicalOffice}${switchHint}`}
            onClick={() => onSwitchSpace('physical')}
          >
            <Home size={13} />
            <span>{spaceCopy.physicalOffice}</span>
          </button>

          <button
            type="button"
            data-testid="space-btn-virtual"
            aria-pressed={activeSpace === 'virtual'}
            className={`btn btn-sm ${activeSpace === 'virtual' ? 'btn-primary' : 'btn-ghost'}`}
            style={{ fontSize: 12, padding: '5px 12px', whiteSpace: 'nowrap' }}
            title={`${spaceCopy.virtualStudio}${switchHint}`}
            onClick={() => onSwitchSpace('virtual')}
          >
            <Cpu size={13} />
            <span>{spaceCopy.virtualStudio}</span>
          </button>

          {activeSpace === 'virtual' && showBuildButton && onToggleOfficeBuildMode && (
            <button
              type="button"
              data-testid="office-build-mode-btn"
              aria-pressed={officeBuildMode}
              className={`btn btn-sm ${officeBuildMode ? 'btn-primary' : 'btn-outline'}`}
              style={{ fontSize: 12, padding: '5px 11px', whiteSpace: 'nowrap' }}
              title={`${spaceCopy.buildStudio}${buildHint}`}
              onClick={onToggleOfficeBuildMode}
            >
              <Hammer size={13} />
              <span>{spaceCopy.buildStudio}</span>
            </button>
          )}
        </div>
        );
      })()}

      {hoveredLabel && hoveredZone && (
        <div
          className="zone-hover-pill"
          role="status"
          style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}
        >
          <GameIcon name={ZONE_ICON_MAP[hoveredZone]} size={14} color="var(--primary)" />
          <span>{hoveredLabel}</span>
        </div>
      )}
    </div>
  );
});
