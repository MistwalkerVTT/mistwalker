import { useCallback, useRef, useState } from 'react';
import type { Scene3DState, WallSegment } from '../../contract';
import type { DungeonProp } from './props3d';
import type { TileMaterialId } from './tileMapEngine';

export interface UndoRedoSnapshot3D {
  walls: WallSegment[];
  tiles: Array<[string, TileMaterialId]>;
  props: DungeonProp[];
}

export interface Use3DUndoRedoOptions {
  isDm: boolean;
  walls: WallSegment[];
  tiles: Map<string, TileMaterialId>;
  propsList: DungeonProp[];
  setTiles: (next: Map<string, TileMaterialId>) => void;
  setPropsList: (next: DungeonProp[]) => void;
  onWallsChange?: (next: WallSegment[]) => void;
  emitScene3D: (overrides?: Partial<Scene3DState>) => void;
  onStatus?: (msg: string) => void;
  maxHistory?: number;
}

/**
 * Self-contained 30-step Undo/Redo history stack for DM 3D dungeon edits
 * (walls, tiles, and 3D props).
 */
export function use3DUndoRedo({
  isDm,
  walls,
  tiles,
  propsList,
  setTiles,
  setPropsList,
  onWallsChange,
  emitScene3D,
  onStatus,
  maxHistory = 30,
}: Use3DUndoRedoOptions) {
  const undoStackRef = useRef<UndoRedoSnapshot3D[]>([]);
  const redoStackRef = useRef<UndoRedoSnapshot3D[]>([]);
  const isApplyingRef = useRef<boolean>(false);
  const [counts, setCounts] = useState<{ undo: number; redo: number }>({ undo: 0, redo: 0 });

  const captureSnapshot = useCallback((): UndoRedoSnapshot3D => {
    return {
      walls: walls.map((w) => ({
        ...w,
        p1: w.p1 ? { ...w.p1 } : undefined,
        p2: w.p2 ? { ...w.p2 } : undefined,
      })),
      tiles: Array.from(tiles.entries()),
      props: propsList.map((p) => ({ ...p })),
    };
  }, [walls, tiles, propsList]);

  const pushSnapshot = useCallback(() => {
    if (isApplyingRef.current) return;
    undoStackRef.current.push(captureSnapshot());
    if (undoStackRef.current.length > maxHistory) undoStackRef.current.shift();
    redoStackRef.current = [];
    setCounts({ undo: undoStackRef.current.length, redo: 0 });
  }, [captureSnapshot, maxHistory]);

  const applySnapshot = useCallback(
    (snap: UndoRedoSnapshot3D, statusText: string) => {
      isApplyingRef.current = true;
      const nextTiles = new Map<string, TileMaterialId>(snap.tiles);
      setTiles(nextTiles);
      setPropsList(snap.props);
      onWallsChange?.(snap.walls);
      const tilesRec: Record<string, string> = {};
      nextTiles.forEach((v, k) => {
        tilesRec[k] = v;
      });
      emitScene3D({ tiles: tilesRec, props: snap.props });
      isApplyingRef.current = false;
      setCounts({ undo: undoStackRef.current.length, redo: redoStackRef.current.length });
      onStatus?.(statusText);
    },
    [setTiles, setPropsList, onWallsChange, emitScene3D, onStatus]
  );

  const undo = useCallback(() => {
    if (!isDm || undoStackRef.current.length === 0) return;
    const prev = undoStackRef.current.pop()!;
    redoStackRef.current.push(captureSnapshot());
    applySnapshot(prev, 'Undid 3D edit');
  }, [isDm, captureSnapshot, applySnapshot]);

  const redo = useCallback(() => {
    if (!isDm || redoStackRef.current.length === 0) return;
    const next = redoStackRef.current.pop()!;
    undoStackRef.current.push(captureSnapshot());
    applySnapshot(next, 'Redid 3D edit');
  }, [isDm, captureSnapshot, applySnapshot]);

  return {
    undoRedoCounts: counts,
    isApplyingUndoRedoRef: isApplyingRef,
    push3DUndoSnapshot: pushSnapshot,
    handle3DUndo: undo,
    handle3DRedo: redo,
  };
}
