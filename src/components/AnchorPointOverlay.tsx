import React, { useMemo, useState, useRef, useCallback, useEffect } from 'react';
import { Layer, Group, Rect, Line, Text } from 'react-konva';
import type Konva from 'konva';
import type { WallSegment, RoomAnnotation } from '../types';

export interface AnchorPointOverlayProps {
  walls: WallSegment[];
  onUpdateWalls: (nextWalls: WallSegment[], commit?: boolean) => void;
  roomAnnotations: RoomAnnotation[];
  onUpdateRoomAnnotations: (nextAnnotations: RoomAnnotation[], commit?: boolean) => void;
  /** In-progress polygon draft vertices in world pixel coordinates [x1, y1, x2, y2, ...] */
  draftPoints?: number[];
  onUpdateDraftPoints?: (nextPoints: number[]) => void;
  onCloseDraftPolygon?: () => void;
  /** In-progress wall chain anchor point in world pixel coordinates */
  wallDrawStart?: { x: number; y: number } | null;
  onUpdateWallDrawStart?: (pt: { x: number; y: number }) => void;
  mapDimensions: { width: number; height: number };
  stageScale: number;
  gridSize: number;
  gridOffsetX?: number;
  gridOffsetY?: number;
  isSpacePressed: boolean;
  /** True while actively stretching a rubber-band wall chain or polygon draft */
  isDrawingActiveChain: boolean;
  /** Shared ref to suppress Stage click/pan while interacting with an anchor or ghost '+' node */
  isInteractingWithAnchorRef: React.MutableRefObject<boolean>;
  showWalls?: boolean;
  showZones?: boolean;
}

interface WallEndpointRef {
  wallId: string;
  endpoint: 'start' | 'end';
}

interface WeldedWallNode {
  key: string;
  x: number;
  y: number;
  isDoor: boolean;
  refs: WallEndpointRef[];
}

interface GhostInsertTarget {
  kind: 'wall' | 'zone';
  x: number;
  y: number;
  color: string;
  wallId?: string;
  zoneId?: string;
  edgeIndex?: number; // vertex index i for edge (i -> (i + 1) % N)
}

const WELD_EPSILON = 2; // px
const MIN_T = 0.08;
const MAX_T = 0.92;

function getWallEndpoints(wall: WallSegment): { x1: number; y1: number; x2: number; y2: number } | null {
  if (wall.p1 && wall.p2) {
    return { x1: wall.p1.x, y1: wall.p1.y, x2: wall.p2.x, y2: wall.p2.y };
  }
  if (
    typeof wall.x1 === 'number' &&
    typeof wall.y1 === 'number' &&
    typeof wall.x2 === 'number' &&
    typeof wall.y2 === 'number'
  ) {
    return { x1: wall.x1, y1: wall.y1, x2: wall.x2, y2: wall.y2 };
  }
  if (Array.isArray(wall.points) && wall.points.length >= 4) {
    return {
      x1: wall.points[0],
      y1: wall.points[1],
      x2: wall.points[2],
      y2: wall.points[3],
    };
  }
  return null;
}

function isDoorWall(wall: WallSegment): boolean {
  const wt = wall.wallType || wall.type;
  return wt === 'door' || wt === 'secret_door';
}

function withUpdatedWallEndpoint(
  wall: WallSegment,
  endpoint: 'start' | 'end',
  x: number,
  y: number
): WallSegment {
  const pts = getWallEndpoints(wall);
  if (!pts) return wall;
  const nx1 = endpoint === 'start' ? x : pts.x1;
  const ny1 = endpoint === 'start' ? y : pts.y1;
  const nx2 = endpoint === 'end' ? x : pts.x2;
  const ny2 = endpoint === 'end' ? y : pts.y2;

  const updated: WallSegment = {
    ...wall,
    p1: { x: nx1, y: ny1 },
    p2: { x: nx2, y: ny2 },
  };
  if (typeof wall.x1 === 'number') updated.x1 = nx1;
  if (typeof wall.y1 === 'number') updated.y1 = ny1;
  if (typeof wall.x2 === 'number') updated.x2 = nx2;
  if (typeof wall.y2 === 'number') updated.y2 = ny2;
  if (Array.isArray(wall.points) && wall.points.length >= 4) {
    updated.points = [nx1, ny1, nx2, ny2];
  }
  return updated;
}

