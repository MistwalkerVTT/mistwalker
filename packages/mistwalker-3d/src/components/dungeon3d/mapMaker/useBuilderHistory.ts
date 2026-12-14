import { useCallback, useRef, useState } from 'react';
import type { ForgedWall3DAsset, WallSegment } from '../../../contract';
import type { DungeonProp } from '../props3d';
import type { TileMaterialId } from '../tileMapEngine';
import type { SavedMiniTransform } from './builderMapStorage';

export interface BuilderSnapshot {
  propsList: DungeonProp[];
  manualWalls: WallSegment[];
  forgedWalls: Record<string, ForgedWall3DAsset>;
  tiles: Array<[string, TileMaterialId]>;
  wallMaterialOverrides?: Record<string, string>;
  miniTransforms?: Record<string, SavedMiniTransform>;
}

export interface BuilderHistoryStack {
  past: BuilderSnapshot[];
  future: BuilderSnapshot[];
}

export function cloneBuilderSnapshot(snap: BuilderSnapshot): BuilderSnapshot {
  return {
    propsList: snap.propsList.map((p) => ({ ...p })),
    manualWalls: snap.manualWalls.map((w) => ({ ...w })),
    forgedWalls: Object.fromEntries(
      Object.entries(snap.forgedWalls).map(([k, v]) => [k, { ...v }])
    ),
    tiles: snap.tiles.map(([k, v]) => [k, v]),
    wallMaterialOverrides: snap.wallMaterialOverrides
      ? { ...snap.wallMaterialOverrides }
      : undefined,
    miniTransforms: snap.miniTransforms
      ? Object.fromEntries(
          Object.entries(snap.miniTransforms).map(([k, v]) => [k, { ...v }])
        )
      : undefined,
  };
}

/**
 * Pure history stack reducer helpers (easily unit-tested without React DOM).
 */
export function pushHistorySnapshot(
  stack: BuilderHistoryStack,
  snapshot: BuilderSnapshot,
  maxSteps = 40
): BuilderHistoryStack {
  const nextPast = [...stack.past, cloneBuilderSnapshot(snapshot)];
  if (nextPast.length > maxSteps) {
    nextPast.splice(0, nextPast.length - maxSteps);
  }
  return { past: nextPast, future: [] };
}

export function stepUndoHistory(
  stack: BuilderHistoryStack,
  current: BuilderSnapshot
): { stack: BuilderHistoryStack; restored: BuilderSnapshot | null } {
  if (stack.past.length === 0) return { stack, restored: null };
  const previous = stack.past[stack.past.length - 1];
  return {
    stack: {
      past: stack.past.slice(0, -1),
      future: [cloneBuilderSnapshot(current), ...stack.future].slice(0, 40),
    },
    restored: cloneBuilderSnapshot(previous),
  };
}

export function stepRedoHistory(
  stack: BuilderHistoryStack,
  current: BuilderSnapshot
): { stack: BuilderHistoryStack; restored: BuilderSnapshot | null } {
  if (stack.future.length === 0) return { stack, restored: null };
  const next = stack.future[0];
  return {
    stack: {
      past: [...stack.past, cloneBuilderSnapshot(current)].slice(-40),
      future: stack.future.slice(1),
    },
    restored: cloneBuilderSnapshot(next),
  };
}

export function useBuilderHistory(maxSteps = 40) {
  const stackRef = useRef<BuilderHistoryStack>({ past: [], future: [] });
  const [counts, setCounts] = useState<{ past: number; future: number }>({
    past: 0,
    future: 0,
  });

  const pushSnapshot = useCallback(
    (snapshot: BuilderSnapshot) => {
      stackRef.current = pushHistorySnapshot(stackRef.current, snapshot, maxSteps);
      setCounts({
        past: stackRef.current.past.length,
        future: stackRef.current.future.length,
      });
    },
    [maxSteps]
  );

  const undo = useCallback((current: BuilderSnapshot): BuilderSnapshot | null => {
    const res = stepUndoHistory(stackRef.current, current);
    stackRef.current = res.stack;
    setCounts({
      past: stackRef.current.past.length,
      future: stackRef.current.future.length,
    });
    return res.restored;
  }, []);

  const redo = useCallback((current: BuilderSnapshot): BuilderSnapshot | null => {
    const res = stepRedoHistory(stackRef.current, current);
    stackRef.current = res.stack;
    setCounts({
      past: stackRef.current.past.length,
      future: stackRef.current.future.length,
    });
    return res.restored;
  }, []);

  const clearHistory = useCallback(() => {
    stackRef.current = { past: [], future: [] };
    setCounts({ past: 0, future: 0 });
  }, []);

  return {
    pushSnapshot,
    undo,
    redo,
    clearHistory,
    canUndo: counts.past > 0,
    canRedo: counts.future > 0,
    undoCount: counts.past,
    redoCount: counts.future,
  };
}
