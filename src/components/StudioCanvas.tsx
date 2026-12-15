import { memo, useState } from 'react';
import { Building2, Cpu, Hammer, Home } from 'lucide-react';
import {
  WORLD_STAGES,
  getWorldStageSpec,
} from '../data/worldProgression';
import { getDict } from '../i18n';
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
  onViewStage,
  onOpenWorldRoadmap,
  modalOpen = false,
  debugOverlay = false,
  physicalOutdoorDebugMode = 'off',
  officeBuildMode = false,
  showBuildButton = true,
  virtualBadgeLabel,
  onToggleOfficeBuildMode,
  virtualOfficeView,
}: StudioCanvasProps) {
  const [hoveredZone, setHoveredZone] = useState<StudioZoneKey | null>(null);

  const activeSpace: ActiveSpaceMode =
    sceneState.activeSpace === 'virtual' ? 'virtual' : 'physical';

  const d = getDict(locale);
  const isVi = locale === 'vi';
  const hoveredLabel = hoveredZone
    ? hoveredZone === 'bed'
      ? isVi
        ? 'Giường ngủ (Đi ngủ & Qua ngày)'
        : 'Bed (Go to Sleep)'
      : d.zones[ZONE_DICT_KEY[hoveredZone]]
    : null;

  const maxPhysSpec = getWorldStageSpec(sceneState.worldStage);
  const viewPhysSpec = sceneState.viewingPhysicalStage
    ? getWorldStageSpec(sceneState.viewingPhysicalStage)
    : maxPhysSpec;
  const effPhysSpec =
    viewPhysSpec.index <= maxPhysSpec.index ? viewPhysSpec : maxPhysSpec;

  const unlockedPhysMaps = WORLD_STAGES.filter((s) => s.index <= maxPhysSpec.index);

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

      {/* Physical Space vs Virtual Studio Distinct Map Switcher */}
      {onSwitchSpace && (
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
            gap: 6,
            padding: '5px 8px',
            borderRadius: 12,
            boxShadow: '0 6px 18px rgba(15, 23, 42, 0.08)',
            flexWrap: 'wrap',
            maxWidth: 'calc(100vw - 380px)',
          }}
        >
          <button
            type="button"
            data-testid="space-btn-physical"
            aria-pressed={activeSpace === 'physical'}
            className={`btn btn-sm ${activeSpace === 'physical' ? 'btn-primary' : 'btn-ghost'}`}
            style={{ fontSize: 11.5, padding: '4px 10px' }}
            onClick={() => onSwitchSpace('physical')}
          >
            <Home size={13} />
            {isVi ? 'Không gian Vật lý' : 'Physical Space'}
            <span className="mono" style={{ opacity: 0.85, fontSize: 10.5 }}>
              ({effPhysSpec.index}/7)
            </span>
          </button>

          <button
            type="button"
            data-testid="space-btn-virtual"
            aria-pressed={activeSpace === 'virtual'}
            className={`btn btn-sm ${activeSpace === 'virtual' ? 'btn-primary' : 'btn-ghost'}`}
            style={{
              fontSize: 11.5,
              padding: '4px 10px',
              background: activeSpace === 'virtual' ? '#4f46e5' : undefined,
              borderColor: activeSpace === 'virtual' ? '#4f46e5' : undefined,
            }}
            onClick={() => onSwitchSpace('virtual')}
          >
            <Cpu size={13} />
            {isVi ? 'Vibe Studio HQ' : 'Vibe Studio'}
          </button>

          {showBuildButton && onToggleOfficeBuildMode && (
            <button
              type="button"
              data-testid="office-build-mode-btn"
              aria-pressed={officeBuildMode}
              className={`btn btn-sm ${officeBuildMode ? 'btn-primary' : 'btn-ghost'}`}
              style={{
                fontSize: 11.5,
                padding: '4px 10px',
                background: officeBuildMode ? '#0f766e' : undefined,
                borderColor: officeBuildMode ? '#0f766e' : '#cbd5e1',
              }}
              onClick={onToggleOfficeBuildMode}
            >
              <Hammer size={13} />
              {isVi ? 'Xây Dựng Studio' : 'Build Studio'}
            </button>
          )}

          <span
            data-testid="active-map-badge"
            style={{
              fontSize: 11,
              fontWeight: 700,
              color: activeSpace === 'virtual' ? '#3730a3' : '#0f766e',
              padding: '2px 7px',
              borderRadius: 7,
              background: activeSpace === 'virtual' ? '#eef2ff' : '#f0fdfa',
              whiteSpace: 'nowrap',
            }}
          >
            {activeSpace === 'virtual'
              ? virtualBadgeLabel ??
                (isVi
                  ? `Vibe Studio HQ (${sceneState.virtualOffice?.rooms.length ?? 1} phòng)`
                  : `Vibe Studio HQ (${sceneState.virtualOffice?.rooms.length ?? 1} rooms)`)
              : isVi
              ? effPhysSpec.nameVi
              : effPhysSpec.nameEn}
          </span>

          {/* Allow revisiting previously unlocked maps when > 1 stage unlocked */}
          {onViewStage &&
            activeSpace === 'physical' &&
            unlockedPhysMaps.length > 1 && (
              <select
                aria-label={isVi ? 'Chọn bản đồ vật lý đã mở' : 'Select unlocked physical map'}
                data-testid="physical-map-revisit-select"
                value={effPhysSpec.id}
                onChange={(e) =>
                  onViewStage(
                    'physical',
                    e.target.value === maxPhysSpec.id
                      ? null
                      : (e.target.value as WorldStageId)
                  )
                }
                style={{ fontSize: 11, padding: '3px 6px', borderRadius: 6 }}
              >
                {unlockedPhysMaps.map((m) => (
                  <option key={m.id} value={m.id}>
                    {isVi ? `Bản đồ ${m.index}` : `Map ${m.index}`}
                    {m.id === maxPhysSpec.id ? (isVi ? ' (Hiện tại)' : ' (Active)') : ''}
                  </option>
                ))}
              </select>
            )}

          {onOpenWorldRoadmap && (
            <button
              type="button"
              className="btn btn-outline btn-sm"
              style={{ fontSize: 10.5, padding: '3px 7px' }}
              onClick={onOpenWorldRoadmap}
              title={isVi ? 'Mở Lộ trình Không gian & Xưởng Ảo' : 'Open Physical & Virtual Expansion'}
            >
              <Building2 size={12} />
            </button>
          )}
        </div>
      )}

      {hoveredLabel && hoveredZone && (
        <div
          className="zone-hover-pill"
          role="status"
          style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}
        >
          <GameIcon name={ZONE_ICON_MAP[hoveredZone]} size={14} color="#72cad1" />
          <span>{hoveredLabel}</span>
        </div>
      )}
    </div>
  );
});
