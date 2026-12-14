import { useEffect } from 'react';

export interface UseBuilderShortcutsOptions {
  enabled: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onSave?: () => void;
  onDuplicate?: () => void;
  onEscape: () => void;
  onRotate: (deltaRad: number) => void;
  onDeleteSelected: () => void;
  onGizmoMode?: (mode: 'translate' | 'rotate' | 'scale') => void;
  onDropToFloor?: () => void;
  onFitMap?: () => void;
}

/**
 * Unified Builder Mode keyboard shortcut handler.
 * Consolidates Ctrl+Z / Ctrl+Y / Escape / R / Shift+R / Delete / Backspace into one
 * listener so Builder Mode and Play Mode never fight over hotkeys.
 */
export function useBuilderShortcuts({
  enabled,
  onUndo,
  onRedo,
  onSave,
  onDuplicate,
  onEscape,
  onRotate,
  onDeleteSelected,
  onGizmoMode,
  onDropToFloor,
  onFitMap,
}: UseBuilderShortcutsOptions): void {
  useEffect(() => {
    if (!enabled) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      const key = e.key.toLowerCase();
      if ((e.ctrlKey || e.metaKey) && key === 's' && onSave) {
        e.preventDefault();
        onSave();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && key === 'z') {
        e.preventDefault();
        if (e.shiftKey) onRedo();
        else onUndo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && key === 'y') {
        e.preventDefault();
        onRedo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && key === 'd' && onDuplicate) {
        e.preventDefault();
        onDuplicate();
        return;
      }
      if (key === 'escape') {
        onEscape();
        return;
      }
      if (key === 'r' && !e.ctrlKey && !e.metaKey) {
        onRotate(e.shiftKey ? -Math.PI / 4 : Math.PI / 4);
        return;
      }
      if (key === 'g' && !e.ctrlKey && !e.metaKey && onGizmoMode) {
        onGizmoMode('translate');
        return;
      }
      if (key === 'e' && !e.ctrlKey && !e.metaKey && onGizmoMode) {
        onGizmoMode('rotate');
        return;
      }
      if (key === 'x' && !e.ctrlKey && !e.metaKey && onGizmoMode) {
        onGizmoMode('scale');
        return;
      }
      if (key === 'f' && !e.ctrlKey && !e.metaKey && onDropToFloor) {
        onDropToFloor();
        return;
      }
      if (key === 'h' && !e.ctrlKey && !e.metaKey && onFitMap) {
        onFitMap();
        return;
      }
      if (key === 'delete' || key === 'backspace') {
        e.preventDefault();
        onDeleteSelected();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [enabled, onUndo, onRedo, onSave, onDuplicate, onEscape, onRotate, onDeleteSelected, onGizmoMode, onDropToFloor, onFitMap]);
}
