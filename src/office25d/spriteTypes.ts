import { RobotArchetype } from '../core/office/agentWorkplaceMapper';
import {
  BuildToolCategory,
  FloorMaterialStyle,
  WallEdgeKind,
  WallEdgeOrientation,
  WallMaterialStyle,
} from '../core/office/officeTypes';

export type AgentArchetypeOrAny = RobotArchetype;

export type ActiveBuildTool = BuildToolCategory | 'place_item' | 'apply_template' | null;

export interface WallEdgeTarget {
  orientation: WallEdgeOrientation;
  x: number;
  y: number;
}

export interface OfficeBuilderToolState {
  buildMode: boolean;
  activeTool: ActiveBuildTool;
  selectedItemId: string | null;
  selectedTemplateId: string | null;
  selectedFloorStyle: FloorMaterialStyle;
  selectedWallStyle: WallMaterialStyle;
  previewRotationDeg: 0 | 90 | 180 | 270;
  selectedObjectId: string | null;
  selectedAgentKey: string | null;
  wallEdgeMode?: WallEdgeKind;
}
