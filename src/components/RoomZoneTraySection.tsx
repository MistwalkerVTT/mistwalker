import React, { useState } from 'react';
import {
  Play,
  RotateCcw,
  Edit3,
  Trash2,
  Check,
  X,
  Sparkles,
  Users,
  EyeOff,
  Eye,
  Plus,
  Layers,
  MapPin
} from 'lucide-react';
import type { RoomAnnotation, AnimatedFeature } from '../types';
import type { SceneToken } from '../lib/firebase';

export interface RoomZoneTraySectionProps {
  zone: RoomAnnotation;
  liveTokens: any[];
  liveAnimatedFeatures: AnimatedFeature[];
  selectedTokenId?: string | null;
  onDeployStagedToken?: (zone: RoomAnnotation, token: SceneToken) => void;
  onRecallStagedToken?: (zone: RoomAnnotation, tokenId: string) => void;
  onDeployStagedEffect?: (zone: RoomAnnotation, effect: AnimatedFeature) => void;
  onRecallStagedEffect?: (zone: RoomAnnotation, effectId: string) => void;
  onDeployAllInRoom?: (zone: RoomAnnotation) => void;
  onRecallAllInRoom?: (zone: RoomAnnotation) => void;
  onStashSelectedToken?: (zone: RoomAnnotation) => void;
  onUpdateZone?: (updatedZone: RoomAnnotation) => void;
}