function projectPointOntoSegment(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number
): { t: number; projX: number; projY: number; dist: number; distToA: number; distToB: number } {
  const abx = bx - ax;
  const aby = by - ay;
  const lenSq = abx * abx + aby * aby;
  if (lenSq < 1e-6) {
    const d = Math.hypot(px - ax, py - ay);
    return { t: 0, projX: ax, projY: ay, dist: d, distToA: d, distToB: d };
  }
  const rawT = ((px - ax) * abx + (py - ay) * aby) / lenSq;
  const t = Math.max(0, Math.min(1, rawT));
  const projX = ax + t * abx;
  const projY = ay + t * aby;
  const dist = Math.hypot(px - projX, py - projY);
  const distToA = Math.hypot(px - ax, py - ay);
  const distToB = Math.hypot(px - bx, py - by);
  return { t, projX, projY, dist, distToA, distToB };
}

function snapHalfGrid(val: number, gridSize: number, offset: number): number {
  const half = Math.max(4, gridSize / 2);
  return Math.round((val - offset) / half) * half + offset;
}

function computeZoneBoundsAndCenter(pctPoints: number[]) {
  let minX = 100;
  let maxX = 0;
  let minY = 100;
  let maxY = 0;
  let sumX = 0;
  let sumY = 0;
  const count = Math.floor(pctPoints.length / 2);
  for (let i = 0; i < pctPoints.length; i += 2) {
    const x = pctPoints[i];
    const y = pctPoints[i + 1];
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
    sumX += x;
    sumY += y;
  }
  const bounds = {
    x: minX,
    y: minY,
    width: Math.max(2, maxX - minX),
    height: Math.max(2, maxY - minY),
  };
  return {
    bounds,
    x: count > 0 ? sumX / count : bounds.x + bounds.width / 2,
    y: count > 0 ? sumY / count : bounds.y + bounds.height / 2,
  };
}

function setStageCursor(stage: Konva.Stage | null | undefined, cursor: string) {
  if (!stage) return;
  const container = stage.container();
  if (container) {
    container.style.cursor = cursor;
  }
}

