import type { Container, Graphics, Sprite, Text } from 'pixi.js';
import type { RefObject } from 'react';
import type { CameraState, InFlightTransfer, MachineNode, NodeKind } from '../domain/types';
import type { GameEngine, RoadPlacementTarget } from '../simulation/engine';
import type { CampNodeStatus } from './campNodeStatus';
import type { CornerCampStatus } from './cornerCampView';
import type { ExpeditionReadout } from './expeditionReadout';
import type { ResearchNodeStatus } from './researchNodeStatus';
import type { createProductionRecipeIcon } from './productionRecipeIcon';
import type { NodeSize, Point } from '../domain/nodeGeometry';

export interface PlayfieldTooltip { title: string; detail: string; x: number; y: number; tone?: string; eyebrow?: string; nodeId?: string }
export interface SelectionInfo { source: 'node' | 'box'; individual?: boolean; priority?: boolean; forward?: boolean; }

export interface PixiPlayfieldProps {
  onDiagnostics?(stats: import('./sceneUpdates').RendererDiagnostics): void;
  viewportRef: RefObject<HTMLDivElement | null>;
  engine: GameEngine;
  revision: number;
  training?: boolean;
  selectedIds: string[];
  selectableNodeId?: string;
  selectedConnection?: string;
  placing?: NodeKind;
  snapToGrid: boolean;
  showRecipeIcons: boolean;
  /** Optional fixture emphasis; ordinary game rendering keeps its current bar size. */
  minimumProgressBarPixels?: number;
  /** Preview comparison: retain labels/buffers below the ordinary detail threshold. */
  showDistantNodeDetails?: boolean;
  roadPlacementPoint?(point: Point): Point;
  cameraFocus?: { camera: CameraState; nonce: number };
  onSelect(ids: string[], info?: SelectionInfo): void;
  onNodeContextMenu(id: string, priority: boolean, shiftKey: boolean): void;
  onCopyRecipe(id: string): boolean;
  onPlace(kind: NodeKind, x: number, y: number, repeat: boolean): void;
  onPaste?(point: Point): void;
  onConnect(from: string, to: string, fromPort: number, toPort: number, replaceConnectionId?: string): boolean;
  onConnectionRejected(failure: { title: string; detail: string; x: number; y: number }): void;
  onConnectionSelect(id?: string): void;
  onDeleteConnection(id: string): void;
  onDeleteNode(id: string): void;
  onCycleInputPorts(id: string): void;
  onCycleOutputPorts(id: string): void;
  onRotate(id: string): void;
  onConfigure(id: string): void;
  onTravelToSector?(id: string, sourceRoadId?: string): void;
  onClonePlacement(kind: NodeKind): void;
  onHoverNode?(id?: string): void;
  onTooltip?(tooltip?: PlayfieldTooltip): void;
  onDragPreview?(positions?: Record<string, { x: number; y: number }>): void;
  jointMoveHint?: boolean;
  onCamera(camera: CameraState): void;
}

export interface DragState { ids: string[]; anchorId: string; anchorSize: NodeSize; start: { x: number; y: number }; origins: Map<string, { x: number; y: number }>; moved: boolean; desired?: Record<string, { x: number; y: number }>; road?: RoadPlacementTarget; valid: boolean }
export interface NodeView { campPortOverlay?: Container; overviewArtwork?: Container[]; overviewKey?: string; overviewSpriteKey?: string; overviewSprite?: Sprite; root: Container; detailChildren?: Container[]; overviewWarning?: Graphics; detailVisible?: boolean; dataZoom?: number; dataRevision?: number; dataTime?: number; cueSignature?: string; flashActive?: boolean; coreSignature?: string; campStatus?: CampNodeStatus; golemApLabel?: Text; cornerCampStatus?: CornerCampStatus; cornerTributeLabel?: Text; filterNotice?: Text; jointMoveHandle?: Container; researchStatus?: ResearchNodeStatus; expeditionReadout?: ExpeditionReadout; outReadout?: import('./workshopReadout').OutReadout; productionRecipeIcon?: ReturnType<typeof createProductionRecipeIcon>; productionCue: Graphics; progress: Graphics; progressTrack?: Graphics; progressLabel?: Text; bufferLabel?: Text; bufferSquares?: Graphics; bufferSignature?: string; inputSquares?: Graphics; inputSignature?: string; coreStorageLabels?: Text[]; coreStorageSquares?: Graphics[]; readabilityLabels: Text[]; flash: Graphics; marqueeHighlight: Graphics; invalidOverlay: Graphics; invalidVisible: boolean; displayedProgress: number }
export interface PortHandle { nodeId: string; direction: 'input' | 'output'; index: number }
export interface PortView extends PortHandle { detailVisible?: boolean; dataZoom?: number; dataRevision?: number; dataTime?: number; highlightSignature?: string; pulseActive?: boolean; root: Container; highlight: Graphics; pulse: Graphics; pulseColor: number; pulseStartedAt: number; hovered: boolean; cornerScaleLimit?: number; materialShape?: Graphics; materialLabel?: Text; materialBuffer?: Graphics; materialSignature?: string; stoneCounter?: { root: Container; plate: Graphics; text: Text } }
export interface ConnectionDragState { originNodeId: string; active: PortHandle; replaceConnectionId?: string; adaptiveJointDirection: boolean; startX: number; startY: number; moved: boolean; snapped?: PortHandle }
export interface ConnectionRejection { origin: PortHandle; target?: PortHandle; point: { x: number; y: number }; startedAt: number }
export interface CurveMotionSample { x: number; y: number; distance: number }
export interface FlowParticle { root: Container; quantity?: Text; connectionId: string; transfer: InFlightTransfer; path: CurveMotionSample[]; passages: Array<{ nodeId: string; phase: number }>; passed: Set<string> }
export interface PlacementView { kind: NodeKind; roadFacing?: MachineNode['roadFacing']; view: NodeView; status: Text; crossingFeedback?: boolean }