export const RoomZoneTraySection: React.FC<RoomZoneTraySectionProps> = ({
  zone,
  liveTokens,
  liveAnimatedFeatures,
  selectedTokenId,
  onDeployStagedToken,
  onRecallStagedToken,
  onDeployStagedEffect,
  onRecallStagedEffect,
  onDeployAllInRoom,
  onRecallAllInRoom,
  onStashSelectedToken,
  onUpdateZone,
}) => {
  const stagedTokens: SceneToken[] = Array.isArray(zone.stagedTokens) ? zone.stagedTokens : [];
  const stagedEffects: AnimatedFeature[] = Array.isArray(zone.stagedEffects) ? zone.stagedEffects : [];

  // Inline token edit state
  const [editingTokenId, setEditingTokenId] = useState<string | null>(null);
  const [tokName, setTokName] = useState('');
  const [tokHp, setTokHp] = useState<number>(20);
  const [tokMaxHp, setTokMaxHp] = useState<number>(20);
  const [tokAc, setTokAc] = useState<number>(12);
  const [tokHidden, setTokHidden] = useState<boolean>(false);

  // Inline effect edit state
  const [editingEffectId, setEditingEffectId] = useState<string | null>(null);
  const [fxLabel, setFxLabel] = useState('');
  const [fxColor, setFxColor] = useState('#dc2626');
  const [fxRadius, setFxRadius] = useState<number>(6);
  const [fxOpacity, setFxOpacity] = useState<number>(0.45);

  const liveTokenIds = new Set((liveTokens || []).map((t) => t.id));
  const liveEffectIds = new Set((liveAnimatedFeatures || []).map((f) => f.id));

  const deployedTokenCount = stagedTokens.filter((t) => liveTokenIds.has(t.id)).length;
  const deployedEffectCount = stagedEffects.filter((f) => liveEffectIds.has(f.id)).length;
  const totalStaged = stagedTokens.length + stagedEffects.length;
  const totalDeployed = deployedTokenCount + deployedEffectCount;

  const selectedLiveToken = selectedTokenId
    ? (liveTokens || []).find((t) => t.id === selectedTokenId)
    : null;

  const startEditToken = (t: SceneToken) => {
    setEditingTokenId(t.id);
    setTokName(t.name || '');
    setTokHp(typeof t.hp === 'number' ? t.hp : 20);
    setTokMaxHp(typeof t.maxHp === 'number' ? t.maxHp : (typeof t.hp === 'number' ? t.hp : 20));
    setTokAc(typeof t.ac === 'number' ? t.ac : 12);
    setTokHidden(Boolean(t.hidden));
  };

  const saveEditToken = (t: SceneToken) => {
    if (!onUpdateZone) return;
    const nextTokens = stagedTokens.map((item) =>
      item.id === t.id
        ? {
            ...item,
            name: tokName.trim() || item.name,
            hp: Number(tokHp) || 0,
            currentHp: Number(tokHp) || 0,
            maxHp: Math.max(1, Number(tokMaxHp) || 1),
            ac: Number(tokAc) || 10,
            hidden: tokHidden,
          }
        : item
    );
    onUpdateZone({ ...zone, stagedTokens: nextTokens, updatedAt: Date.now() });
    setEditingTokenId(null);
  };

  const deleteStagedToken = (tokenId: string) => {
    if (!onUpdateZone) return;
    if (liveTokenIds.has(tokenId) && onRecallStagedToken) {
      onRecallStagedToken(zone, tokenId);
    }
    const nextTokens = stagedTokens.filter((item) => item.id !== tokenId);
    onUpdateZone({ ...zone, stagedTokens: nextTokens, updatedAt: Date.now() });
  };

  const startEditEffect = (fx: AnimatedFeature) => {
    setEditingEffectId(fx.id);
    setFxLabel(fx.label || fx.type);
    setFxColor(fx.color || '#dc2626');
    setFxRadius(typeof fx.radius === 'number' ? fx.radius : 6);
    setFxOpacity(typeof fx.opacity === 'number' ? fx.opacity : 0.45);
  };

  const saveEditEffect = (fx: AnimatedFeature) => {
    if (!onUpdateZone) return;
    const nextEffects = stagedEffects.map((item) =>
      item.id === fx.id
        ? {
            ...item,
            label: fxLabel.trim() || item.label,
            color: fxColor,
            radius: Math.max(1, Number(fxRadius) || 4),
            opacity: Math.min(1, Math.max(0.05, Number(fxOpacity) || 0.4)),
          }
        : item
    );
    onUpdateZone({ ...zone, stagedEffects: nextEffects, updatedAt: Date.now() });
    setEditingEffectId(null);
  };

  const deleteStagedEffect = (effectId: string) => {
    if (!onUpdateZone) return;
    if (liveEffectIds.has(effectId) && onRecallStagedEffect) {
      onRecallStagedEffect(zone, effectId);
    }
    const nextEffects = stagedEffects.filter((item) => item.id !== effectId);
    onUpdateZone({ ...zone, stagedEffects: nextEffects, updatedAt: Date.now() });
  };

  if (totalStaged === 0 && !selectedLiveToken) {
    return null;
  }

  return (
    <div
      id="room-zone-tray-section"
      className="rounded-xl border border-amber-500/30 bg-zinc-900/90 p-3 space-y-3 shadow-inner"
    >
      {/* Header & Bulk Actions */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Layers className="w-4 h-4 text-amber-400" />
          <span className="text-xs font-bold uppercase tracking-wider text-amber-300">
            Room Zone Tray
          </span>
          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-300 border border-zinc-700">
            {totalDeployed}/{totalStaged} live
          </span>
        </div>

        {totalStaged > 0 && (
          <div className="flex items-center gap-1.5">
            {onDeployAllInRoom && totalDeployed < totalStaged && (
              <button
                type="button"
                id="btn-deploy-all-room"
                onClick={() => onDeployAllInRoom(zone)}
                className="flex items-center gap-1 px-2 py-1 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-semibold transition-colors cursor-pointer"
                title="Deploy all staged NPCs, enemies, and effects in this room at their exact saved coordinates"
              >
                <Play className="w-3 h-3" />
                Deploy All
              </button>
            )}
            {onRecallAllInRoom && totalDeployed > 0 && (
              <button
                type="button"
                id="btn-recall-all-room"
                onClick={() => onRecallAllInRoom(zone)}
                className="flex items-center gap-1 px-2 py-1 rounded-md bg-zinc-700 hover:bg-zinc-600 text-zinc-100 text-[11px] font-semibold transition-colors cursor-pointer"
                title="Recall all deployed items back to this room tray and save their current map positions"
              >
                <RotateCcw className="w-3 h-3" />
                Recall All
              </button>
            )}
          </div>
        )}
      </div>

      {/* Stash currently selected map token into this room tray */}
      {selectedLiveToken && onStashSelectedToken && !stagedTokens.some((t) => t.id === selectedLiveToken.id) && (
        <button
          type="button"
          onClick={() => onStashSelectedToken(zone)}
          className="w-full flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-dashed border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20 text-amber-200 text-xs font-medium transition-colors cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          Stash "{selectedLiveToken.name}" into this Room Tray (saves current spot)
        </button>
      )}

      {/* Staged NPCs & Enemies */}
      {stagedTokens.length > 0 && (
        <div className="space-y-1.5">
          <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-zinc-400">
            <Users className="w-3 h-3 text-sky-400" />
            <span>Staged NPCs & Enemies ({stagedTokens.length})</span>
          </div>

          <div className="space-y-1.5">
            {stagedTokens.map((tok) => {
              const isLive = liveTokenIds.has(tok.id);
              const isEditing = editingTokenId === tok.id;
              const isHostile = tok.isMonster || tok.category === 'monster';

              if (isEditing) {
                return (
                  <div
                    key={tok.id}
                    className="p-2 rounded-lg bg-zinc-950 border border-amber-500/40 space-y-2 text-xs"
                  >
                    <input
                      type="text"
                      value={tokName}
                      onChange={(e) => setTokName(e.target.value)}
                      className="w-full px-2 py-1 rounded bg-zinc-900 border border-zinc-700 text-zinc-100 text-xs"
                      placeholder="Token name"
                    />
                    <div className="grid grid-cols-3 gap-1.5">
                      <label className="flex flex-col text-[10px] text-zinc-400">
                        HP
                        <input
                          type="number"
                          value={tokHp}
                          onChange={(e) => setTokHp(Number(e.target.value))}
                          className="mt-0.5 px-1.5 py-1 rounded bg-zinc-900 border border-zinc-700 text-zinc-100 text-xs"
                        />
                      </label>
                      <label className="flex flex-col text-[10px] text-zinc-400">
                        Max HP
                        <input
                          type="number"
                          value={tokMaxHp}
                          onChange={(e) => setTokMaxHp(Number(e.target.value))}
                          className="mt-0.5 px-1.5 py-1 rounded bg-zinc-900 border border-zinc-700 text-zinc-100 text-xs"
                        />
                      </label>
                      <label className="flex flex-col text-[10px] text-zinc-400">
                        AC
                        <input
                          type="number"
                          value={tokAc}
                          onChange={(e) => setTokAc(Number(e.target.value))}
                          className="mt-0.5 px-1.5 py-1 rounded bg-zinc-900 border border-zinc-700 text-zinc-100 text-xs"
                        />
                      </label>
                    </div>
                    <div className="flex items-center justify-between pt-1">
                      <button
                        type="button"
                        onClick={() => setTokHidden(!tokHidden)}
                        className={`flex items-center gap-1 px-2 py-1 rounded text-[10px] font-medium border cursor-pointer ${
                          tokHidden
                            ? 'bg-purple-500/20 border-purple-500/40 text-purple-200'
                            : 'bg-zinc-800 border-zinc-700 text-zinc-300'
                        }`}
                      >
                        {tokHidden ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                        {tokHidden ? 'Deploys Hidden' : 'Deploys Visible'}
                      </button>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => saveEditToken(tok)}
                          className="p-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer"
                          title="Save Token"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingTokenId(null)}
                          className="p-1 rounded bg-zinc-700 hover:bg-zinc-600 text-zinc-200 cursor-pointer"
                          title="Cancel"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              }

              return (
                <div
                  key={tok.id}
                  className={`flex items-center justify-between gap-2 p-1.5 rounded-lg border transition-colors ${
                    isLive
                      ? 'bg-emerald-950/30 border-emerald-500/35'
                      : 'bg-zinc-950/70 border-zinc-800 hover:border-zinc-700'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <img
                      src={tok.avatarUrl || tok.url || ''}
                      alt={tok.name}
                      className={`w-8 h-8 rounded-full object-cover border shrink-0 ${
                        isHostile ? 'border-red-500/70' : 'border-sky-400/70'
                      }`}
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1">
                        <span className="text-xs font-semibold text-zinc-100 truncate">
                          {tok.name}
                        </span>
                        {tok.hidden && (
                          <span title="Deploys hidden from players">
                            <EyeOff className="w-3 h-3 text-purple-400 shrink-0" />
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 text-[10px] text-zinc-400 font-mono">
                        <span>HP {tok.hp ?? '?'}/{tok.maxHp ?? tok.hp ?? '?'}</span>
                        <span>•</span>
                        <span>AC {tok.ac ?? '?'}</span>
                        <span className="inline-flex items-center gap-0.5 text-zinc-500" title="Saved map position">
                          <MapPin className="w-2.5 h-2.5" />
                          {Math.round(tok.x)},{Math.round(tok.y)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {isLive ? (
                      <button
                        type="button"
                        onClick={() => onRecallStagedToken?.(zone, tok.id)}
                        className="flex items-center gap-1 px-2 py-1 rounded bg-zinc-700 hover:bg-amber-600 text-zinc-100 text-[10px] font-semibold transition-colors cursor-pointer"
                        title="Recall to tray & save current map (x, y) position"
                      >
                        <RotateCcw className="w-3 h-3" />
                        Recall
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onDeployStagedToken?.(zone, tok)}
                        className="flex items-center gap-1 px-2 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-semibold transition-colors cursor-pointer"
                        title="Deploy onto map at exact saved position"
                      >
                        <Play className="w-3 h-3" />
                        Deploy
                      </button>
                    )}
                    {onUpdateZone && (
                      <>
                        <button
                          type="button"
                          onClick={() => startEditToken(tok)}
                          className="p-1 rounded hover:bg-zinc-800 text-zinc-400 hover:text-amber-300 cursor-pointer"
                          title="Edit staged token"
                        >
                          <Edit3 className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteStagedToken(tok.id)}
                          className="p-1 rounded hover:bg-zinc-800 text-zinc-500 hover:text-red-400 cursor-pointer"
                          title="Remove from room tray"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Staged Room Effects */}
      {stagedEffects.length > 0 && (
        <div className="space-y-1.5 pt-1 border-t border-zinc-800">
          <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-zinc-400">
            <Sparkles className="w-3 h-3 text-purple-400" />
            <span>Staged Room Effects ({stagedEffects.length})</span>
          </div>

          <div className="space-y-1.5">
            {stagedEffects.map((fx) => {
              const isActive = liveEffectIds.has(fx.id);
              const isEditing = editingEffectId === fx.id;

              if (isEditing) {
                return (
                  <div
                    key={fx.id}
                    className="p-2 rounded-lg bg-zinc-950 border border-purple-500/40 space-y-2 text-xs"
                  >
                    <input
                      type="text"
                      value={fxLabel}
                      onChange={(e) => setFxLabel(e.target.value)}
                      className="w-full px-2 py-1 rounded bg-zinc-900 border border-zinc-700 text-zinc-100 text-xs"
                      placeholder="Effect label"
                    />
                    <div className="grid grid-cols-3 gap-1.5">
                      <label className="flex flex-col text-[10px] text-zinc-400">
                        Color
                        <input
                          type="color"
                          value={fxColor}
                          onChange={(e) => setFxColor(e.target.value)}
                          className="mt-0.5 h-7 w-full rounded bg-zinc-900 border border-zinc-700 cursor-pointer"
                        />
                      </label>
                      <label className="flex flex-col text-[10px] text-zinc-400">
                        Radius %
                        <input
                          type="number"
                          step="0.5"
                          value={fxRadius}
                          onChange={(e) => setFxRadius(Number(e.target.value))}
                          className="mt-0.5 px-1.5 py-1 rounded bg-zinc-900 border border-zinc-700 text-zinc-100 text-xs"
                        />
                      </label>
                      <label className="flex flex-col text-[10px] text-zinc-400">
                        Opacity
                        <input
                          type="number"
                          step="0.05"
                          min="0.05"
                          max="1"
                          value={fxOpacity}
                          onChange={(e) => setFxOpacity(Number(e.target.value))}
                          className="mt-0.5 px-1.5 py-1 rounded bg-zinc-900 border border-zinc-700 text-zinc-100 text-xs"
                        />
                      </label>
                    </div>
                    <div className="flex justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => saveEditEffect(fx)}
                        className="p-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer"
                        title="Save Effect"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingEffectId(null)}
                        className="p-1 rounded bg-zinc-700 hover:bg-zinc-600 text-zinc-200 cursor-pointer"
                        title="Cancel"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              }

              return (
                <div
                  key={fx.id}
                  className={`flex items-center justify-between gap-2 p-1.5 rounded-lg border transition-colors ${
                    isActive
                      ? 'bg-purple-950/35 border-purple-500/45'
                      : 'bg-zinc-950/70 border-zinc-800 hover:border-zinc-700'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-3.5 h-3.5 rounded-full border border-white/20 shrink-0"
                      style={{ backgroundColor: fx.color || '#a855f7' }}
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-zinc-100 truncate">
                        {fx.label || fx.type}
                      </div>
                      <div className="text-[10px] text-zinc-500 font-mono uppercase">
                        {fx.type} • r:{fx.radius}%
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {isActive ? (
                      <button
                        type="button"
                        onClick={() => onRecallStagedEffect?.(zone, fx.id)}
                        className="flex items-center gap-1 px-2 py-1 rounded bg-zinc-700 hover:bg-amber-600 text-zinc-100 text-[10px] font-semibold transition-colors cursor-pointer"
                        title="Hide effect back into room tray"
                      >
                        <RotateCcw className="w-3 h-3" />
                        Hide FX
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onDeployStagedEffect?.(zone, fx)}
                        className="flex items-center gap-1 px-2 py-1 rounded bg-purple-600 hover:bg-purple-500 text-white text-[10px] font-semibold transition-colors cursor-pointer"
                        title="Trigger effect at exact saved location"
                      >
                        <Sparkles className="w-3 h-3" />
                        Deploy FX
                      </button>
                    )}
                    {onUpdateZone && (
                      <>
                        <button
                          type="button"
                          onClick={() => startEditEffect(fx)}
                          className="p-1 rounded hover:bg-zinc-800 text-zinc-400 hover:text-amber-300 cursor-pointer"
                          title="Edit staged effect"
                        >
                          <Edit3 className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteStagedEffect(fx.id)}
                          className="p-1 rounded hover:bg-zinc-800 text-zinc-500 hover:text-red-400 cursor-pointer"
                          title="Remove from room tray"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