export const AnchorPointOverlay: React.FC<AnchorPointOverlayProps> = ({
  walls,
  onUpdateWalls,
  roomAnnotations,
  onUpdateRoomAnnotations,
  draftPoints = [],
  onUpdateDraftPoints,
  onCloseDraftPolygon,
  wallDrawStart,
  onUpdateWallDrawStart,
  mapDimensions,
  stageScale,
  gridSize,
  gridOffsetX = 0,
  gridOffsetY = 0,
  isSpacePressed,
  isDrawingActiveChain,
  isInteractingWithAnchorRef,
  showWalls = true,
  showZones = true,
}) => {
  const safeScale = Math.max(0.05, stageScale || 1);
  const handleSize = 8 / safeScale;
  const halfHandle = handleSize / 2;
  const strokeW = 1.5 / safeScale;
  const hitStrokeW = 16 / safeScale;
  const perpThreshold = 8 / safeScale;
  const endpointGuardDist = 10 / safeScale;

  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const [draggingKey, setDraggingKey] = useState<string | null>(null);
  const [ghostTarget, setGhostTarget] = useState<GhostInsertTarget | null>(null);

  // Track which wall refs are actively being dragged (supports Alt-unweld)
  const activeWallDragRefsRef = useRef<WallEndpointRef[] | null>(null);
  // Track draft vertex drag start position to distinguish click (< 3px) vs drag
  const draftDragStartRef = useRef<{ x: number; y: number } | null>(null);
  const latestWallsRef = useRef<WallSegment[]>(walls);
  latestWallsRef.current = walls;
  const latestAnnotationsRef = useRef<RoomAnnotation[]>(roomAnnotations);
  latestAnnotationsRef.current = roomAnnotations;

  // Clear ghost preview if spacebar is pressed
  useEffect(() => {
    if (isSpacePressed && ghostTarget) {
      setGhostTarget(null);
    }
  }, [isSpacePressed, ghostTarget]);

  const releaseInteractionGuard = useCallback(() => {
    window.setTimeout(() => {
      isInteractingWithAnchorRef.current = false;
    }, 30);
  }, [isInteractingWithAnchorRef]);

  // 1. Deduplicate connected wall endpoints within 2px epsilon into unique welded Anchor Nodes
  const weldedWallNodes = useMemo<WeldedWallNode[]>(() => {
    if (!showWalls || walls.length === 0) return [];
    const nodes: WeldedWallNode[] = [];

    const addEndpoint = (x: number, y: number, wall: WallSegment, endpoint: 'start' | 'end') => {
      const door = isDoorWall(wall);
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        if (Math.hypot(n.x - x, n.y - y) <= WELD_EPSILON) {
          n.refs.push({ wallId: wall.id, endpoint });
          if (door) n.isDoor = true;
          return;
        }
      }
      nodes.push({
        key: `w_${wall.id}_${endpoint}`,
        x,
        y,
        isDoor: door,
        refs: [{ wallId: wall.id, endpoint }],
      });
    };

    for (const wall of walls) {
      const pts = getWallEndpoints(wall);
      if (!pts) continue;
      addEndpoint(pts.x1, pts.y1, wall, 'start');
      addEndpoint(pts.x2, pts.y2, wall, 'end');
    }

    return nodes;
  }, [walls, showWalls]);

  // 2. Precompute zone polygon vertices in world pixel coordinates
  const zonePolygons = useMemo(() => {
    if (!showZones || mapDimensions.width <= 0 || mapDimensions.height <= 0) return [];
    const result: Array<{
      zone: RoomAnnotation;
      worldPoints: number[]; // [x0, y0, x1, y1, ...]
      vertexCount: number;
    }> = [];

    for (const zone of roomAnnotations) {
      if (!Array.isArray(zone.polygonPoints) || zone.polygonPoints.length < 6) continue;
      const worldPoints: number[] = [];
      for (let i = 0; i < zone.polygonPoints.length; i += 2) {
        worldPoints.push(
          (zone.polygonPoints[i] / 100) * mapDimensions.width,
          (zone.polygonPoints[i + 1] / 100) * mapDimensions.height
        );
      }
      result.push({
        zone,
        worldPoints,
        vertexCount: Math.floor(worldPoints.length / 2),
      });
    }
    return result;
  }, [roomAnnotations, showZones, mapDimensions.width, mapDimensions.height]);

  // Helper to get world pointer position from Konva event
  const getWorldPointer = (e: Konva.KonvaEventObject<any>): { x: number; y: number } | null => {
    const stage = e.target.getStage();
    if (!stage) return null;
    const pointer = stage.getPointerPosition();
    if (!pointer) return null;
    const scale = stage.scaleX() || safeScale;
    return {
      x: (pointer.x - stage.x()) / scale,
      y: (pointer.y - stage.y()) / scale,
    };
  };

  // --- Wall Edge Hover / Ghost '+' Split ---
  const handleWallEdgeMove = useCallback(
    (wall: WallSegment, e: Konva.KonvaEventObject<MouseEvent>) => {
      if (isSpacePressed || draggingKey) return;
      const ctrlOrMeta = Boolean(e.evt?.ctrlKey || e.evt?.metaKey);
      if (isDrawingActiveChain && !ctrlOrMeta) {
        if (ghostTarget) setGhostTarget(null);
        return;
      }
      const pts = getWallEndpoints(wall);
      if (!pts) return;
      const ptr = getWorldPointer(e);
      if (!ptr) return;

      const proj = projectPointOntoSegment(ptr.x, ptr.y, pts.x1, pts.y1, pts.x2, pts.y2);
      if (
        proj.t >= MIN_T &&
        proj.t <= MAX_T &&
        proj.dist <= perpThreshold &&
        proj.distToA > endpointGuardDist &&
        proj.distToB > endpointGuardDist
      ) {
        setGhostTarget({
          kind: 'wall',
          wallId: wall.id,
          x: proj.projX,
          y: proj.projY,
          color: isDoorWall(wall) ? '#ef4444' : '#38bdf8',
        });
        setStageCursor(e.target.getStage(), 'copy');
      } else {
        if (ghostTarget?.wallId === wall.id) {
          setGhostTarget(null);
          setStageCursor(e.target.getStage(), 'default');
        }
      }
    },
    [isSpacePressed, draggingKey, isDrawingActiveChain, ghostTarget, perpThreshold, endpointGuardDist]
  );

  // --- Zone Edge Hover / Ghost '+' Split ---
  const handleZoneEdgeMove = useCallback(
    (
      zoneId: string,
      edgeIndex: number,
      ax: number,
      ay: number,
      bx: number,
      by: number,
      e: Konva.KonvaEventObject<MouseEvent>
    ) => {
      if (isSpacePressed || draggingKey) return;
      const ctrlOrMeta = Boolean(e.evt?.ctrlKey || e.evt?.metaKey);
      if (isDrawingActiveChain && !ctrlOrMeta) {
        if (ghostTarget) setGhostTarget(null);
        return;
      }
      const ptr = getWorldPointer(e);
      if (!ptr) return;

      const proj = projectPointOntoSegment(ptr.x, ptr.y, ax, ay, bx, by);
      if (
        proj.t >= MIN_T &&
        proj.t <= MAX_T &&
        proj.dist <= perpThreshold &&
        proj.distToA > endpointGuardDist &&
        proj.distToB > endpointGuardDist
      ) {
        setGhostTarget({
          kind: 'zone',
          zoneId,
          edgeIndex,
          x: proj.projX,
          y: proj.projY,
          color: '#f59e0b',
        });
        setStageCursor(e.target.getStage(), 'copy');
      } else {
        if (ghostTarget?.zoneId === zoneId && ghostTarget?.edgeIndex === edgeIndex) {
          setGhostTarget(null);
          setStageCursor(e.target.getStage(), 'default');
        }
      }
    },
    [isSpacePressed, draggingKey, isDrawingActiveChain, ghostTarget, perpThreshold, endpointGuardDist]
  );

  // --- Commit Ghost '+' Insertion (Split Wall or Splice Zone Polygon Edge) ---
  const commitGhostInsert = useCallback(
    (target: GhostInsertTarget, e: Konva.KonvaEventObject<MouseEvent>) => {
      e.cancelBubble = true;
      isInteractingWithAnchorRef.current = true;

      if (target.kind === 'wall' && target.wallId) {
        const currentWalls = latestWallsRef.current;
        const idx = currentWalls.findIndex((w) => w.id === target.wallId);
        if (idx !== -1) {
          const wall = currentWalls[idx];
          const pts = getWallEndpoints(wall);
          if (pts) {
            const sx = e.evt?.shiftKey ? snapHalfGrid(target.x, gridSize, gridOffsetX) : target.x;
            const sy = e.evt?.shiftKey ? snapHalfGrid(target.y, gridSize, gridOffsetY) : target.y;

            const seg1: WallSegment = withUpdatedWallEndpoint(wall, 'end', sx, sy);
            const seg2Base: WallSegment = {
              ...wall,
              id: `wall_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
            };
            const seg2: WallSegment = withUpdatedWallEndpoint(seg2Base, 'start', sx, sy);

            const nextWalls = [...currentWalls];
            nextWalls.splice(idx, 1, seg1, seg2);
            onUpdateWalls(nextWalls, true);
          }
        }
      } else if (
        target.kind === 'zone' &&
        target.zoneId &&
        typeof target.edgeIndex === 'number' &&
        mapDimensions.width > 0 &&
        mapDimensions.height > 0
      ) {
        const sx = e.evt?.shiftKey ? snapHalfGrid(target.x, gridSize, gridOffsetX) : target.x;
        const sy = e.evt?.shiftKey ? snapHalfGrid(target.y, gridSize, gridOffsetY) : target.y;
        const pctX = Math.max(0, Math.min(100, (sx / mapDimensions.width) * 100));
        const pctY = Math.max(0, Math.min(100, (sy / mapDimensions.height) * 100));

        const nextAnnotations = latestAnnotationsRef.current.map((zone) => {
          if (zone.id !== target.zoneId || !Array.isArray(zone.polygonPoints)) return zone;
          const nextPts = [...zone.polygonPoints];
          const insertIdx = (target.edgeIndex! + 1) * 2;
          nextPts.splice(insertIdx, 0, pctX, pctY);
          const { bounds, x, y } = computeZoneBoundsAndCenter(nextPts);
          return {
            ...zone,
            polygonPoints: nextPts,
            bounds,
            x,
            y,
          };
        });
        onUpdateRoomAnnotations(nextAnnotations, true);
      }

      setGhostTarget(null);
      setStageCursor(e.target.getStage(), 'move');
      releaseInteractionGuard();
    },
    [
      gridSize,
      gridOffsetX,
      gridOffsetY,
      mapDimensions.width,
      mapDimensions.height,
      onUpdateWalls,
      onUpdateRoomAnnotations,
      isInteractingWithAnchorRef,
      releaseInteractionGuard,
    ]
  );

  // --- Update Welded Wall Anchor Position ---
  const applyWallAnchorMove = useCallback(
    (refs: WallEndpointRef[], nx: number, ny: number, commit: boolean) => {
      const refMap = new Map<string, Set<'start' | 'end'>>();
      for (const r of refs) {
        let set = refMap.get(r.wallId);
        if (!set) {
          set = new Set();
          refMap.set(r.wallId, set);
        }
        set.add(r.endpoint);
      }

      const nextWalls = latestWallsRef.current.map((w) => {
        const endpoints = refMap.get(w.id);
        if (!endpoints) return w;
        let updated = w;
        if (endpoints.has('start')) {
          updated = withUpdatedWallEndpoint(updated, 'start', nx, ny);
        }
        if (endpoints.has('end')) {
          updated = withUpdatedWallEndpoint(updated, 'end', nx, ny);
        }
        return updated;
      });
      onUpdateWalls(nextWalls, commit);
    },
    [onUpdateWalls]
  );

  // --- Update Zone Vertex Position ---
  const applyZoneVertexMove = useCallback(
    (zoneId: string, vertexIndex: number, nx: number, ny: number, commit: boolean) => {
      if (mapDimensions.width <= 0 || mapDimensions.height <= 0) return;
      const pctX = Math.max(0, Math.min(100, (nx / mapDimensions.width) * 100));
      const pctY = Math.max(0, Math.min(100, (ny / mapDimensions.height) * 100));

      const nextAnnotations = latestAnnotationsRef.current.map((zone) => {
        if (zone.id !== zoneId || !Array.isArray(zone.polygonPoints)) return zone;
        const nextPts = [...zone.polygonPoints];
        nextPts[vertexIndex * 2] = pctX;
        nextPts[vertexIndex * 2 + 1] = pctY;
        const { bounds, x, y } = computeZoneBoundsAndCenter(nextPts);
        return {
          ...zone,
          polygonPoints: nextPts,
          bounds,
          x,
          y,
        };
      });
      onUpdateRoomAnnotations(nextAnnotations, commit);
    },
    [mapDimensions.width, mapDimensions.height, onUpdateRoomAnnotations]
  );

  return (
    <Layer listening={!isSpacePressed} name="anchor-point-overlay-layer">
      {/* 1. Invisible Wide Hit-Test Lines for Wall Segment "+ Add Anchor Point" */}
      {showWalls &&
        walls.map((wall) => {
          const pts = getWallEndpoints(wall);
          if (!pts) return null;
          return (
            <Line
              key={`wall-hit-${wall.id}`}
              name="anchor-point-edge-hit"
              points={[pts.x1, pts.y1, pts.x2, pts.y2]}
              stroke="transparent"
              strokeWidth={hitStrokeW}
              hitStrokeWidth={hitStrokeW}
              onMouseMove={(e) => handleWallEdgeMove(wall, e)}
              onMouseLeave={(e) => {
                if (ghostTarget?.wallId === wall.id) {
                  setGhostTarget(null);
                  setStageCursor(e.target.getStage(), 'default');
                }
              }}
              onMouseDown={(e) => {
                if (e.evt?.button !== 0) return;
                if (ghostTarget && ghostTarget.kind === 'wall' && ghostTarget.wallId === wall.id) {
                  commitGhostInsert(ghostTarget, e);
                }
              }}
            />
          );
        })}

      {/* 2. Invisible Wide Hit-Test Lines for Zone Polygon Edge "+ Add Anchor Point" */}
      {showZones &&
        zonePolygons.map(({ zone, worldPoints, vertexCount }) => {
          const edges: React.ReactNode[] = [];
          for (let i = 0; i < vertexCount; i++) {
            const nextI = (i + 1) % vertexCount;
            const ax = worldPoints[i * 2];
            const ay = worldPoints[i * 2 + 1];
            const bx = worldPoints[nextI * 2];
            const by = worldPoints[nextI * 2 + 1];
            edges.push(
              <Line
                key={`zone-hit-${zone.id}-${i}`}
                name="anchor-point-edge-hit"
                points={[ax, ay, bx, by]}
                stroke="transparent"
                strokeWidth={hitStrokeW}
                hitStrokeWidth={hitStrokeW}
                onMouseMove={(e) => handleZoneEdgeMove(zone.id, i, ax, ay, bx, by, e)}
                onMouseLeave={(e) => {
                  if (ghostTarget?.zoneId === zone.id && ghostTarget?.edgeIndex === i) {
                    setGhostTarget(null);
                    setStageCursor(e.target.getStage(), 'default');
                  }
                }}
                onMouseDown={(e) => {
                  if (e.evt?.button !== 0) return;
                  if (
                    ghostTarget &&
                    ghostTarget.kind === 'zone' &&
                    ghostTarget.zoneId === zone.id &&
                    ghostTarget.edgeIndex === i
                  ) {
                    commitGhostInsert(ghostTarget, e);
                  }
                }}
              />
            );
          }
          return edges;
        })}

      {/* 3. Ghost '+' Preview Badge on Valid Mid-Segment Hover */}
      {ghostTarget && !draggingKey && (
        <Group
          x={ghostTarget.x}
          y={ghostTarget.y}
          name="anchor-point-ghost"
          onMouseDown={(e) => {
            if (e.evt?.button !== 0) return;
            commitGhostInsert(ghostTarget, e);
          }}
        >
          <Rect
            x={-halfHandle}
            y={-halfHandle}
            width={handleSize}
            height={handleSize}
            fill="rgba(255, 255, 255, 0.72)"
            stroke={ghostTarget.color}
            strokeWidth={strokeW}
            cornerRadius={1 / safeScale}
          />
          <Group x={6 / safeScale} y={-12 / safeScale} listening={false}>
            <Rect
              width={11 / safeScale}
              height={11 / safeScale}
              fill={ghostTarget.color}
              stroke="#0f172a"
              strokeWidth={1 / safeScale}
              cornerRadius={2.5 / safeScale}
            />
            <Text
              text="+"
              width={11 / safeScale}
              height={11 / safeScale}
              fontSize={9 / safeScale}
              fontStyle="bold"
              fill="#ffffff"
              align="center"
              verticalAlign="middle"
            />
          </Group>
        </Group>
      )}

      {/* 4. Movable Welded Wall & Door Anchor Points */}
      {weldedWallNodes.map((node) => {
        const accentColor = node.isDoor ? '#ef4444' : '#38bdf8';
        const isActive = hoveredKey === node.key || draggingKey === node.key;
        const scaleBump = isActive ? 1.25 : 1;

        return (
          <Rect
            key={node.key}
            name="anchor-point-handle"
            x={node.x}
            y={node.y}
            width={handleSize}
            height={handleSize}
            offsetX={halfHandle}
            offsetY={halfHandle}
            scaleX={scaleBump}
            scaleY={scaleBump}
            fill={isActive ? accentColor : '#ffffff'}
            stroke={accentColor}
            strokeWidth={strokeW}
            hitStrokeWidth={6 / safeScale}
            draggable={!isSpacePressed}
            onMouseEnter={(e) => {
              setHoveredKey(node.key);
              setGhostTarget(null);
              setStageCursor(e.target.getStage(), 'move');
            }}
            onMouseLeave={(e) => {
              setHoveredKey((prev) => (prev === node.key ? null : prev));
              if (!draggingKey) {
                setStageCursor(e.target.getStage(), 'default');
              }
            }}
            onMouseDown={(e) => {
              if (e.evt?.button !== 0) return;
              e.cancelBubble = true;
              isInteractingWithAnchorRef.current = true;
            }}
            onClick={(e) => {
              e.cancelBubble = true;
              releaseInteractionGuard();
            }}
            onDragStart={(e) => {
              e.cancelBubble = true;
              isInteractingWithAnchorRef.current = true;
              setDraggingKey(node.key);
              setGhostTarget(null);
              // Hold Alt while starting drag to unweld/detach a single segment endpoint
              const isAltUnweld = Boolean(e.evt?.altKey) && node.refs.length > 1;
              activeWallDragRefsRef.current = isAltUnweld ? [node.refs[0]] : node.refs;
              setStageCursor(e.target.getStage(), 'move');
            }}
            onDragMove={(e) => {
              e.cancelBubble = true;
              const refs = activeWallDragRefsRef.current || node.refs;
              let nx = e.target.x();
              let ny = e.target.y();
              if (e.evt?.shiftKey) {
                nx = snapHalfGrid(nx, gridSize, gridOffsetX);
                ny = snapHalfGrid(ny, gridSize, gridOffsetY);
                e.target.position({ x: nx, y: ny });
              }
              applyWallAnchorMove(refs, nx, ny, false);
            }}
            onDragEnd={(e) => {
              e.cancelBubble = true;
              const refs = activeWallDragRefsRef.current || node.refs;
              let nx = e.target.x();
              let ny = e.target.y();
              if (e.evt?.shiftKey) {
                nx = snapHalfGrid(nx, gridSize, gridOffsetX);
                ny = snapHalfGrid(ny, gridSize, gridOffsetY);
                e.target.position({ x: nx, y: ny });
              }
              applyWallAnchorMove(refs, nx, ny, true);
              activeWallDragRefsRef.current = null;
              setDraggingKey(null);
              setStageCursor(e.target.getStage(), 'default');
              releaseInteractionGuard();
            }}
          />
        );
      })}

      {/* 5. Movable Zone / Hazard Polygon Anchor Points */}
      {zonePolygons.map(({ zone, worldPoints, vertexCount }) => {
        const accentColor = '#f59e0b';
        const handles: React.ReactNode[] = [];
        for (let i = 0; i < vertexCount; i++) {
          const vx = worldPoints[i * 2];
          const vy = worldPoints[i * 2 + 1];
          const key = `z_${zone.id}_${i}`;
          const isActive = hoveredKey === key || draggingKey === key;
          const scaleBump = isActive ? 1.25 : 1;

          handles.push(
            <Rect
              key={key}
              name="anchor-point-handle"
              x={vx}
              y={vy}
              width={handleSize}
              height={handleSize}
              offsetX={halfHandle}
              offsetY={halfHandle}
              scaleX={scaleBump}
              scaleY={scaleBump}
              fill={isActive ? accentColor : '#ffffff'}
              stroke={accentColor}
              strokeWidth={strokeW}
              hitStrokeWidth={6 / safeScale}
              draggable={!isSpacePressed}
              onMouseEnter={(e) => {
                setHoveredKey(key);
                setGhostTarget(null);
                setStageCursor(e.target.getStage(), 'move');
              }}
              onMouseLeave={(e) => {
                setHoveredKey((prev) => (prev === key ? null : prev));
                if (!draggingKey) {
                  setStageCursor(e.target.getStage(), 'default');
                }
              }}
              onMouseDown={(e) => {
                if (e.evt?.button !== 0) return;
                e.cancelBubble = true;
                isInteractingWithAnchorRef.current = true;
              }}
              onClick={(e) => {
                e.cancelBubble = true;
                releaseInteractionGuard();
              }}
              onDragStart={(e) => {
                e.cancelBubble = true;
                isInteractingWithAnchorRef.current = true;
                setDraggingKey(key);
                setGhostTarget(null);
                setStageCursor(e.target.getStage(), 'move');
              }}
              onDragMove={(e) => {
                e.cancelBubble = true;
                let nx = e.target.x();
                let ny = e.target.y();
                if (e.evt?.shiftKey) {
                  nx = snapHalfGrid(nx, gridSize, gridOffsetX);
                  ny = snapHalfGrid(ny, gridSize, gridOffsetY);
                  e.target.position({ x: nx, y: ny });
                }
                applyZoneVertexMove(zone.id, i, nx, ny, false);
              }}
              onDragEnd={(e) => {
                e.cancelBubble = true;
                let nx = e.target.x();
                let ny = e.target.y();
                if (e.evt?.shiftKey) {
                  nx = snapHalfGrid(nx, gridSize, gridOffsetX);
                  ny = snapHalfGrid(ny, gridSize, gridOffsetY);
                  e.target.position({ x: nx, y: ny });
                }
                applyZoneVertexMove(zone.id, i, nx, ny, true);
                setDraggingKey(null);
                setStageCursor(e.target.getStage(), 'default');
                releaseInteractionGuard();
              }}
            />
          );
        }
        return handles;
      })}

      {/* 6. Mid-Draw Draft Polygon Anchor Points */}
      {draftPoints.length >= 2 &&
        onUpdateDraftPoints &&
        Array.from({ length: Math.floor(draftPoints.length / 2) }, (_, idx) => {
          const vx = draftPoints[idx * 2];
          const vy = draftPoints[idx * 2 + 1];
          const key = `draft_poly_${idx}`;
          const isStart = idx === 0;
          const accentColor = isStart && draftPoints.length >= 6 ? '#10b981' : '#f59e0b';
          const isActive = hoveredKey === key || draggingKey === key;
          const scaleBump = isActive ? 1.25 : 1;

          return (
            <Rect
              key={key}
              name="anchor-point-handle"
              x={vx}
              y={vy}
              width={handleSize}
              height={handleSize}
              offsetX={halfHandle}
              offsetY={halfHandle}
              scaleX={scaleBump}
              scaleY={scaleBump}
              fill={isActive ? accentColor : '#ffffff'}
              stroke={accentColor}
              strokeWidth={strokeW}
              hitStrokeWidth={6 / safeScale}
              draggable={!isSpacePressed}
              onMouseEnter={(e) => {
                setHoveredKey(key);
                setStageCursor(e.target.getStage(), isStart && draftPoints.length >= 6 ? 'pointer' : 'move');
              }}
              onMouseLeave={(e) => {
                setHoveredKey((prev) => (prev === key ? null : prev));
                if (!draggingKey) {
                  setStageCursor(e.target.getStage(), 'default');
                }
              }}
              onMouseDown={(e) => {
                if (e.evt?.button !== 0) return;
                e.cancelBubble = true;
                isInteractingWithAnchorRef.current = true;
                draftDragStartRef.current = { x: vx, y: vy };
              }}
              onClick={(e) => {
                e.cancelBubble = true;
                // Preserve click-to-close on start vertex if clicked without dragging (< 3px)
                const startPos = draftDragStartRef.current;
                const movedDist = startPos ? Math.hypot(e.target.x() - startPos.x, e.target.y() - startPos.y) : 0;
                if (isStart && draftPoints.length >= 6 && movedDist < 3 / safeScale && onCloseDraftPolygon) {
                  onCloseDraftPolygon();
                }
                draftDragStartRef.current = null;
                releaseInteractionGuard();
              }}
              onDragStart={(e) => {
                e.cancelBubble = true;
                isInteractingWithAnchorRef.current = true;
                setDraggingKey(key);
                draftDragStartRef.current = { x: vx, y: vy };
                setStageCursor(e.target.getStage(), 'move');
              }}
              onDragMove={(e) => {
                e.cancelBubble = true;
                let nx = e.target.x();
                let ny = e.target.y();
                if (e.evt?.shiftKey) {
                  nx = snapHalfGrid(nx, gridSize, gridOffsetX);
                  ny = snapHalfGrid(ny, gridSize, gridOffsetY);
                  e.target.position({ x: nx, y: ny });
                }
                const next = [...draftPoints];
                next[idx * 2] = nx;
                next[idx * 2 + 1] = ny;
                onUpdateDraftPoints(next);
              }}
              onDragEnd={(e) => {
                e.cancelBubble = true;
                const startPos = draftDragStartRef.current;
                let nx = e.target.x();
                let ny = e.target.y();
                if (e.evt?.shiftKey) {
                  nx = snapHalfGrid(nx, gridSize, gridOffsetX);
                  ny = snapHalfGrid(ny, gridSize, gridOffsetY);
                  e.target.position({ x: nx, y: ny });
                }
                const movedDist = startPos ? Math.hypot(nx - startPos.x, ny - startPos.y) : 999;
                if (isStart && draftPoints.length >= 6 && movedDist < 3 / safeScale && onCloseDraftPolygon) {
                  onCloseDraftPolygon();
                } else {
                  const next = [...draftPoints];
                  next[idx * 2] = nx;
                  next[idx * 2 + 1] = ny;
                  onUpdateDraftPoints(next);
                }
                draftDragStartRef.current = null;
                setDraggingKey(null);
                setStageCursor(e.target.getStage(), 'default');
                releaseInteractionGuard();
              }}
            />
          );
        })}

      {/* 7. Mid-Draw Wall Chain Active Anchor Point */}
      {wallDrawStart && onUpdateWallDrawStart && (() => {
        const key = 'draft_wall_start';
        const accentColor = '#38bdf8';
        const isActive = hoveredKey === key || draggingKey === key;
        const scaleBump = isActive ? 1.25 : 1;

        return (
          <Rect
            key={key}
            name="anchor-point-handle"
            x={wallDrawStart.x}
            y={wallDrawStart.y}
            width={handleSize}
            height={handleSize}
            offsetX={halfHandle}
            offsetY={halfHandle}
            scaleX={scaleBump}
            scaleY={scaleBump}
            fill={isActive ? accentColor : '#ffffff'}
            stroke={accentColor}
            strokeWidth={strokeW}
            hitStrokeWidth={6 / safeScale}
            draggable={!isSpacePressed}
            onMouseEnter={(e) => {
              setHoveredKey(key);
              setStageCursor(e.target.getStage(), 'move');
            }}
            onMouseLeave={(e) => {
              setHoveredKey((prev) => (prev === key ? null : prev));
              if (!draggingKey) {
                setStageCursor(e.target.getStage(), 'default');
              }
            }}
            onMouseDown={(e) => {
              if (e.evt?.button !== 0) return;
              e.cancelBubble = true;
              isInteractingWithAnchorRef.current = true;
            }}
            onClick={(e) => {
              e.cancelBubble = true;
              releaseInteractionGuard();
            }}
            onDragStart={(e) => {
              e.cancelBubble = true;
              isInteractingWithAnchorRef.current = true;
              setDraggingKey(key);
              setStageCursor(e.target.getStage(), 'move');
            }}
            onDragMove={(e) => {
              e.cancelBubble = true;
              let nx = e.target.x();
              let ny = e.target.y();
              if (e.evt?.shiftKey) {
                nx = snapHalfGrid(nx, gridSize, gridOffsetX);
                ny = snapHalfGrid(ny, gridSize, gridOffsetY);
                e.target.position({ x: nx, y: ny });
              }
              onUpdateWallDrawStart({ x: nx, y: ny });
            }}
            onDragEnd={(e) => {
              e.cancelBubble = true;
              let nx = e.target.x();
              let ny = e.target.y();
              if (e.evt?.shiftKey) {
                nx = snapHalfGrid(nx, gridSize, gridOffsetX);
                ny = snapHalfGrid(ny, gridSize, gridOffsetY);
                e.target.position({ x: nx, y: ny });
              }
              onUpdateWallDrawStart({ x: nx, y: ny });
              setDraggingKey(null);
              setStageCursor(e.target.getStage(), 'default');
              releaseInteractionGuard();
            }}
          />
        );
      })()}
    </Layer>
  );
};

export default AnchorPointOverlay;
