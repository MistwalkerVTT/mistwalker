import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import {
  Upload,
  BookOpen,
  Sliders,
  HelpCircle,
  AlertCircle,
  Trash2,
  Hand,
  Waves,
  X,
  MousePointer,
  Check,
  Edit2,
  ChevronUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  RotateCcw,
  ZoomIn,
  ZoomOut,
  Book,
  SquareIcon,
  Volume2,
  Sparkles,
  Scan,
  Users,
  Flame,
  Undo2,
  CircleDot,
  Plus,
  Loader2
} from 'lucide-react';
import { Stage, Layer, Image as KonvaImage, Rect, Circle, Line, Text, Group, Wedge } from 'react-konva';
import { getInitialCampaignMode, getInitialRenderMode, isMistwalker3DEnabled, Mistwalker3DModeToggle, Mistwalker3DViewportHost, persistCampaignMode, persistRenderMode } from './integrations/mistwalker3d/Mistwalker3DBridge';
import { findTokenSpawnPositionInPolygon } from './utils/polygonSpawn';
import Konva from 'konva';

// High-performance canvas and drag defaults
Konva.hitOnDragEnabled = false;
if (typeof window !== 'undefined') {
  // Cap DPR at 1.5x to keep high-DPI GPU fill rate smooth across multi-layer VTT stages
  Konva.pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
}
import useImage from 'use-image';
import 'gifler';
import { generateDescription, generateMapShaderConfig, chatWithLore, generateTTS, chatWithAutoDM, checkActionRules, generateVoiceScript, checkApiKeyStatus } from './services/aiService';
import { audioNarration, NARRATION_VOICES, getNarrationVoice } from './services/audioNarrationService';
import { ApiKeyModal } from './components/ApiKeyModal';
import { CombatTracker } from './components/CombatTracker';
import { LeftSidebar } from './components/LeftSidebar';
import { AnimatedMapOverlay, AnimatedFeaturesKonvaImage } from './components/AnimatedMapOverlay';
import { WebGLMapShaderKonvaImage } from './components/WebGLMapShaderKonvaImage';
import { MapShaderStudioPanel } from './components/MapShaderStudioPanel';
import { OsmortonDmTutorialModal } from './components/OsmortonDmTutorialModal';
import { PolymorphPickerModal } from './components/PolymorphPickerModal';
import { buildPolymorphMonsterData, type PolymorphForm, type PolymorphOriginalSnapshot } from './data/polymorphForms';
import { getMapShaderPreset, isCoastalKeepSceneTitle, type MapShaderPreset } from './data/mapShaderPresets';
import { DiceTableOverlay } from './components/DiceTableOverlay';
import { DdbDiceRollEvent } from './types/dice';
import { evaluateDiceFormula } from './types/hud';
import { EffectContextMenu, ContextMenuData } from './components/EffectContextMenu';
import { DndRuleInspectionModal } from './components/DndRuleInspectionModal';
import { CombatDicePromptModal, PendingCombatRoll, RollAdvantageMode } from './components/CombatDicePromptModal';
import { canTokenHaveHalo } from './effects/db/tokenFxMap';
import { DndRuleEntry, lookupDndRuleDetails } from './data/dndRulesCompendium';
import {
  VttEffectInstance,
  Jb2aAssetDefinition,
  DomEffectOverlay,
  AimReticle,
  videoCacheManager,
  soundCatalog,
  getDirectionalConeOrigin,
  TokenStatusBubble,
  PRESET_DM_BUBBLES,
  findLastingDebuffConfig,
  createDebuffBubbleFromConfig,
  TokenBubblesKonvaOverlay,
  BadgeHoverTooltip
} from './effects';
import { resolveSpellBadgeTargets, scheduleSpellBadgeApplication } from './effects/bubbles/applySpellBadge';
import { TokenBadgesMenuTab } from './components/TokenBadgesMenuTab';
import { JB2A_REGISTRY, findJb2aAsset } from './effects/db/jb2aRegistry';
import { getAuraVideoUrl } from './effects/db/tokenFxMap';
import { MainCampaignBar } from './components/MainCampaignBar';
import { DashboardHomeHub } from './components/DashboardHomeHub';
import { useCampaignSubscriptions } from './hooks/useCampaignSubscriptions';
import { getOptimizedBattlemapUrl } from './lib/mapOptimizer';
import { MapLoadingSpinDial, MapLoadingState } from './components/MapLoadingSpinDial';
import { AVAILABLE_TOKENS, type AvailableTokenItem, CONDITIONS, DND_CONDITIONS } from './data/defaultTokens';
import { getImageTransform } from './lib/canvasTransforms';
import { GifImage } from './components/canvas/GifImage';
import { AnchorPointOverlay } from './components/AnchorPointOverlay';
import { useTacticalGrid } from './hooks/useTacticalGrid';

const MapGenerator = React.lazy(() => import('./components/MapGenerator'));
const SettingsModal = React.lazy(() => import('./components/SettingsModal').then(m => ({ default: m.SettingsModal })));
const CriticalHitsReferenceModal = React.lazy(() => import('./components/CriticalHitsReferenceModal').then(m => ({ default: m.CriticalHitsReferenceModal })));
const CampaignBuilderModal = React.lazy(() => import('./components/CampaignBuilderModal').then(m => ({ default: m.CampaignBuilderModal })));
const PlayerArenaMode = React.lazy(() => import('./components/PlayerArenaMode').then(m => ({ default: m.PlayerArenaMode })));
const SaveToCampaignModal = React.lazy(() => import('./components/SaveToCampaignModal').then(m => ({ default: m.SaveToCampaignModal })));
const LoadCampaignModal = React.lazy(() => import('./components/LoadCampaignModal').then(m => ({ default: m.LoadCampaignModal })));
const DndChatbotModal = React.lazy(() => import('./components/DndChatbotModal').then(m => ({ default: m.DndChatbotModal })));
const MonsterCompendiumModal = React.lazy(() => import('./components/MonsterCompendiumModal').then(m => ({ default: m.MonsterCompendiumModal })));
const CharacterCompendiumModal = React.lazy(() => import('./components/CharacterCompendiumModal').then(m => ({ default: m.CharacterCompendiumModal })));
const AlliesCompendiumModal = React.lazy(() => import('./components/AlliesCompendiumModal').then(m => ({ default: m.AlliesCompendiumModal })));
const DdbSyncModal = React.lazy(() => import('./components/DdbSyncModal').then(m => ({ default: m.DdbSyncModal })));
const BugReportModal = React.lazy(() => import('./components/BugReportModal').then(m => ({ default: m.BugReportModal })));
const BugReportManagerModal = React.lazy(() => import('./components/BugReportManagerModal').then(m => ({ default: m.BugReportManagerModal })));
import {
  isUniversalVttFile,
  parseUniversalVtt,
  exportUniversalVtt,
  downloadUniversalVttFile
} from './services/universalVttService';
import {
  loadArenaConfig,
  saveArenaConfig,
  normalizeArenaWallSegment
} from './services/arenaConfigService';
import { DEFAULT_MONSTERS, findDefaultMonsterByName, loadExtendedMonsters } from './data/defaultMonsters';
import { repairMonsterToken } from './data/srdMonstersCatalog';
import {
  needsMonsterTokenRender,
  findDefaultCompendiumMonster,
  ensureMonsterTokenRenderedAndSaved
} from './services/monsterTokenRenderer';
import { DEFAULT_CHARACTERS, getCharacterTokenUrl, getCharacterTokenDisplayName, resolveTokenCharacterStats, isDdbMatch } from './data/defaultCharacters';
import { resolveCharacterCampaign } from './data/ddbCampaignRegistry';
import { DEFAULT_ALLIES } from './data/defaultAllies';
import { useHazardZoneTrigger } from './hooks/useHazardZoneTrigger';
import { Monster, getSizeMultiplier } from './types/monster';
import { Character } from './types/character';
import { Ally } from './types/ally';
import {
  Campaign,
  Scene,
  SceneToken,
  serializeTokenForScene,
  ActiveSessionData,
  publishActiveSession,
  subscribeToActiveSession,
  subscribeToCampaigns,
  saveCampaignDoc,
  deleteCampaignDoc,
  saveSceneToCampaign,
  saveHandoutsToChapter,
  UploadedAsset,
  subscribeToUploadedAssets,
  uploadAndRegisterAsset,
  deleteUploadedAsset,
  resolveMapSource,
  testImageAccessible,
  testMediaAccessible,
  subscribeToConnectionState,
  getIsFirebaseConnected,
  subscribeToQuotaState,
  saveMapZone,
  fetchMapZones,
  fetchZoneDetails,
  deleteMapZone,
  cleanupZonesExceptScene,
  subscribeToMonsters,
  subscribeToCharacters,
  subscribeToAllies,
  saveCharacter
} from './lib/firebase';
import { getImageNaturalDimensions, getVideoNaturalDimensions, isVideoAsset, getLocalAsset, getMemoryAssetSync } from './lib/storageCache';
import { io } from 'socket.io-client';
import {
  Combatant,
  AnimatedFeature,
  AnimatedFeatureType,
  WeatherEffectType,
  MapSizePresetKey,
  MAP_SIZE_PRESETS,
  WallSegment,
  WallType,
  DoorState,
  VisionConfig,
  SceneLightLevel,
  CarriedLightType,
  TokenVisionCondition,
  TokenVisionScopeOverride,
  CampaignMode,
  RoomAnnotation,
  ChapterPdfDigest,
  normalizeRoomAnnotation,
  normalizeRoomAnnotations,
  isDescriptiveBadge,
  isRoomZone,
  isMonsterToken,
  AURA_PRESETS,
  AURA_COLOR_PALETTE,
  TokenMonsterState,
  DmMonsterHudData,
  MonsterActionItem,
  ScenePlayInstance
} from './types';
import { PresetBattlemap, PRESET_BATTLEMAPS } from './data/presetBattlemaps';
import { TutorialOverlay } from './components/TutorialOverlay';
import { TUTORIAL_TRACKS, getTutorialTrackById } from './data/tutorialTracks';
import { TutorialTrackId, TutorialActionKey } from './types/tutorial';
import { DynamicLightingLayer } from './components/DynamicLightingLayer';
import { WallEditorToolbar } from './components/WallEditorToolbar';
import { RoomHotspotLayer } from './components/RoomHotspotLayer';
import { isPointInHazard, canCreatureBypassHazard } from './lib/hazardGeometry';
import { RoomHotspotEditorModal } from './components/RoomHotspotEditorModal';
import { RoomLabelEditorModal } from './components/RoomLabelEditorModal';
import { AssignPolygonRoomModal } from './components/AssignPolygonRoomModal';
import { ZoneDetailsSidePanel } from './components/ZoneDetailsSidePanel';
import { RoomBriefingDrawer } from './components/RoomBriefingDrawer';
import { DmMonsterDock } from './components/DmMonsterDock';
import { buildDmMonsterHudData, resolveMonsterActionJb2aAsset } from './services/monsterHudService';
import { GridLayer } from './components/GridLayer';
import {
  computeFlightLiftMetrics,
  TokenGroundFootprint,
  TokenAerialOverlay,
  useTokenFlightAnimation
} from './components/TokenFlightElevation';
import { MapPingLayer, useLeftClickHoldPing, MapPingItem } from './components/MapPingOverlay';
import {
  useHandoutsJournalSystem,
  HandoutsJournalModal,
  HandoutSpotlightModal
} from './components/HandoutsJournalSystem';
import { HandoutItem, HandoutRecipientOption } from './types/handout';
import {
  useAudioMixerJukebox,
  AudioMixerJukeboxModal,
  MapAudioSourcesLayer
} from './components/AudioMixerJukebox';
import { DEMO_GV_CAMPAIGN, DEMO_GV_SCENE, DEMO_GV_CHAPTER, DEMO_GV_ROOM_ZONES, DEMO_GV_TOKENS } from './data/demoCampaignGv';
import ReactMarkdown from 'react-markdown';
import { snapPointToGrid, findNearestWall, segmentsIntersect } from './lib/visionEngine';
import { CARRIED_LIGHT_PRESETS, resolveCarriedLight } from './lib/characterVision';
import { Toaster, toast } from 'sonner';
import { undoRedo } from './services/undoRedoService';
import homeBackgroundImage from './assets/images/home_background.jpg';
import sceneBackdropImage from './assets/images/scene_backdrop.jpg';
import { TokenImage } from './components/canvas/TokenImage';

const ZERO_POS = { x: 0, y: 0 };

interface RevealPoint {
  x: number;
  y: number;
  radius: number;
}

interface Token {
  id: string;
  name: string;
  url: string;
  avatarUrl?: string;
  x: number;
  y: number;
  size: number;
  hp?: number;
  maxHp?: number;
  currentHp?: number;
  tempHp?: number;
  ac?: number;
  ddbCharacterId?: number | string;
  characterId?: string;
  allyId?: string;
  isCondition?: boolean;
  voice?: string;
  isPlayer?: boolean;
  isMonster?: boolean;
  category?: 'character' | 'monster' | 'ally' | 'custom';
  visionRadius?: number; // in feet (e.g. 30, 60, 120)
  visionAngle?: number; // cone angle in degrees (e.g. 360, 90, 60)
  visionDirection?: number; // facing angle in degrees
  visionEnabled?: boolean;
  visionColor?: string;
  hidden?: boolean;
  conditions?: string[];
  auraRadius?: number;
  auraColor?: string;
  auraOpacity?: number;
  auraName?: string;
  auraPulse?: boolean;
  auras?: any[];
  speed?: number;
  elevation?: number; // Height in feet (e.g. 0, 15, 30, 60, -10)
  isFlying?: boolean;
  haloActive?: boolean;
  torchLit?: boolean;
  carriedLight?: CarriedLightType;
  lightLevelOverride?: 'inherit' | SceneLightLevel;
  visionRadiusOverride?: number | null;
  visionCondition?: TokenVisionCondition;
  visionScopeOverride?: TokenVisionScopeOverride;
  monsterState?: TokenMonsterState;
  bubbles?: TokenStatusBubble[];
  customMonsterData?: any;
}

interface RollResult {
  id: string;
  dice: string;
  results: number[];
  total: number;
  timestamp: number;
}

interface SyncState {
  reveals: RevealPoint[];
  polygonReveals: number[][];
  isFogVisible: boolean;
  stageScale: number;
  stagePos: { x: number; y: number };
  gridVisible: boolean;
  gridOpacity: number;
  gridSize: number;
  gridOffsetX: number;
  gridOffsetY: number;
  measureStart: { x: number; y: number } | null;
  measureEnd: { x: number; y: number } | null;
  measureType?: 'line' | 'square' | 'cone' | 'rectangle' | 'circle';
  tokens: Token[];
  walls?: WallSegment[];
  visionConfig?: VisionConfig;
  roomAnnotations?: RoomAnnotation[];
  force?: boolean;
  mapRotation?: number;
  combatants?: Combatant[];
  combatRound?: number;
  combatTurnIndex?: number;
  showCombatTracker?: boolean;
  animatedFeatures?: AnimatedFeature[];
  weatherEffect?: WeatherEffectType;
  animatedEnabled?: boolean;
}


const VOICES = NARRATION_VOICES;

export type { AvailableTokenItem };

const loadDmBackupState = () => {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem('mistwalker_dm_state_backup_v1');
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
};

export default function App() {
  const [renderMode, setRenderMode] = useState<'2d' | '3d'>(() => getInitialRenderMode('dm'));
  const handleRenderModeChange = useCallback((mode: '2d' | '3d') => {
    persistRenderMode('dm', mode);
    setRenderMode(mode);
  }, []);
  const [scene3d, setScene3d] = useState<any>(undefined);
  const initialDmBackupRef = useRef(loadDmBackupState());
  const initialDmBackup = initialDmBackupRef.current;

  // Detect whether a previous unsaved scene or crash recovery session exists
  const [unsavedSceneBackup, setUnsavedSceneBackup] = useState<any>(() => {
    if (typeof window === 'undefined') return null;
    const backup = loadDmBackupState();
    if (!backup) return null;
    const hasContent = Boolean(backup.imageFile || backup.activeSceneInfo?.mapUrl || (backup.tokens && backup.tokens.length > 0));
    if (!hasContent) return null;
    const crashDetected = localStorage.getItem('mistwalker_crash_detected') === 'true';
    const isUnsaved = backup.isSaved === false || backup.isSaved === undefined || crashDetected;
    return isUnsaved ? backup : null;
  });

  const [unsavedSceneBackupWasCrash, setUnsavedSceneBackupWasCrash] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return localStorage.getItem('mistwalker_crash_detected') === 'true';
  });

  const isSceneSavedRef = useRef<boolean>(true);

  const socketRef = useRef<any>(null);
  const [socketInstance, setSocketInstance] = useState<any>(null);

  const [isReadingFile, setIsReadingFile] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [activeMapId, setActiveMapId] = useState<'DM1'|'DM2'|'DM3'>('DM1');
  const [liveMapId, setLiveMapId] = useState<'DM1'|'DM2'|'DM3'>('DM1');
  const activeMapIdRef = useRef<'DM1'|'DM2'|'DM3'>('DM1');
  const liveMapIdRef = useRef<'DM1'|'DM2'|'DM3'>('DM1');
  const isSwitchingMapSlotRef = useRef<boolean>(false);
  const lastSlotSwitchTimeRef = useRef<number>(0);
  const mapsDataRef = useRef<Record<string, any>>({
    DM1: null,
    DM2: null,
    DM3: null
  });
  const hasRestoredInitialSessionRef = useRef<boolean>(true);

  // MistWalker always loads directly onto the Home Screen Hub on app launch/refresh (imageFile = null)
  const [imageFile, setImageFile] = useState<string | null>(null);
  const [mapType, setMapType] = useState<'image' | 'video'>('image');

  // Universal Undo/Redo Reactive State
  const [canUndoState, setCanUndoState] = useState<boolean>(false);
  const [canRedoState, setCanRedoState] = useState<boolean>(false);

  useEffect(() => {
    const unsub = undoRedo.subscribe(() => {
      setCanUndoState(undoRedo.canUndo());
      setCanRedoState(undoRedo.canRedo());
    });
    return () => unsub();
  }, []);

  const effectiveDmImageUrl = useMemo(() => {
    if (mapType !== 'image' || !imageFile) return '';
    return getOptimizedBattlemapUrl(imageFile, { preserveExactDimensions: true });
  }, [mapType, imageFile]);

  const [imgWithCors, statusWithCors] = useImage(effectiveDmImageUrl, 'anonymous');
  const [imgNoCors, statusNoCors] = useImage(statusWithCors === 'failed' && mapType === 'image' ? (imageFile || '') : '');
  const image = statusWithCors === 'loaded' ? imgWithCors : (statusNoCors === 'loaded' ? imgNoCors : (imgWithCors || imgNoCors));
  const imageStatus = statusWithCors === 'loaded' ? 'loaded' : (statusNoCors === 'loaded' ? 'loaded' : (statusWithCors === 'failed' && statusNoCors === 'failed' ? 'failed' : 'loading'));

  const [mapLoadingState, setMapLoadingState] = useState<MapLoadingState>({
    isLoading: false,
    sceneTitle: '',
    campaignTitle: '',
    phase: 'resolving',
    slotName: 'DM1'
  });

  const broadcastState = useCallback((_force?: boolean) => {
    if (socketRef.current?.connected && imageFile && (activeMapIdRef.current === liveMapIdRef.current)) {
      socketRef.current.emit('SYNC_IMAGE', imageFile);
    }
  }, [imageFile]);
  const [isFirebaseConnected, setIsFirebaseConnected] = useState<boolean>(getIsFirebaseConnected());

  useEffect(() => {
    const unsub = subscribeToConnectionState((connected) => {
      setIsFirebaseConnected(connected);
    });
    // Defer audio SFX preloading so initial login doesn't fire 20+ concurrent HTTP requests
    const preloadTimer = setTimeout(() => {
      soundCatalog.preloadCommonSounds();
    }, 10000);
    return () => {
      clearTimeout(preloadTimer);
      unsub();
    };
  }, []);
  const [fireballImg] = useImage('https://cdn.pixabay.com/animation/2024/06/15/20/34/20-34-39-5_512.gif', 'anonymous');
  const [spiritImg] = useImage('https://img1.wsimg.com/isteam/ip/ae0194f8-656a-49f5-ac8e-6a453300a6df/spiritgaurdians.png/:/rs=w:1440,h:1440', 'anonymous');
  const [fireboltImg] = useImage('https://i.ibb.co/R44ks2yJ/firebolt-ezgif-com-optimize.gif', 'anonymous');
  const [beaconImg] = useImage('https://img1.wsimg.com/isteam/ip/ae0194f8-656a-49f5-ac8e-6a453300a6df/beaconofhope.png/:/rs=w:1440,h:1440', 'anonymous');
  const [poisonImg] = useImage('https://img1.wsimg.com/isteam/ip/ae0194f8-656a-49f5-ac8e-6a453300a6df/poison%20cloud.png/:/rs=w:1440,h:1440', 'anonymous');
  const [darknessImg] = useImage('https://img1.wsimg.com/isteam/ip/ae0194f8-656a-49f5-ac8e-6a453300a6df/darkness.png/:/rs=w:1440,h:1440', 'anonymous');
  const [fogImg] = useImage('https://img1.wsimg.com/isteam/ip/ae0194f8-656a-49f5-ac8e-6a453300a6df/fog%20cloud.png/:/rs=w:1440,h:1440', 'anonymous');
  const [coneOfColdImg] = useImage('https://img1.wsimg.com/isteam/ip/ae0194f8-656a-49f5-ac8e-6a453300a6df/blob-5d541df.png/:/rs=w:1440,h:1440', 'anonymous');
  const [eldritchBlastImg] = useImage('https://img1.wsimg.com/isteam/ip/ae0194f8-656a-49f5-ac8e-6a453300a6df/eldrichblast.png/:/rs=w:1440,h:1440', 'anonymous');
  
  const videoElement = useMemo(() => {
    if (mapType !== 'video' || !imageFile) return null;
    console.log('[Video] Initializing video element with source:', imageFile);
    const video = document.createElement('video');
    // Only set crossOrigin on remote external HTTP/HTTPS origins to avoid CORS failures on blob: or local URLs
    if (typeof imageFile === 'string' && imageFile.startsWith('http') && !imageFile.startsWith(window.location.origin)) {
      video.crossOrigin = 'anonymous';
    }
    video.muted = true;
    video.defaultMuted = true;
    video.loop = true;
    video.autoplay = true;
    video.playsInline = true;
    video.setAttribute('muted', '');
    video.setAttribute('playsinline', '');
    video.setAttribute('webkit-playsinline', 'true');
    video.src = imageFile;
    video.load();
    video.onerror = (err) => {
      console.warn('[Video] Video element failed to load source:', err);
      if (video.crossOrigin) {
        // Retry without crossOrigin
        video.removeAttribute('crossorigin');
        video.src = imageFile;
        video.load();
      }
    };
    return video;
  }, [imageFile, mapType]);

  useEffect(() => {
    if (!videoElement) return;

    const playVideo = async () => {
      try {
        await videoElement.play();
        console.log('[Video] Playing successfully');
      } catch (err: any) {
        if (err.name !== 'AbortError') {
          console.warn("[Video] Play failed:", err);
        }
      }
    };

    playVideo();

    const handleCanPlay = () => {
      playVideo();
    };
    videoElement.addEventListener('canplay', handleCanPlay);
    videoElement.addEventListener('loadeddata', handleCanPlay);

    return () => {
      videoElement.removeEventListener('canplay', handleCanPlay);
      videoElement.removeEventListener('loadeddata', handleCanPlay);
      try {
        videoElement.pause();
        videoElement.src = '';
      } catch {
        // ignore
      }
    };
  }, [videoElement]);

  const [videoSize, setVideoSize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    if (videoElement) {
      const handleLoadedMetadata = () => {
        const width = videoElement.videoWidth || 0;
        const height = videoElement.videoHeight || 0;
        if (width > 0 && height > 0) {
          console.log('[Video] Metadata loaded:', width, 'x', height);
          setVideoSize({ width, height });
        }
      };

      if (videoElement.readyState >= 1) {
        handleLoadedMetadata();
      } else {
        videoElement.addEventListener('loadedmetadata', handleLoadedMetadata);
        videoElement.addEventListener('canplay', handleLoadedMetadata);
      }
      
      return () => {
        videoElement.removeEventListener('loadedmetadata', handleLoadedMetadata);
        videoElement.removeEventListener('canplay', handleLoadedMetadata);
      };
    }
  }, [videoElement]);

  // Animation frame for video updates
  const dmVideoLayerRef = useRef<any>(null);
  const playerVideoLayerRef = useRef<any>(null);

  useEffect(() => {
    if (videoElement) {
      let animId: number;
      let lastDraw = 0;
      const update = (now: number) => {
        if (!document.hidden && !videoElement.paused && !videoElement.ended && now - lastDraw >= 32) {
          lastDraw = now;
          if (dmVideoLayerRef.current) {
            dmVideoLayerRef.current.batchDraw();
          }
          if (playerVideoLayerRef.current) {
            playerVideoLayerRef.current.batchDraw();
          }
        }
        animId = requestAnimationFrame(update);
      };
      animId = requestAnimationFrame(update);
      return () => cancelAnimationFrame(animId);
    }
  }, [videoElement]);

  const [reveals, setReveals] = useState<RevealPoint[]>([]);
  const [polygonReveals, setPolygonReveals] = useState<number[][]>([]);
  const [currentPolygonPoints, setCurrentPolygonPoints] = useState<number[]>([]);
  const [fogResetKey, setFogResetKey] = useState<number>(0);
  const [tokens, setTokens] = useState<Token[]>([]);
  const [selectedToken, setSelectedToken] = useState<any>(null);
  const [brushSize, setBrushSize] = useState(50);
  const [isFogVisible, setIsFogVisible] = useState<boolean>(true);
  const [tool, setToolState] = useState<string>('pan');

  // Canvas drawing tools that require disabling stage pan drag
  const isCanvasDrawingTool = Boolean(
    tool === 'wall' ||
    tool === 'erase_wall' ||
    tool === 'split_wall' ||
    tool === 'draw' ||
    tool === 'erase' ||
    tool === 'reveal' ||
    tool === 'polygon_reveal' ||
    tool === 'hotspot' ||
    tool === 'zone' ||
    tool === 'polygon_zone' ||
    tool === 'measure' ||
    tool === 'ai-describe' ||
    tool === 'grid_calibrate' ||
    tool === 'token' ||
    tool === 'spell_aim'
  );

  // MistWalker 4.0 Effects Engine State
  const [effects, setEffects] = useState<VttEffectInstance[]>([]);
  const [activeEquippedAsset, setActiveEquippedAsset] = useState<Jb2aAssetDefinition | null>(null);
  const [activeDmMonsterAction, setActiveDmMonsterAction] = useState<MonsterActionItem | null>(null);
  const [dmMultiattackQueue, setDmMultiattackQueue] = useState<{
    actions: MonsterActionItem[];
    currentIndex: number;
    parentName: string;
  } | null>(null);
  const dmMultiattackQueueRef = useRef<{
    actions: MonsterActionItem[];
    currentIndex: number;
    parentName: string;
  } | null>(null);
  useEffect(() => {
    dmMultiattackQueueRef.current = dmMultiattackQueue;
  }, [dmMultiattackQueue]);
  const [isDmAutoRollEnabled, setIsDmAutoRollEnabled] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    return localStorage.getItem('mistwalker_dm_autoroll') !== 'false';
  });
  const [pendingDmCombatRoll, setPendingDmCombatRoll] = useState<PendingCombatRoll | null>(null);
  const [aimOrigin, setAimOrigin] = useState<{ x: number; y: number } | null>(null);
  const [aimCurrent, setAimCurrent] = useState<{ x: number; y: number } | null>(null);
  const handleDmTargetTokenRef = useRef<((targetToken: Token, overrideAction?: MonsterActionItem, skipVisualEffect?: boolean) => void) | null>(null);
  const handleTokenTargetCallback = useCallback((targetToken: Token) => {
    handleDmTargetTokenRef.current?.(targetToken);
  }, []);

  const [isSpacePressed, setIsSpacePressed] = useState<boolean>(false);
  const spacePanActiveRef = useRef<boolean>(false);
  const [isShiftPressed, setIsShiftPressed] = useState<boolean>(false);
  const shiftPanActiveRef = useRef<boolean>(false);
  const isAutoSwitchedFromPanRef = useRef<boolean>(false);
  const isHoveringTokenRef = useRef<boolean>(false);
  const isDraggingTokenRef = useRef<boolean>(false);
  const [isDraggingToken, setIsDraggingToken] = useState<boolean>(false);
  const hoverLeaveTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const lastTokenMoveEmitTimeRef = useRef<number>(0);

  const setTool = useCallback((newToolOrFn: any) => {
    isAutoSwitchedFromPanRef.current = false;
    setToolState(newToolOrFn);
  }, []);

  const handleTokenHoverEnter = useCallback(() => {
    if (isSpacePressed) return;
    if (hoverLeaveTimeoutRef.current) {
      clearTimeout(hoverLeaveTimeoutRef.current);
      hoverLeaveTimeoutRef.current = null;
    }
    isHoveringTokenRef.current = true;
  }, [isSpacePressed]);

  const handleTokenHoverLeave = useCallback(() => {
    isHoveringTokenRef.current = false;
  }, []);

  useEffect(() => {
    return () => {
      if (hoverLeaveTimeoutRef.current) {
        clearTimeout(hoverLeaveTimeoutRef.current);
      }
    };
  }, []);

  // Dynamic Lighting & Walls State
  const [campaignMode, setCampaignMode] = useState<CampaignMode>(() => getInitialCampaignMode());
  const [walls, setWalls] = useState<WallSegment[]>([]);
  const [selectedWallId, setSelectedWallId] = useState<string | null>(null);
  const handleSelectWall = useCallback((id: string | null) => {
    setSelectedWallId(id);
  }, []);
  const [wallDrawStart, setWallDrawStart] = useState<{ x: number; y: number } | null>(null);
  const isInteractingWithAnchorRef = useRef<boolean>(false);
  const [showAnchorPoints, setShowAnchorPoints] = useState<boolean>(true);
  const [wallEraseDragStart, setWallEraseDragStart] = useState<{ x: number; y: number } | null>(null);
  const [wallEraseDragCurrent, setWallEraseDragCurrent] = useState<{ x: number; y: number } | null>(null);
  const [activeWallType, setActiveWallType] = useState<WallType>('normal');
  const [activeDoorState, setActiveDoorState] = useState<DoorState>('closed');
  const [snapToGridWalls, setSnapToGridWalls] = useState<boolean>(false);
  const [visionConfig, setVisionConfig] = useState<VisionConfig>({
    enabled: true,
    explorationMemory: true,
    darknessOpacity: 1.0,
    dimVisionOpacity: 0.5,
    ambientLight: false,
    dmPreviewMode: false,
    showDoorBadges: false,
    visionMode: 'shared',
    lightLevel: 'darkness'
  });
  const [selectedTokenIds, setSelectedTokenIds] = useState<string[]>([]);
  const selectedTokenIdsRef = useRef<string[]>([]);
  selectedTokenIdsRef.current = selectedTokenIds;
  const tokensRef = useRef<Token[]>([]);
  tokensRef.current = tokens;
  const [editingTokenNameId, setEditingTokenNameId] = useState<string | null>(null);
  const [editingTokenNameText, setEditingTokenNameText] = useState<string>('');

  const [selectionBox, setSelectionBox] = useState<{
    startX: number;
    startY: number;
    currentX: number;
    currentY: number;
    active: boolean;
  } | null>(null);
  const selectionBoxRef = useRef<{
    startX: number;
    startY: number;
    currentX: number;
    currentY: number;
    active: boolean;
  } | null>(null);
  selectionBoxRef.current = selectionBox;
  const dragStartPositionsRef = useRef<Record<string, { x: number; y: number }>>({});
  const [activeMenu, setActiveMenu] = useState<'instant' | 'persistent' | 'aura' | 'tokens' | 'conditions' | 'combat' | 'dice' | 'music' | 'grid' | null>(null);
  
  // AI States
  const [aiDescribeRect, setAiDescribeRect] = useState<{x: number, y: number, w: number, h: number} | null>(null);
  const [isAiDescribing, setIsAiDescribing] = useState(false);
  const [aiDescribeResult, setAiDescribeResult] = useState<string | null>(null);
  const [aiDescribeError, setAiDescribeError] = useState<string | null>(null);
  const [isAiDescribingLoading, setIsAiDescribingLoading] = useState(false);

  const {
    gridSize,
    setGridSize,
    gridOffsetX,
    setGridOffsetX,
    gridOffsetY,
    setGridOffsetY,
    gridOffsetRef,
    gridVisible,
    setGridVisible,
    gridOpacity,
    setGridOpacity,
    gridCalibrateRect,
    setGridCalibrateRect,
    isCalibratingGrid,
    setIsCalibratingGrid,
    calibrateSquareRatio,
    setCalibrateSquareRatio,
    startGridCalibration,
    updateGridCalibration,
    finishGridCalibration,
  } = useTacticalGrid();

  const [auraColor, setAuraColor] = useState<string>('rgba(59, 130, 246, 0.4)');
  const [measureStart, setMeasureStart] = useState<{ x: number, y: number } | null>(null);
  const [measureEnd, setMeasureEnd] = useState<{ x: number, y: number } | null>(null);
  const [measureType, setMeasureType] = useState<'line' | 'square' | 'cone' | 'rectangle' | 'circle'>('line');
  const [isMeasuring, setIsMeasuring] = useState(false);
  const [effectContextMenu, setEffectContextMenu] = useState<{
    data: ContextMenuData;
    position: { x: number; y: number };
  } | null>(null);
  const [stageScale, setStageScale] = useState<number>(1);
  const stageScaleRef = useRef<number>(1);
  useEffect(() => {
    stageScaleRef.current = stageScale;
  }, [stageScale]);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

  const [stagePos, setStagePos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const stagePosRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  useEffect(() => {
    stagePosRef.current = stagePos;
  }, [stagePos]);
  const stageDragRafIdRef = useRef<number | null>(null);
  const wheelRafIdRef = useRef<number | null>(null);
  const lastMouseMoveTsRef = useRef<number>(0);
  const pendingWheelStateRef = useRef<{ scale: number; pos: { x: number; y: number } } | null>(null);
  const [mapRotation, setMapRotation] = useState<number>(0);


  const [sidebarMode, setSidebarMode] = useState<'user' | 'ai'>('user');
  const [menuAnchor, setMenuAnchor] = useState({ top: 0, bottom: 0 });
  const [customTokens, setCustomTokens] = useState<{ id?: string; name: string; url: string; size: number }[]>([]);
  const [uploadedMaps, setUploadedMaps] = useState<UploadedAsset[]>([]);
  const [isUploadingToken, setIsUploadingToken] = useState(false);
  const [selectedUploadSize, setSelectedUploadSize] = useState(1);
  const tokenFileInputRef = useRef<HTMLInputElement>(null);
  const mapFileInputRef = useRef<HTMLInputElement>(null);
  const relinkMapFileInputRef = useRef<HTMLInputElement>(null);
  const [showCinematicMapGenerator, setShowCinematicMapGenerator] = useState(false);
  const [showApiKeyModal, setShowApiKeyModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [settingsInitialTab, setSettingsInitialTab] = useState<'cobalt' | 'ai' | 'danger'>('cobalt');
  const [hasApiKey, setHasApiKey] = useState(false);

  useEffect(() => {
    checkApiKeyStatus().then(status => {
      setHasApiKey(status.hasKey);
    });
  }, []);
  const [showDndChatbot, setShowDndChatbot] = useState(false);
  const [showCampaignBuilder, setShowCampaignBuilder] = useState(false);

  // Interactive DM Tutorial State
  const [activeTutorialTrackId, setActiveTutorialTrackId] = useState<TutorialTrackId | null>(null);
  const [activeTutorialStepIndex, setActiveTutorialStepIndex] = useState<number>(0);
  const [isTutorialMinimized, setIsTutorialMinimized] = useState<boolean>(false);
  const [tutorialCampaignId, setTutorialCampaignId] = useState<string | null>(null);
  const [tutorialPdfUploadSignal, setTutorialPdfUploadSignal] = useState<number>(0);
  const [completedTutorialTracks, setCompletedTutorialTracks] = useState<TutorialTrackId[]>(() => {
    try {
      const saved = localStorage.getItem('mistwalker_tutorial_progress_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return [];
  });

  const handleStartTutorialTrack = (trackId: TutorialTrackId) => {
    setActiveTutorialTrackId(trackId);
    setActiveTutorialStepIndex(0);
    setIsTutorialMinimized(false);
  };

  const handleCompleteTutorialTrack = (trackId: TutorialTrackId) => {
    setCompletedTutorialTracks((prev) => {
      if (prev.includes(trackId)) return prev;
      const next = [...prev, trackId];
      try {
        localStorage.setItem('mistwalker_tutorial_progress_v1', JSON.stringify(next));
      } catch {}
      return next;
    });
    const track = getTutorialTrackById(trackId);
    if (track) {
      toast.success(`Completed Tutorial Track ${track.order}: ${track.title}!`);
    }
  };

  const handleResetTutorialProgress = () => {
    setCompletedTutorialTracks([]);
    try {
      localStorage.removeItem('mistwalker_tutorial_progress_v1');
    } catch {}
    toast.info('Tutorial progress reset.');
  };
  const [campaignBuilderInitialTab, setCampaignBuilderInitialTab] = useState<'campaigns' | 'arena'>('campaigns');
  const [showDmArenaPreview, setShowDmArenaPreview] = useState(false);
  const [showSaveToCampaignModal, setShowSaveToCampaignModal] = useState(false);
  const [showLoadCampaignModal, setShowLoadCampaignModal] = useState(false);
  const [showMonsterCompendium, setShowMonsterCompendium] = useState(false);
  const [compendiumInitialSearch, setCompendiumInitialSearch] = useState<string>('');
  const [compendiumMonsters, setCompendiumMonsters] = useState<Monster[]>(DEFAULT_MONSTERS);

  useEffect(() => {
    let active = true;
    loadExtendedMonsters().then((allDefaults) => {
      if (!active) return;
      setCompendiumMonsters(prev => {
        const existingIds = new Set(prev.map(m => m.monsterId).filter(Boolean));
        const existingNames = new Set(prev.map(m => (m.name || '').trim().toLowerCase()).filter(Boolean));
        const additions = allDefaults.filter(m => {
          const nameKey = (m.name || '').trim().toLowerCase();
          return !(m.monsterId && existingIds.has(m.monsterId)) && !(nameKey && existingNames.has(nameKey));
        });
        return additions.length > 0 ? [...prev, ...additions] : prev;
      });
    });
    return () => { active = false; };
  }, []);

  const [showCharacterCompendium, setShowCharacterCompendium] = useState(false);
  const [showDdbModal, setShowDdbModal] = useState(false);
  const [characterCompendiumInitialSearch, setCharacterCompendiumInitialSearch] = useState<string>('');
  const [compendiumCharacters, setCompendiumCharacters] = useState<Character[]>(DEFAULT_CHARACTERS);

  const [showAlliesCompendium, setShowAlliesCompendium] = useState(false);
  const [alliesCompendiumInitialSearch, setAlliesCompendiumInitialSearch] = useState<string>('');
  const [compendiumAllies, setCompendiumAllies] = useState<Ally[]>(DEFAULT_ALLIES);



  const [isBugReportModalOpen, setIsBugReportModalOpen] = useState<boolean>(false);
  const [isBugManagerModalOpen, setIsBugManagerModalOpen] = useState<boolean>(false);

  useEffect(() => {
    const unsub = subscribeToCharacters((remoteChars) => {
      const remoteList = Array.isArray(remoteChars) ? remoteChars : [];
      const updatedList = remoteList
        .filter((c) => {
          const nm = (c.name || '').trim().toLowerCase();
          const isEmptyStub = (!nm || nm === 'unnamed hero') && !c.hp && !c.maxHp && !c.ac && !c.classLevel;
          return !isEmptyStub;
        })
        .map(c => {
          // Live ForgeBeyond characters are already fully computed from payloadJson;
          // treat them as the live single source of truth (never overwrite with stale DEFAULT_CHARACTERS).
          if ((c as any).isForgeBeyondSynced) {
            const campInfo = resolveCharacterCampaign(c);
            return {
              ...c,
              ddbCampaignId: c.ddbCampaignId || campInfo.campaignId,
              ddbCampaignTitle: c.ddbCampaignTitle || campInfo.campaignTitle,
              avatarUrl: getCharacterTokenUrl(c.name, c.avatarUrl)
            } as Character;
          }
          const matchedDef = DEFAULT_CHARACTERS.find(
            def => def.id === c.id || def.name.toLowerCase() === (c.name || '').toLowerCase()
          );
          const mergedBase: any = matchedDef ? { ...matchedDef } : {};
          for (const [k, v] of Object.entries(c)) {
            if (v !== undefined && v !== null && v !== '') {
              if (Array.isArray(v) && v.length === 0 && Array.isArray(mergedBase[k]) && mergedBase[k].length > 0) {
                continue;
              }
              mergedBase[k] = v;
            }
          }
          const campInfo = resolveCharacterCampaign(mergedBase);
          return {
            ...mergedBase,
            ddbCampaignId: mergedBase.ddbCampaignId || campInfo.campaignId,
            ddbCampaignTitle: mergedBase.ddbCampaignTitle || campInfo.campaignTitle,
            avatarUrl: getCharacterTokenUrl(mergedBase.name, mergedBase.avatarUrl)
          } as Character;
        });
      const combined = [...updatedList];
      for (const def of DEFAULT_CHARACTERS) {
        if (!combined.some(c => c.id === def.id || c.name.toLowerCase() === def.name.toLowerCase())) {
          const defCamp = resolveCharacterCampaign(def);
          combined.push({
            ...def,
            ddbCampaignId: def.ddbCampaignId || defCamp.campaignId,
            ddbCampaignTitle: def.ddbCampaignTitle || defCamp.campaignTitle
          });
        }
      }
      setCompendiumCharacters(combined);

      // Mirror live ForgeBeyond sheet stats (HP, Max HP, Temp HP, AC, Size) onto active board tokens
      const fbChars = combined.filter(c => (c as any).isForgeBeyondSynced);
      if (fbChars.length > 0) {
        setTokens(prev => {
          let changed = false;
          const next = prev.map(t => {
            const lowerTokName = (t.name || '').toLowerCase();
            // Do not overwrite AC/size while Wild Shaped into a beast form
            const isWildShaped = /\((giant eagle|reef shark|octopus|dire wolf|brown bear|saber|giant|polar bear)\)/i.test(t.name || '');
            const fbMatch = fbChars.find(fc => {
              const fbId = String((fc as any).forgeBeyondId || '');
              const fcName = (fc.name || '').toLowerCase();
              return (
                (t as any).characterId === fc.id ||
                (fbId && (t as any).forgeBeyondId === fbId) ||
                lowerTokName === fcName ||
                (fcName.includes('rumble') && (lowerTokName === 'rum' || lowerTokName.includes('rumble')))
              );
            });
            if (!fbMatch) return t;
            const nextHp = fbMatch.hp;
            const nextMaxHp = fbMatch.maxHp;
            const nextTempHp = fbMatch.tempHp || 0;
            const nextAc = isWildShaped ? t.ac : fbMatch.ac;
            const nextSize = isWildShaped ? t.size : (fbMatch.tokenSize || t.size || 1);
            if (
              t.hp === nextHp &&
              t.currentHp === nextHp &&
              t.maxHp === nextMaxHp &&
              (t.tempHp || 0) === nextTempHp &&
              t.ac === nextAc &&
              t.size === nextSize &&
              (t as any).characterId === fbMatch.id
            ) {
              return t;
            }
            changed = true;
            return {
              ...t,
              hp: nextHp,
              currentHp: nextHp,
              maxHp: nextMaxHp,
              tempHp: nextTempHp,
              ac: nextAc,
              size: nextSize,
              characterId: fbMatch.id,
              forgeBeyondId: (fbMatch as any).forgeBeyondId
            };
          });
          return changed ? next : prev;
        });
      }
    });
    return () => unsub();
  }, []);

  // Auto-sync D&D Beyond party health on initial load and persist to Firestore
  useEffect(() => {
    fetch('/api/ddb/campaigns/sync-status')
      .then(res => res.json())
      .then(data => {
        const chars = data?.status?.cachedCharacters;
        if (Array.isArray(chars) && chars.length > 0) {
          console.log(`[D&D Beyond] Syncing ${chars.length} campaign characters on initial load.`);
          setCompendiumCharacters(prev => {
            const next = [...prev];
            const toSave: Character[] = [];

            chars.forEach((d: any) => {
              const dId = String(d.id);
              const dName = (d.name || '').trim();
              const existingIdx = next.findIndex(c =>
                isDdbMatch(c.name, c.id, (c as any).ddbCharacterId, dId, dName)
              );
              const resolvedCamp = resolveCharacterCampaign({
                ddbCharacterId: dId,
                ddbCampaignId: d.campaignId,
                ddbCampaignTitle: d.campaignTitle,
                name: dName
              });

              if (existingIdx >= 0) {
                const existing = next[existingIdx];
                const updated: Character = {
                  ...existing,
                  ddbCharacterId: dId,
                  ddbCampaignId: d.campaignId || existing.ddbCampaignId || resolvedCamp.campaignId,
                  ddbCampaignTitle: (d.campaignTitle && d.campaignTitle !== 'My Campaigns' ? d.campaignTitle : undefined) || existing.ddbCampaignTitle || resolvedCamp.campaignTitle,
                  playerName: d.playerName || existing.playerName,
                  hp: d.currentHp,
                  maxHp: d.maxHp,
                  tempHp: d.tempHp || 0,
                  ac: d.ac || existing.ac || 10,
                  senses: d.senses || existing.senses,
                  visionRadius: typeof d.visionRadius === 'number' ? d.visionRadius : existing.visionRadius,
                  avatarUrl: existing.avatarUrl || d.avatarUrl || getCharacterTokenUrl(dName),
                  updatedAt: Date.now()
                };
                next[existingIdx] = updated;
                toSave.push(updated);
              } else {
                const newChar: Character = {
                  id: `char_ddb_${dId}`,
                  ddbCharacterId: dId,
                  ddbCampaignId: resolvedCamp.campaignId,
                  ddbCampaignTitle: resolvedCamp.campaignTitle,
                  playerName: d.playerName || 'Player',
                  name: d.name,
                  race: d.race || 'Humanoid',
                  classLevel: d.classLevel || 'Level 1',
                  alignment: 'Neutral',
                  avatarUrl: d.avatarUrl || getCharacterTokenUrl(dName),
                  ac: d.ac || 10,
                  hp: d.currentHp,
                  maxHp: d.maxHp,
                  tempHp: d.tempHp || 0,
                  speed: d.speed || '30 ft.',
                  senses: d.senses || undefined,
                  visionRadius: typeof d.visionRadius === 'number' ? d.visionRadius : undefined,
                  stats: d.stats || { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
                  features: [],
                  spells: [],
                  notes: `Imported from D&D Beyond Campaign "${resolvedCamp.campaignTitle}" (Player: ${d.playerName || 'Player'}). Direct URL: ${d.readonlyUrl || ''}`,
                  createdAt: Date.now(),
                  updatedAt: Date.now()
                };
                next.push(newChar);
                toSave.push(newChar);
              }
            });

            toSave.forEach(char => {
              saveCharacter(char).catch(err =>
                console.warn('[D&D Beyond Auto-Sync] Failed to persist character:', char.name, err)
              );
            });

            return next;
          });

          setTokens(prev => {
            let changed = false;
            const next = prev.map(t => {
              const match = chars.find((d: any) =>
                isDdbMatch(t.name, (t as any).characterId || t.id, (t as any).ddbCharacterId, String(d.id), (d.name || '').trim())
              );
              if (match) {
                changed = true;
                return {
                  ...t,
                  ddbCharacterId: String(match.id),
                  hp: match.currentHp,
                  currentHp: match.currentHp,
                  maxHp: match.maxHp,
                  tempHp: match.tempHp || 0,
                  ac: match.ac || t.ac
                };
              }
              return t;
            });

            if (changed) {
              const currentMap = activeMapIdRef.current;
              if (mapsDataRef.current[currentMap]) {
                mapsDataRef.current[currentMap].tokens = next;
              }
              if (socketRef.current?.connected && (currentMap === liveMapIdRef.current)) {
                socketRef.current.emit('SYNC_TOKENS', next);
              }
            }
            return next;
          });
        }
      })
      .catch(() => {});
  }, []);

  const handleOpenCharacterCompendium = useCallback((initialSearch?: string) => {
    if (initialSearch) {
      setCharacterCompendiumInitialSearch(initialSearch);
    } else {
      setCharacterCompendiumInitialSearch('');
    }
    setShowCharacterCompendium(true);
  }, []);

  const handleSpawnCharacterToken = useCallback((tokenData: {
    name: string;
    avatarUrl: string;
    hp: number;
    ac: number;
    size: number;
  }) => {
    const newToken: Token = {
      id: `token_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      name: tokenData.name,
      url: getCharacterTokenUrl(tokenData.name, tokenData.avatarUrl),
      x: 300 + Math.floor(Math.random() * 80),
      y: 300 + Math.floor(Math.random() * 80),
      size: tokenData.size || 1,
      hp: tokenData.hp,
      maxHp: tokenData.hp,
      ac: tokenData.ac,
      isPlayer: true
    };
    setTokens(prev => [...prev, newToken]);
  }, [setTokens]);

  // Real-time synchronization with Monster Compendium
  useEffect(() => {
    const unsub = subscribeToMonsters((remoteMonsters) => {
      let deletedSet = new Set<string>();
      try {
        const stored = localStorage.getItem('vtt_deleted_monster_ids');
        if (stored) {
          const parsed: string[] = JSON.parse(stored);
          deletedSet = new Set(parsed.filter(id => id !== 'monster_rosintar' && !id.toLowerCase().includes('rosintar')));
        }
      } catch (e) {}

      const remoteList = Array.isArray(remoteMonsters) ? remoteMonsters : [];
      // Clean up any stale/orphaned ephemeral server upload tokens stored in Firestore
      // and automatically render & save permanent tokens for monsters lacking a default token
      const sanitizedRemoteList = remoteList.map(m => {
        if (needsMonsterTokenRender(m)) {
          const defMatch = findDefaultCompendiumMonster(m.name);
          if (defMatch?.avatarUrl && !needsMonsterTokenRender(defMatch)) {
            const healed = { ...m, avatarUrl: defMatch.avatarUrl, size: defMatch.size || m.size };
            ensureMonsterTokenRenderedAndSaved(m).catch(() => {});
            return healed;
          } else {
            // No default token exists -> render one and save it to Firestore
            ensureMonsterTokenRenderedAndSaved(m, (saved) => {
              setCompendiumMonsters(prev =>
                prev.map(item =>
                  item.monsterId === saved.monsterId || item.name.toLowerCase() === saved.name.toLowerCase()
                    ? { ...item, avatarUrl: saved.avatarUrl }
                    : item
                )
              );
            }).catch(() => {});
          }
        }
        return m;
      });
      const combined = [...sanitizedRemoteList];

      for (const def of DEFAULT_MONSTERS) {
        if (!combined.some(m => m.monsterId === def.monsterId || m.name.toLowerCase() === def.name.toLowerCase())) {
          combined.push(def);
        }
      }

      const finalFiltered = combined.filter(m => {
        if (m.name.toLowerCase() === 'rosintar' || m.monsterId === 'monster_rosintar') {
          return true;
        }
        return !deletedSet.has(m.monsterId);
      });

      setCompendiumMonsters(finalFiltered);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    const unsub = subscribeToAllies((remoteAllies) => {
      const remoteList = Array.isArray(remoteAllies) ? remoteAllies : [];
      const remoteIds = new Set(remoteList.map(a => a.allyId));
      const combined = [
        ...remoteList,
        ...DEFAULT_ALLIES.filter(a => !remoteIds.has(a.allyId))
      ];
      setCompendiumAllies(combined);
    });
    return () => unsub();
  }, []);

  const handleOpenMonsterCompendium = useCallback((initialSearch?: string) => {
    if (initialSearch) {
      setCompendiumInitialSearch(initialSearch);
    } else {
      setCompendiumInitialSearch('');
    }
    setShowMonsterCompendium(true);
  }, []);

  const handleOpenAlliesCompendium = useCallback((initialSearch?: string) => {
    if (initialSearch) {
      setAlliesCompendiumInitialSearch(initialSearch);
    } else {
      setAlliesCompendiumInitialSearch('');
    }
    setShowAlliesCompendium(true);
  }, []);



  // Universal VTT (.dd2vtt / .uvtt) Importer: extracts map image, grid, walls, doors & lights
  const handleUniversalVttImport = useCallback(async (file: File) => {
    setIsReadingFile(true);
    setUploadError(null);
    toast.info(`Parsing Universal VTT map: ${file.name}...`);
    try {
      const parsed = await parseUniversalVtt(file);
      console.log(`[UVTT] Successfully parsed ${file.name}:`, parsed.metadata);

      // Instant local preview for immediate visual feedback
      const localPreviewUrl = URL.createObjectURL(parsed.imageFile);
      setUnsavedSceneBackup(null);
      setUnsavedSceneBackupWasCrash(false);
      isSceneSavedRef.current = false;
      setMapType('image');
      setImageFile(localPreviewUrl);
      setReveals([]);
      setStageScale(1);
      setStagePos({ x: 0, y: 0 });
      setActiveSceneInfo(null);

      // Apply Grid Size
      setGridSize(parsed.gridSize);
      setGridVisible(true);

      // Apply Walls and Doors
      setWalls(parsed.walls);
      setSelectedWallId(null);
      setWallDrawStart(null);

      // Apply Lights / Torches
      if (parsed.animatedFeatures.length > 0) {
        setBoardAnimatedFeatures(parsed.animatedFeatures);
        setBoardAnimatedEnabled(true);
      }

      // Automatically enable dynamic lighting so player line of sight and wall shadows work immediately
      setVisionConfig(prev => ({
        ...prev,
        enabled: true,
        ambientLight: false
      }));

      // Upload extracted map image file to Firebase for cloud persistence and player view sync
      try {
        const asset = await uploadAndRegisterAsset(parsed.imageFile, 'map', {
          customName: parsed.imageFile.name
        });
        if (asset.url && !asset.url.startsWith('local:')) {
          setImageFile(asset.url);
        }
        lastSlotSwitchTimeRef.current = Date.now();
        if (mapsDataRef.current[activeMapId]) {
          mapsDataRef.current[activeMapId].imageFile = asset.url || localPreviewUrl;
          mapsDataRef.current[activeMapId].gridSize = parsed.gridSize;
        }
      } catch (uploadErr) {
        console.warn('[UVTT] Notice during Firebase cloud registration:', uploadErr);
      }

      toast.success(
        `Universal VTT Map Loaded! ${parsed.gridCols}×${parsed.gridRows} grid (${parsed.gridSize}px), ${parsed.metadata.wallCount} walls, ${parsed.metadata.doorCount} doors, and ${parsed.metadata.lightCount} lights applied!`,
        { duration: 6000 }
      );
    } catch (err: any) {
      console.error('[UVTT] Error importing Universal VTT map:', err);
      setUploadError(err.message || 'Failed to import Universal VTT file');
      toast.error(err.message || 'Failed to import Universal VTT file');
    } finally {
      setIsReadingFile(false);
      if (mapFileInputRef.current) mapFileInputRef.current.value = '';
    }
  }, [activeMapId]);

  // Handler for loaded pre-parsed Community Repository Universal VTT maps
  const handleLoadParsedCommunityMap = useCallback(async (parsed: any, meta: any) => {
    setIsReadingFile(true);
    setUploadError(null);
    toast.info(`Configuring "${meta.name}" onto canvas...`);
    try {
      const localPreviewUrl = URL.createObjectURL(parsed.imageFile);
      setUnsavedSceneBackup(null);
      setUnsavedSceneBackupWasCrash(false);
      isSceneSavedRef.current = false;
      setMapType('image');
      setImageFile(localPreviewUrl);
      setReveals([]);
      setStageScale(1);
      setStagePos({ x: 0, y: 0 });
      setActiveSceneInfo(null);

      // Apply Grid Size
      setGridSize(parsed.gridSize);
      setGridVisible(true);

      // Apply Walls and Doors
      setWalls(parsed.walls);
      setSelectedWallId(null);
      setWallDrawStart(null);

      // Apply Lights / Torches
      if (parsed.animatedFeatures && parsed.animatedFeatures.length > 0) {
        setBoardAnimatedFeatures(parsed.animatedFeatures);
        setBoardAnimatedEnabled(true);
      }

      // Dynamic lighting
      setVisionConfig(prev => ({
        ...prev,
        enabled: true,
        ambientLight: false
      }));

      // Upload extracted map image file to Firebase for cloud persistence and player view sync
      try {
        const asset = await uploadAndRegisterAsset(parsed.imageFile, 'map', {
          customName: meta.name
        });
        if (asset.url && !asset.url.startsWith('local:')) {
          setImageFile(asset.url);
        }
        lastSlotSwitchTimeRef.current = Date.now();
        if (mapsDataRef.current[activeMapId]) {
          mapsDataRef.current[activeMapId].imageFile = asset.url || localPreviewUrl;
          mapsDataRef.current[activeMapId].gridSize = parsed.gridSize;
        }
      } catch (uploadErr) {
        console.warn('[Community VTT] Notice during Firebase cloud registration:', uploadErr);
      }

      toast.success(
        `Loaded "${meta.name}"! ${parsed.gridCols}×${parsed.gridRows} grid (${parsed.gridSize}px), ${parsed.metadata.wallCount} walls, ${parsed.metadata.doorCount} doors, and ${parsed.metadata.lightCount} lights applied!`,
        { duration: 6000 }
      );
    } catch (err: any) {
      console.error('[Community VTT] Error applying map:', err);
      toast.error(`Failed to apply map: ${err.message || 'Unknown error'}`);
    } finally {
      setIsReadingFile(false);
    }
  }, [activeMapId]);

  // HTML5 Drag and Drop handler for tokens and battlemap files dropped onto the board
  const handleDropOnStage = useCallback((e: React.DragEvent) => {
    e.preventDefault();

    // Check for dropped Universal VTT map files (.dd2vtt / .uvtt)
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const droppedFile = e.dataTransfer.files[0];
      if (isUniversalVttFile(droppedFile)) {
        handleUniversalVttImport(droppedFile);
        return;
      }
    }

    const rawData = e.dataTransfer.getData('application/json');
    if (!rawData) return;
    try {
      const data = JSON.parse(rawData);
      if (!data.name || !data.url) return;

      const stage = stageRef.current;
      if (!stage) return;

      const container = stage.container();
      const containerRect = container ? container.getBoundingClientRect() : { left: 64, top: 0 };
      const mouseX = e.clientX - containerRect.left;
      const mouseY = e.clientY - containerRect.top;

      // Convert screen coordinates to Konva world map coordinates
      const worldX = (mouseX - stagePos.x) / stageScale;
      const worldY = (mouseY - stagePos.y) / stageScale;

      const tokenSizeMultiplier = Number(data.size) || 1;
      const tokenPxSize = tokenSizeMultiplier * gridSize;

      // Center the dropped token directly under the mouse cursor
      const dropX = Math.round(worldX - (tokenPxSize / 2));
      const dropY = Math.round(worldY - (tokenPxSize / 2));

      const isMonster = data.isMonster || data.category === 'monster' || isMonsterToken({ name: data.name, category: data.category });
      const isAlly = data.category === 'ally';

      // Automatically tie AC and HP directly to character sheet!
      const charStats = resolveTokenCharacterStats({ name: data.name }, compendiumCharacters);
      const defMonster = findDefaultMonsterByName(data.name);

      const finalAc = data.ac ?? (charStats.isFromCharacterSheet ? charStats.ac : (defMonster?.ac ?? charStats.ac));
      const finalMaxHp = data.maxHp ?? data.hp ?? (charStats.isFromCharacterSheet ? charStats.maxHp : (defMonster?.hp ?? charStats.maxHp));
      const finalCurrentHp = data.currentHp ?? data.hp ?? (charStats.isFromCharacterSheet ? charStats.currentHp : (defMonster?.hp ?? charStats.currentHp));

      const newToken: Token = {
        id: `token_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        name: data.name,
        url: data.url,
        x: dropX,
        y: dropY,
        size: tokenSizeMultiplier,
        hp: finalCurrentHp,
        maxHp: finalMaxHp,
        currentHp: finalCurrentHp,
        ac: finalAc,
        isPlayer: !isMonster && !isAlly,
        isMonster: isMonster,
        category: isMonster ? 'monster' : (isAlly ? 'ally' : (data.category || 'character')),
        visionEnabled: !isMonster,
        visionRadius: isMonster ? 0 : 60,
        ...(data.allyId ? { allyId: data.allyId } : {})
      };

      setTokens(prev => {
        const next = [...prev, newToken];
        if (mapsDataRef.current[activeMapId]) {
          mapsDataRef.current[activeMapId].tokens = next;
        }
        if (socketRef.current && (activeMapIdRef.current === liveMapIdRef.current)) {
          socketRef.current.emit('ADD_TOKEN', newToken);
          socketRef.current.emit('SYNC_TOKENS', next);
        }
        return next;
      });
      toast.success(`Dropped ${data.name} (${tokenSizeMultiplier}x${tokenSizeMultiplier}) onto map`);
    } catch (err) {
      console.error('Error handling dropped token:', err);
    }
  }, [stagePos, stageScale, gridSize, compendiumCharacters]);

  const {
    campaignsList,
    setCampaignsList,
    lastActiveSession,
    isHydratingScene,
  } = useCampaignSubscriptions();
  const [activeDmNotes, setActiveDmNotes] = useState<string>('');
  const [isQuickSaving, setIsQuickSaving] = useState<boolean>(false);
  const [isQuotaExceeded, setIsQuotaExceeded] = useState(false);
  const [activeSceneInfo, setActiveSceneInfo] = useState<{
    campaignId: string;
    chapterId: string;
    sceneId: string;
    sceneTitle: string;
    mapUrl?: string;
    mapThumbnailUrl?: string;
    mapWidth?: number;
    mapHeight?: number;
    chapterTitle?: string;
    campaignTitle?: string;
  } | null>(() => {
    try {
      const rawMeta = localStorage.getItem('mistwalker_last_active_scene_meta');
      if (rawMeta) {
        const parsed = JSON.parse(rawMeta);
        if (parsed?.sceneId && parsed?.sceneTitle) {
          return {
            campaignId: parsed.campaignId || '',
            chapterId: parsed.chapterId || '',
            sceneId: parsed.sceneId,
            sceneTitle: parsed.sceneTitle,
            mapUrl: parsed.mapUrl,
            mapThumbnailUrl: parsed.mapThumbnailUrl,
            mapWidth: parsed.mapWidth,
            mapHeight: parsed.mapHeight
          };
        }
      }
      const raw = localStorage.getItem('mistwalker_last_active_scene');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.sceneId && parsed?.sceneTitle) {
          return {
            campaignId: parsed.campaignId || '',
            chapterId: parsed.chapterId || '',
            sceneId: parsed.sceneId,
            sceneTitle: parsed.sceneTitle,
            mapUrl: parsed.mapUrl,
            mapThumbnailUrl: parsed.mapThumbnailUrl,
            mapWidth: parsed.mapWidth,
            mapHeight: parsed.mapHeight
          };
        }
      }
    } catch {}
    return null;
  });

  // Connection and Quota state listeners
  useEffect(() => {
    return subscribeToQuotaState((exceeded) => {
      setIsQuotaExceeded(exceeded);
    });
  }, []);
  const [showCombatTracker, setShowCombatTracker] = useState<boolean>(false);
  const [showCriticalHitsModal, setShowCriticalHitsModal] = useState<boolean>(false);

  // DM-Only Interactive Tutorial for Aboard the Osmorton (only shown on Railway stable production)
  const isRailwayStableHost =
    typeof window !== 'undefined' &&
    window.location.hostname.toLowerCase() === 'mistwalker-production.up.railway.app';
  const isOsmortonActive = Boolean(
    activeSceneInfo?.campaignId === 'aboard-the-osmorton' ||
    /osmorton/i.test(activeSceneInfo?.sceneTitle || '') ||
    /osmorton/i.test(activeSceneInfo?.campaignTitle || '') ||
    /osmorton/i.test(activeSceneInfo?.mapUrl || '') ||
    /osmorton/i.test(imageFile || '')
  );
  const canShowOsmortonDmTutorial = isRailwayStableHost && isOsmortonActive;
  const [showOsmortonDmTutorial, setShowOsmortonDmTutorial] = useState<boolean>(false);

  useEffect(() => {
    if (!canShowOsmortonDmTutorial) {
      setShowOsmortonDmTutorial(false);
      return;
    }
    try {
      const seen = localStorage.getItem('mistwalker_osmorton_dm_tutorial_seen_v1');
      if (seen !== '1') {
        setShowOsmortonDmTutorial(true);
      }
    } catch {
      setShowOsmortonDmTutorial(true);
    }
  }, [canShowOsmortonDmTutorial]);
  const [autoApplyMonsterDamage, setAutoApplyMonsterDamage] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('mistwalker_auto_apply_monster_damage');
      return saved !== null ? saved === 'true' : true;
    } catch {
      return true;
    }
  });

  const handleToggleAutoApplyMonsterDamage = useCallback((enabled: boolean) => {
    setAutoApplyMonsterDamage(enabled);
    try {
      localStorage.setItem('mistwalker_auto_apply_monster_damage', String(enabled));
    } catch {}
    if (socketRef.current?.connected) {
      socketRef.current.emit('SET_AUTO_APPLY_MONSTER_DAMAGE', enabled);
    }
    toast.info(`Auto-Apply Monster Damage: ${enabled ? 'ENABLED' : 'DISABLED'}`);
  }, []);
  const [isCombatTrackerMinimized, setIsCombatTrackerMinimized] = useState(false);
  const [tokenMenuTab, setTokenMenuTab] = useState<'stats' | 'conditions' | 'auras' | 'bubbles'>('stats');
  const [customBubbleLabel, setCustomBubbleLabel] = useState('');
  const [customBubbleSubLabel, setCustomBubbleSubLabel] = useState('');
  const [customBubbleIcon, setCustomBubbleIcon] = useState('🎯');
  const [customBubbleColor, setCustomBubbleColor] = useState('#38bdf8');
  const [customBubbleStyle, setCustomBubbleStyle] = useState<'classic' | 'badge' | 'orb' | 'shield' | 'danger'>('badge');
  const [customAuraRadiusInput, setCustomAuraRadiusInput] = useState<number>(10);
  const [customAuraColorInput, setCustomAuraColorInput] = useState<string>('rgba(234, 179, 8, 0.4)');
  const [customAuraOpacityInput, setCustomAuraOpacityInput] = useState<number>(0.35);
  const [customAuraNameInput, setCustomAuraNameInput] = useState<string>('');

  // Synchronize Map Loading Spin Dial with battlemap image loading & GPU decode pipeline
  useEffect(() => {
    if (mapLoadingState.isLoading) {
      if (mapType === 'image' && imageStatus === 'loaded') {
        const timer = setTimeout(() => {
          setMapLoadingState(prev => ({ ...prev, isLoading: false, phase: 'ready' }));
        }, 120);
        return () => clearTimeout(timer);
      } else if (mapType === 'video' && videoElement) {
        const timer = setTimeout(() => {
          setMapLoadingState(prev => ({ ...prev, isLoading: false, phase: 'ready' }));
        }, 200);
        return () => clearTimeout(timer);
      } else if (imageStatus === 'failed') {
        setMapLoadingState(prev => ({ ...prev, isLoading: false }));
      }
    }
  }, [mapLoadingState.isLoading, imageStatus, mapType, videoElement]);

  // Safety fallback: auto-clear map loading overlay after 8 seconds
  useEffect(() => {
    if (mapLoadingState.isLoading) {
      const safetyTimeout = setTimeout(() => {
        setMapLoadingState(prev => ({ ...prev, isLoading: false }));
      }, 8000);
      return () => clearTimeout(safetyTimeout);
    }
  }, [mapLoadingState.isLoading]);

  // If a battlemap starts loading outside handleLoadSceneFromCampaign (e.g. initial hydration or slot change)
  useEffect(() => {
    if (imageStatus === 'loading' && imageFile && mapType === 'image' && !mapLoadingState.isLoading) {
      setMapLoadingState({
        isLoading: true,
        sceneTitle: activeSceneInfo?.sceneTitle || 'Battlemap',
        campaignTitle: activeSceneInfo?.sceneTitle ? 'Campaign Scene' : 'Battlemap Sector',
        phase: 'decoding',
        slotName: activeMapId
      });
    }
  }, [imageStatus, imageFile, mapType, mapLoadingState.isLoading, activeSceneInfo, activeMapId]);

  // Environmental Animated FX & Weather State on Main Board (Uploaded & Generated Maps)
  const [boardAnimatedFeatures, setBoardAnimatedFeatures] = useState<AnimatedFeature[]>([]);
  const [boardAnimatedEnabled, setBoardAnimatedEnabled] = useState<boolean>(true);
  const [mapShaderEnabled, setMapShaderEnabled] = useState<boolean>(true);
  const [customMapShaderConfig, setCustomMapShaderConfig] = useState<MapShaderPreset | null>(null);
  const [showMapShaderStudio, setShowMapShaderStudio] = useState<boolean>(false);
  const [pickingShaderFeatureId, setPickingShaderFeatureId] = useState<string | null>(null);
  const [isAiAnimatingMap, setIsAiAnimatingMap] = useState<boolean>(false);
  const builtInMapShaderPreset = useMemo(
    () => getMapShaderPreset(imageFile, activeSceneInfo),
    [imageFile, activeSceneInfo]
  );
  const activeMapShaderPreset = customMapShaderConfig ?? builtInMapShaderPreset;

  const handleAiAutoAnimateMap = useCallback(async () => {
    if (!image || !image.naturalWidth || !image.naturalHeight) {
      toast.error('Load a battlemap image first to run AI Auto-Animate.');
      return;
    }
    setIsAiAnimatingMap(true);
    try {
      const maxDim = 1024;
      const scale = Math.min(1, maxDim / Math.max(image.naturalWidth, image.naturalHeight));
      const off = document.createElement('canvas');
      off.width = Math.max(1, Math.round(image.naturalWidth * scale));
      off.height = Math.max(1, Math.round(image.naturalHeight * scale));
      const ctx = off.getContext('2d');
      if (!ctx) throw new Error('Canvas unavailable');
      ctx.drawImage(image, 0, 0, off.width, off.height);
      const dataUrl = off.toDataURL('image/jpeg', 0.85);

      const generated = await generateMapShaderConfig(dataUrl, activeSceneInfo?.sceneTitle);
      setCustomMapShaderConfig(generated);
      setMapShaderEnabled(true);
      toast.success(
        `AI animated "${generated.name}" (${generated.features.length} zones${generated.globalWater ? ' + Water Key' : ''}${generated.globalAstral ? ' + Astral Sea' : ''})`
      );
    } catch (err: any) {
      console.error('[MapShaderStudio] AI Auto-Animate failed:', err);
      toast.error(err?.message || 'AI Auto-Animate failed. Check your Gemini API key in Settings.');
    } finally {
      setIsAiAnimatingMap(false);
    }
  }, [image, activeSceneInfo?.sceneTitle]);
  const [boardWeatherEffect, setBoardWeatherEffect] = useState<WeatherEffectType>('none');
  const [boardPlacingAnimatedType, setBoardPlacingAnimatedType] = useState<AnimatedFeatureType | null>(null);
  const [boardPlacingTemplate, setBoardPlacingTemplate] = useState<Partial<AnimatedFeature> | null>(null);
  const [showBoardAnimatedControls, setShowBoardAnimatedControls] = useState(false);
  const [boardPolygonDrawingState, setBoardPolygonDrawingState] = useState<{
    isDrawing: boolean;
    count: number;
    canFinish: boolean;
    finish: () => void;
    undo: () => void;
    clear: () => void;
  } | null>(null);

  // Active pan helper when Shift is held during drawing or placing animated FX
  const isShiftPanActive = isShiftPressed && Boolean(boardPlacingAnimatedType || boardPolygonDrawingState?.isDrawing);

  // Campaign Map Zones & Interactive Hotspots State
  const [roomAnnotations, setRoomAnnotations] = useState<RoomAnnotation[]>([]);
  const roomAnnotationsRef = useRef<RoomAnnotation[]>([]);
  roomAnnotationsRef.current = roomAnnotations;
  const [currentZonePolygonPoints, setCurrentZonePolygonPoints] = useState<number[]>([]);
  const [isZoneEditorOpen, setIsZoneEditorOpen] = useState(false);
  const [editingZone, setEditingZone] = useState<RoomAnnotation | null>(null);
  const [isLabelEditorOpen, setIsLabelEditorOpen] = useState(false);
  const [editingLabelAnnotation, setEditingLabelAnnotation] = useState<RoomAnnotation | null>(null);
  const [pendingLabelPosition, setPendingLabelPosition] = useState<{ x: number; y: number } | null>(null);
  const [isZoneSidePanelOpen, setIsZoneSidePanelOpen] = useState(false);
  const [selectedZoneForSidePanel, setSelectedZoneForSidePanel] = useState<RoomAnnotation | null>(null);
  const [selectedRoomAnnotation, setSelectedRoomAnnotation] = useState<RoomAnnotation | null>(null);
  const [isRoomDrawerOpen, setIsRoomDrawerOpen] = useState(false);
  const [drawerInitialTab, setDrawerInitialTab] = useState<'room' | 'flow'>('room');
  const [hoveredZoneId, setHoveredZoneId] = useState<string | null>(null);
  const [isAssignRoomModalOpen, setIsAssignRoomModalOpen] = useState(false);
  const [redrawingRoomZone, setRedrawingRoomZone] = useState<RoomAnnotation | null>(null);
  const [pendingZonePolygonData, setPendingZonePolygonData] = useState<{
    pctPolyPoints: number[];
    bounds: { x: number; y: number; width: number; height: number };
  } | null>(null);

  // Cancel feature placement or polygon drawing on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (boardPolygonDrawingState && boardPolygonDrawingState.count > 0) {
          boardPolygonDrawingState.clear();
          return;
        }
        if (boardPlacingAnimatedType) {
          setBoardPlacingAnimatedType(null);
          setBoardPlacingTemplate(null);
          setBoardPolygonDrawingState(null);
        }
        if (isAssignRoomModalOpen) {
          setIsAssignRoomModalOpen(false);
          setPendingZonePolygonData(null);
        }
        if (redrawingRoomZone) {
          setRedrawingRoomZone(null);
          setCurrentZonePolygonPoints([]);
          setTool('select');
          toast.info('Room polygon redraw cancelled');
          return;
        }
        if (currentZonePolygonPoints.length > 0) {
          setCurrentZonePolygonPoints([]);
          toast.info('Zone polygon drawing cancelled');
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [boardPlacingAnimatedType, boardPolygonDrawingState, currentZonePolygonPoints.length, isAssignRoomModalOpen, redrawingRoomZone]);

  // Duplication and stamping handlers for modified animated effects (torches, rivers, lava, runes)
  const handleDuplicateFeature = useCallback((feature: AnimatedFeature) => {
    const newX = Math.min(98, Math.max(2, Math.round((feature.x + 2.5) * 10) / 10));
    const newY = Math.min(98, Math.max(2, Math.round((feature.y + 2.5) * 10) / 10));
    const duplicated: AnimatedFeature = {
      ...feature,
      id: `anim-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      x: newX,
      y: newY,
      polygonPoints: feature.polygonPoints ? [...feature.polygonPoints] : undefined
    };
    setBoardAnimatedFeatures(prev => [...prev, duplicated]);
    setBoardAnimatedEnabled(true);
    toast.success(`Duplicated modified ${feature.type} (${feature.radius}% size, ${Math.round((feature.intensity || 1) * 100)}% intensity)`);
    if (effectContextMenu?.position) {
      setEffectContextMenu({
        data: { type: 'feature', feature: duplicated },
        position: {
          x: Math.min(window.innerWidth - 300, effectContextMenu.position.x + 25),
          y: Math.min(window.innerHeight - 360, effectContextMenu.position.y + 25)
        }
      });
    }
  }, [effectContextMenu]);

  const handleStartStampingFeature = useCallback((feature: AnimatedFeature) => {
    setBoardPlacingAnimatedType(feature.type);
    setBoardPlacingTemplate({
      radius: feature.radius,
      intensity: feature.intensity,
      speed: feature.speed,
      rotation: feature.rotation,
      shapePreset: feature.shapePreset,
      polygonPoints: feature.polygonPoints ? [...feature.polygonPoints] : undefined,
      opacity: feature.opacity
    });
    setEffectContextMenu(null);
    toast.info(`Click anywhere on map to stamp copies of modified ${feature.type} (Esc to finish)`);
  }, []);

  // Lifted Combat Tracker State
  const [combatTrackerCombatants, setCombatTrackerCombatants] = useState<Combatant[]>([]);
  const [combatTrackerRound, setCombatTrackerRound] = useState<number>(1);
  const [combatTrackerTurnIndex, setCombatTrackerTurnIndex] = useState<number>(0);

  const sortedCombatTrackerCombatants = useMemo(() => {
    return [...combatTrackerCombatants].sort((a, b) => {
      if (b.initiative !== a.initiative) {
        return b.initiative - a.initiative;
      }
      return 0;
    });
  }, [combatTrackerCombatants]);

  // Sync combat state with Player View in real-time
  useEffect(() => {
    if (!socketRef.current?.connected) return;
    socketRef.current.emit('SYNC_COMBAT_STATE', {
      combatants: sortedCombatTrackerCombatants,
      round: combatTrackerRound,
      turnIndex: combatTrackerTurnIndex,
      showCombatTracker: showCombatTracker
    });
  }, [sortedCombatTrackerCombatants, combatTrackerRound, combatTrackerTurnIndex, showCombatTracker]);

  // Handler: Prompt all tokens on map to roll initiative
  const handlePromptRollInitiative = useCallback(() => {
    if (!tokens || tokens.length === 0) {
      toast.info('No active tokens on the battlemap to roll initiative for.');
      setShowCombatTracker(true);
      return;
    }

    const playerPromptTokens: any[] = [];
    const newCombatants: Combatant[] = [];

    // Pre-calculate / import all map tokens into the tracker
    tokens.forEach(t => {
      const isMonster = t.isMonster || t.category === 'monster';
      const isNpc = (t.category as string) === 'npc' || t.category === 'ally';
      const type: 'player' | 'enemy' | 'npc' = isMonster ? 'enemy' : isNpc ? 'npc' : 'player';

      // Resolve character stats to get true D&D Beyond initiative bonus
      const charStats = resolveTokenCharacterStats(t, compendiumCharacters);
      const defMonster = findDefaultMonsterByName(t.name);
      const bonus = typeof (t as any).initiativeBonus === 'number'
        ? (t as any).initiativeBonus
        : (charStats.initiativeBonus !== undefined
          ? charStats.initiativeBonus
          : (defMonster?.initiativeBonus ?? 0));

      let initiative = (t as any).initiative || 0;

      if (isMonster || isNpc) {
        // Auto-roll monsters and NPCs immediately on DM side
        const d20 = Math.floor(Math.random() * 20) + 1;
        initiative = Math.max(1, d20 + bonus);
      } else {
        // Collect player tokens to prompt via socket
        playerPromptTokens.push({
          id: t.id,
          name: t.name,
          avatarUrl: t.url || (t as any).avatarUrl,
          initiativeBonus: bonus
        });
      }

      newCombatants.push({
        id: t.id,
        tokenId: t.id,
        name: t.name || (isMonster ? 'Monster' : 'Character'),
        type,
        initiative,
        initiativeBonus: bonus,
        maxHp: t.maxHp || t.hp || charStats.maxHp || 10,
        currentHp: t.currentHp ?? t.hp ?? charStats.currentHp ?? 10,
        ac: t.ac || charStats.ac || 10,
        passivePerception: (t as any).passivePerception || 10,
        conditions: t.conditions || [],
        avatarUrl: t.url || (t as any).avatarUrl
      });
    });

    setCombatTrackerCombatants(newCombatants);
    setCombatTrackerTurnIndex(0);
    setCombatTrackerRound(1);
    setShowCombatTracker(true);

    // Broadcast prompt to all connected players
    if (socketRef.current?.connected) {
      socketRef.current.emit('PROMPT_ROLL_INITIATIVE', {
        tokens: playerPromptTokens,
        timestamp: Date.now()
      });
    }

    toast.success(`⚔️ Rolled initiative for enemies! Prompting players to roll...`, {
      description: `${playerPromptTokens.length} player character(s) prompted.`
    });
  }, [tokens, compendiumCharacters]);

  // Lore Ledger States
  const [showLoreLedger, setShowLoreLedger] = useState(false);
  const [loreSources, setLoreSources] = useState<{ id: string, name: string, type: 'text' | 'pdf', content: string }[]>([]);
  const [loreHistory, setLoreHistory] = useState<{ role: 'user' | 'model', parts: {text?: string, inlineData?: {mimeType: string, data: string}}[] }[]>([]);
  const [loreChatInput, setLoreChatInput] = useState('');
  const [isLoreChatting, setIsLoreChatting] = useState(false);
  const [loreTab, setLoreTab] = useState<'sources' | 'chat'>('sources');
  const [newLoreText, setNewLoreText] = useState('');
  const [newLoreTitle, setNewLoreTitle] = useState('');
  const [loreError, setLoreError] = useState<string | null>(null);

  // Battlemap load failure handler (recovers high-res from IndexedDB and avoids blurry thumbnail poisoning)
  useEffect(() => {
    // Immediate recovery if Coastal Keep or Three Moons Dungeon is currently showing the fallback error SVG
    if (mapType === 'image' && typeof imageFile === 'string' && imageFile.startsWith('data:image/svg+xml')) {
      if (isCoastalKeepSceneTitle(activeSceneInfo?.sceneTitle)) {
        const fallbackUrl = '/uploads/file-1792161751494-463331435.jpg';
        console.log('[VTT] Auto-recovering Coastal Keep from placeholder SVG to static file:', fallbackUrl);
        setImageFile(fallbackUrl);
        return;
      }
      if (activeSceneInfo?.sceneTitle?.toLowerCase().includes('three moons')) {
        const fallbackUrl = '/uploads/file-1792161850867-913230359.jpg';
        console.log('[VTT] Auto-recovering Three Moons Dungeon from placeholder SVG to static file:', fallbackUrl);
        setImageFile(fallbackUrl);
        return;
      }
      if (activeSceneInfo?.sceneTitle?.toLowerCase().includes('nautiloid')) {
        const fallbackUrl = '/assets/maps/nautiloid_barshift_uhd.webp';
        console.log('[VTT] Auto-recovering Nautiloid from placeholder SVG to static file:', fallbackUrl);
        setImageFile(fallbackUrl);
        return;
      }
    }

    if (imageStatus === 'failed' && imageFile && mapType === 'image') {
      console.warn('[VTT] Active battlemap failed to load:', imageFile);
      // Auto-recovery for known maps (Coastal Keep, Three Moons Dungeon, Nautiloid, Guildhouse & Tomb of Valin Sarnaster)
      if (isCoastalKeepSceneTitle(activeSceneInfo?.sceneTitle)) {
        const fallbackUrl = '/uploads/file-1792161751494-463331435.jpg';
        if (imageFile !== fallbackUrl) {
          console.log('[VTT] Auto-recovering Coastal Keep map with static file:', fallbackUrl);
          setImageFile(fallbackUrl);
          return;
        }
      }
      if (activeSceneInfo?.sceneTitle?.toLowerCase().includes('three moons')) {
        const fallbackUrl = '/uploads/file-1792161850867-913230359.jpg';
        if (imageFile !== fallbackUrl) {
          console.log('[VTT] Auto-recovering Three Moons Dungeon map with static file:', fallbackUrl);
          setImageFile(fallbackUrl);
          return;
        }
      }
      if (activeSceneInfo?.sceneTitle?.toLowerCase().includes('nautiloid')) {
        const fallbackUrl = '/assets/maps/nautiloid_barshift_uhd.webp';
        if (imageFile !== fallbackUrl) {
          console.log('[VTT] Auto-recovering Nautiloid map with static file:', fallbackUrl);
          setImageFile(fallbackUrl);
          return;
        }
      }
      if (activeSceneInfo?.sceneId === 'scene-mvzhib38' || activeSceneInfo?.sceneTitle?.toLowerCase().includes('valin sarnaster') || activeSceneInfo?.sceneTitle?.toLowerCase().includes('tomb of valin')) {
        const fallbackUrl = '/uploads/tomb_of_valin_sarnaster.jpg';
        if (imageFile !== fallbackUrl) {
          console.log('[VTT] Auto-recovering Tomb of Valin Sarnaster map with static file:', fallbackUrl);
          setImageFile(fallbackUrl);
          return;
        }
      }
      if (activeSceneInfo?.sceneId === 'scene-muimqdr3' || activeSceneInfo?.sceneTitle?.toLowerCase().includes('2nd floor')) {
        const fallbackUrl = '/uploads/file-1792161971576-460009101.jpg';
        if (imageFile !== fallbackUrl) {
          console.log('[VTT] Auto-recovering Guildhouse 2nd Floor map with static file:', fallbackUrl);
          setImageFile(fallbackUrl);
          return;
        }
      }
      if (activeSceneInfo?.sceneId === DEMO_GV_SCENE.sceneId || activeSceneInfo?.sceneTitle?.toLowerCase().includes('main level')) {
        const fallbackUrl = '/uploads/file-1792161909096-684999544.jpg';
        if (imageFile !== fallbackUrl) {
          console.log('[VTT] Auto-recovering Guildhouse Main Level map with static file:', fallbackUrl);
          setImageFile(fallbackUrl);
          return;
        }
      }

      // Asynchronous recovery pipeline: query IndexedDB for full-resolution map
      let isCancelled = false;
      (async () => {
        try {
          if (activeSceneInfo?.sceneId) {
            const cachedScene = await getLocalAsset(`scene_${activeSceneInfo.sceneId}`);
            if (cachedScene && !isCancelled) {
              console.log('[VTT] Recovered full-resolution battlemap from IndexedDB cache for scene:', activeSceneInfo.sceneTitle);
              setImageFile(cachedScene);
              return;
            }
          }
          if (activeSceneInfo?.mapUrl) {
            const assetKey = activeSceneInfo.mapUrl.startsWith('local:') ? activeSceneInfo.mapUrl.replace('local:', '') : activeSceneInfo.mapUrl;
            const cachedByUrl = await getLocalAsset(assetKey);
            if (cachedByUrl && !isCancelled) {
              console.log('[VTT] Recovered full-resolution battlemap by URL key from IndexedDB cache:', activeSceneInfo.sceneTitle);
              setImageFile(cachedByUrl);
              return;
            }
            const filename = activeSceneInfo.mapUrl.split('/').pop()?.split('?')[0];
            if (filename) {
              const cachedByFilename = await getLocalAsset(filename);
              if (cachedByFilename && !isCancelled) {
                console.log('[VTT] Recovered full-resolution battlemap by filename from IndexedDB cache:', activeSceneInfo.sceneTitle);
                setImageFile(cachedByFilename);
                return;
              }
            }
          }
          if (activeSceneInfo?.sceneTitle) {
            const cachedByTitle = await getLocalAsset(activeSceneInfo.sceneTitle);
            if (cachedByTitle && !isCancelled) {
              console.log('[VTT] Recovered full-resolution battlemap by title from IndexedDB cache:', activeSceneInfo.sceneTitle);
              setImageFile(cachedByTitle);
              return;
            }
          }
        } catch (recoverErr) {
          console.warn('[VTT] IndexedDB recovery error:', recoverErr);
        }

        // If high-resolution asset is completely missing, retain a fallback SVG grid so the DM stays on canvas with tokens & walls
        if (!isCancelled) {
          const fallbackGridSvg = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
            '<svg width="1920" height="1080" xmlns="http://www.w3.org/2000/svg"><rect width="100%" height="100%" fill="#12151e"/><defs><pattern id="grid" width="50" height="50" patternUnits="userSpaceOnUse"><path d="M 50 0 L 0 0 0 50" fill="none" stroke="#262b3d" stroke-width="1"/></pattern></defs><rect width="100%" height="100%" fill="url(#grid)"/><text x="50%" y="50%" font-family="monospace" font-size="24" fill="#64748b" text-anchor="middle">' + ((activeSceneInfo?.sceneTitle || 'Tactical Battlemap') + ' (Click Re-link Map to upload image)') + '</text></svg>'
          );
          setImageFile(fallbackGridSvg);
          toast.error(`Battlemap file could not be loaded for "${activeSceneInfo?.sceneTitle || 'Scene'}". Click 'Re-link Map' to select the image file.`, {
            id: 'map-load-error',
            duration: 6000
          });
        }
      })();

      return () => { isCancelled = true; };
    }
  }, [imageStatus, imageFile, mapType, activeSceneInfo]);

  // Dynamic Narrator States
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [isAudioPaused, setIsAudioPaused] = useState(false);
  const [lastAudioUrl, setLastAudioUrl] = useState<string | null>(null);

  // Subscribe to unified audioNarration service so playback states sync everywhere
  useEffect(() => {
    return audioNarration.subscribe((state) => {
      setIsPlayingAudio(state.isPlaying);
      setIsAudioPaused(state.isPaused);
      if (state.activeUrl) {
        setLastAudioUrl(state.activeUrl);
      }
    });
  }, []);

  // AI Voice & Narrator States
  const [aiVoicePrompt, setAIVoicePrompt] = useState('');
  const [aiVoiceScript, setAIVoiceScript] = useState('');
  const [isGeneratingScript, setIsGeneratingScript] = useState(false);
  const [selectedAIVoice, setSelectedAIVoice] = useState('wizard');
  const [isShaking, setIsShaking] = useState(false);

  const playCriticalHitSound = () => {
    try {
      soundCatalog.play('thunder_boom', 1.2);
      soundCatalog.play('metal_clang', 0.8);
    } catch {
      // Audio fallback
    }
  };

  const triggerShake = (sync = true) => {
    setIsShaking(true);
    playCriticalHitSound();
    setTimeout(() => setIsShaking(false), 600);
    if (sync) {
      socketRef.current?.emit('SYNC_SHAKE', 1);
    }
  };

  const handleGenerateAIScript = async () => {
    if (!aiVoicePrompt.trim()) return;
    setIsGeneratingScript(true);
    try {
      const script = await generateVoiceScript(aiVoicePrompt);
      setAIVoiceScript(script);
    } catch (error) {
      console.error("Failed to generate script", error);
    } finally {
      setIsGeneratingScript(false);
    }
  };

  const handleSpeakAIVoice = async () => {
    if (isPlayingAudio) {
      audioNarration.stop();
      return;
    }
    const textToSpeak = aiVoiceScript || aiVoicePrompt;
    if (!textToSpeak.trim()) return;
    
    try {
      const audioUrl = await audioNarration.play({
        text: textToSpeak,
        voiceId: selectedAIVoice,
      });
      if (audioUrl) {
        setLastAudioUrl(audioUrl);
        // Sync with players
        socketRef.current?.emit('SYNC_AUDIO', {
          url: audioUrl,
          label: 'AI Narrator'
        });
      }
    } catch (error) {
      console.error("TTS Error", error);
      toast.error("Failed to generate narration audio.");
    }
  };

  const toggleAudioPlayback = () => {
    audioNarration.toggle();
  };

  // Autonomous AI DM States
  const [showAutoDM, setShowAutoDM] = useState(false);
  const [autoDMChatInput, setAutoDMChatInput] = useState('');
  const [isAutoDMThinking, setIsAutoDMThinking] = useState(false);
  const [autoDMHistory, setAutoDMHistory] = useState<{ role: 'user' | 'model', text: string }[]>([]);

  // Atmosphere Controller States
  const [atmosphere, setAtmosphere] = useState({
    lighting: '#000000',
    brightness: 1,
    ambientSound: '',
    isRaining: false,
    isFoggy: false
  });
  const ambientAudioRef = useRef<HTMLAudioElement | null>(null);

  // The "Ref" (Rules Engine) States
  const [useRulesEngine, setUseRulesEngine] = useState(true);
  const [rulesViolations, setRulesViolations] = useState<string[]>([]);
  const [turnState, setTurnState] = useState({
    leveledSpellCast: false,
    bonusActionUsed: false,
    actionUsed: false,
    movementUsed: 0,
    movementRemaining: 30
  });

  const [activeTokenMenu, setActiveTokenMenu] = useState<{ id: string, x: number, y: number } | null>(null);
  const [tokenMenuPinned, setTokenMenuPinned] = useState<boolean>(false);
  const [tokenMenuPos, setTokenMenuPos] = useState<{ x: number; y: number } | null>(null);
  const [inspectedRuleEntry, setInspectedRuleEntry] = useState<DndRuleEntry | null>(null);

  const startTokenMenuDrag = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (typeof (e.target as HTMLElement)?.closest === 'function' && (e.target as HTMLElement).closest('button, input, select, textarea, a, [data-no-drag]')) return;
    const menuEl = document.getElementById('token-context-menu-popup');
    if (!menuEl) return;
    const rect = menuEl.getBoundingClientRect();
    const offX = e.clientX - rect.left;
    const offY = e.clientY - rect.top;
    const handleEl = e.currentTarget;
    try { handleEl.setPointerCapture(e.pointerId); } catch {}
    const onMove = (ev: PointerEvent) => {
      const maxX = Math.max(0, window.innerWidth - rect.width);
      const maxY = Math.max(0, window.innerHeight - 48);
      setTokenMenuPos({
        x: Math.max(0, Math.min(ev.clientX - offX, maxX)),
        y: Math.max(0, Math.min(ev.clientY - offY, maxY))
      });
    };
    const onUp = () => {
      handleEl.removeEventListener('pointermove', onMove);
      handleEl.removeEventListener('pointerup', onUp);
      handleEl.removeEventListener('pointercancel', onUp);
    };
    handleEl.addEventListener('pointermove', onMove);
    handleEl.addEventListener('pointerup', onUp);
    handleEl.addEventListener('pointercancel', onUp);
    e.preventDefault();
  }, []);

  // Left-Click Hold Map Ping System
  const {
    pings: mapPings,
    chargeState: pingChargeState,
    startHoldPing,
    cancelHoldPing,
    receiveRemotePing
  } = useLeftClickHoldPing({
    senderName: 'Dungeon Master',
    senderRole: 'dm',
    color: '#f59e0b',
    socketRef,
    onPullCamera: (worldX, worldY) => {
      const nextPos = {
        x: dimensions.width / 2 - worldX * stageScale,
        y: dimensions.height / 2 - worldY * stageScale
      };
      setStagePos(nextPos);
      if (stageRef.current) {
        stageRef.current.position(nextPos);
        stageRef.current.batchDraw();
      }
    }
  });

  // Stand-Alone Player Handouts, Visual Props & Shared Journal System
  const [showHandoutsJournalModal, setShowHandoutsJournalModal] = useState(false);

  const currentActiveChapter = useMemo(() => {
    if (!activeSceneInfo?.campaignId || !activeSceneInfo?.chapterId) return null;
    const camp = campaignsList.find((c) => c.campaignId === activeSceneInfo.campaignId);
    return camp?.chapters?.find((ch) => ch.chapterId === activeSceneInfo.chapterId) || null;
  }, [campaignsList, activeSceneInfo?.campaignId, activeSceneInfo?.chapterId]);

  const activeChapterHandouts = useMemo(() => {
    const direct = currentActiveChapter?.handouts || [];
    const fromDigest = currentActiveChapter?.pdfDigest?.handouts || [];
    const map = new Map<string, HandoutItem>();
    direct.forEach((h) => map.set(h.id, h));
    fromDigest.forEach((h) => map.set(h.id, h));
    return Array.from(map.values());
  }, [currentActiveChapter]);

  const handlePersistChapterHandouts = useCallback(
    async (handouts: HandoutItem[]) => {
      if (!activeSceneInfo?.campaignId || !activeSceneInfo?.chapterId) return;
      const targetCampaignId = activeSceneInfo.campaignId;
      const targetChapterId = activeSceneInfo.chapterId;
      // Optimistically keep local campaignsList in sync so chapterHandouts never resurrects deleted items
      setCampaignsList((prev) =>
        prev.map((camp) =>
          camp.campaignId !== targetCampaignId
            ? camp
            : {
                ...camp,
                chapters: camp.chapters.map((ch) =>
                  ch.chapterId !== targetChapterId ? ch : { ...ch, handouts }
                )
              }
        )
      );
      try {
        await saveHandoutsToChapter(targetCampaignId, targetChapterId, handouts);
      } catch (err) {
        console.warn('[App] Failed to persist chapter handouts to Firestore:', err);
      }
    },
    [activeSceneInfo?.campaignId, activeSceneInfo?.chapterId]
  );

  const {
    handouts: partyHandouts,
    quests: partyQuests,
    journalEntries: partyJournalEntries,
    activePresentation: activeHandoutPresentation,
    hasUnreadUpdate: hasUnreadHandouts,
    clearUnreadUpdate: clearUnreadHandouts,
    addOrUpdateHandout,
    deleteHandout,
    presentHandoutToTable,
    revokeHandoutAccess,
    dismissPresentation: dismissHandoutPresentation,
    submitRiddleGuess,
    addOrUpdateQuest,
    deleteQuest,
    addOrUpdateJournalEntry,
    deleteJournalEntry,
    emitFullSync: emitFullHandoutsSync,
    handleRemoteSync: handleRemoteHandoutsSync,
    handleRemotePresent: handleRemoteHandoutPresent,
    handleRemoteRiddleGuess: handleRemoteHandoutRiddleGuess,
    handleRemoteHandoutViewed
  } = useHandoutsJournalSystem({
    role: 'dm',
    currentCharacterName: 'Dungeon Master',
    socketRef,
    activeChapterId: activeSceneInfo?.chapterId,
    chapterHandouts: activeChapterHandouts,
    onPersistHandouts: handlePersistChapterHandouts
  });

  const emitFullHandoutsSyncRef = useRef(emitFullHandoutsSync);
  useEffect(() => {
    emitFullHandoutsSyncRef.current = emitFullHandoutsSync;
  }, [emitFullHandoutsSync]);

  const handoutRecipientOptions = useMemo<HandoutRecipientOption[]>(() => {
    const map = new Map<string, HandoutRecipientOption>();
    const mapTokens = tokens.filter(
      (t) =>
        !t.isCondition &&
        (t.isPlayer === true || t.category === 'character' || (!t.isMonster && t.category !== 'monster'))
    );
    const onMapNames = new Set(
      mapTokens.map((t) => (t.name || '').trim().toLowerCase()).filter(Boolean)
    );

    (compendiumCharacters || []).forEach((c) => {
      const cleanName = (c.name || '').trim();
      if (!cleanName) return;
      const key = cleanName.toLowerCase();
      map.set(key, {
        name: cleanName,
        playerName: c.playerName,
        avatarUrl: c.avatarUrl,
        classLevel: c.classLevel,
        isOnMap: onMapNames.has(key)
      });
    });

    mapTokens.forEach((t) => {
      const cleanName = (t.name || '').trim();
      if (!cleanName) return;
      const key = cleanName.toLowerCase();
      const existing = map.get(key);
      if (existing) {
        map.set(key, {
          ...existing,
          avatarUrl: existing.avatarUrl || t.imageUrl || (t as any).url,
          isOnMap: true
        });
      } else {
        map.set(key, {
          name: cleanName,
          avatarUrl: t.imageUrl || (t as any).url,
          isOnMap: true
        });
      }
    });

    return Array.from(map.values()).sort((a, b) => {
      if (Boolean(a.isOnMap) !== Boolean(b.isOnMap)) return a.isOnMap ? -1 : 1;
      return a.name.localeCompare(b.name);
    });
  }, [compendiumCharacters, tokens]);

  // Stand-Alone Soundboard & Ambient Audio Mixer (Jukebox & Spatial 2D Audio)
  const [showAudioMixerModal, setShowAudioMixerModal] = useState(false);
  const prevDmListenerPointsRef = useRef<{ sig: string; points: Array<{ x: number; y: number }> }>({ sig: '', points: [] });
  const dmListenerPoints = useMemo(() => {
    const playerTokens = tokens.filter(
      (t) => !t.isCondition && (t.isPlayer === true || t.category === 'character' || (!t.isMonster && t.category !== 'monster'))
    );
    const sourceList = playerTokens.length > 0 ? playerTokens : tokens;
    const sig = sourceList.map(t => `${t.id}:${Math.round(t.x)},${Math.round(t.y)}`).join('|');
    if (sig === prevDmListenerPointsRef.current.sig) {
      return prevDmListenerPointsRef.current.points;
    }
    const nextPoints = sourceList.map((t) => ({ x: t.x, y: t.y }));
    prevDmListenerPointsRef.current = { sig, points: nextPoints };
    return nextPoints;
  }, [tokens]);

  const {
    jukeboxState,
    activeLoopCount: activeAudioLoopCount,
    broadcastPadsToTable,
    setBroadcastPadsToTable,
    recentPadId,
    setTrackVolume: setJukeboxTrackVolume,
    applyMoodPreset: applyJukeboxMoodPreset,
    setMasterVolume: setJukeboxMasterVolume,
    toggleMasterMute: toggleJukeboxMasterMute,
    triggerSoundboardPad,
    addOrUpdateMapAudioSource,
    deleteMapAudioSource,
    addCustomTrack: addJukeboxCustomTrack,
    addCustomPad: addJukeboxCustomPad,
    handleRemoteJukeboxSync,
    handleRemoteSoundboardTrigger
  } = useAudioMixerJukebox({
    role: 'dm',
    socketRef,
    listenerPointsWorldPx: dmListenerPoints,
    gridSize,
    walls
  });

  // Dice Roller States
  const [diceHistory, setDiceHistory] = useState<RollResult[]>([]);
  const [dicePool, setDicePool] = useState<string[]>([]);

  // Dice Roller Logic
  const addDiceToPool = (type: string) => {
    setDicePool(prev => [...prev, type]);
  };

  const clearDicePool = () => {
    setDicePool([]);
  };

  const rollDicePool = () => {
    if (dicePool.length === 0) return;
    
    const results: number[] = [];
    let total = 0;
    
    dicePool.forEach(type => {
      const sides = type === 'd100' ? 100 : parseInt(type.substring(1));
      const res = Math.floor(Math.random() * sides) + 1;
      results.push(res);
      total += res;
    });

    const diceSummary = dicePool.length > 5 
      ? `${dicePool.length} dice` 
      : dicePool.join(' + ');

    const newRoll: RollResult = {
      id: Math.random().toString(36).substring(7),
      dice: diceSummary,
      results,
      total,
      timestamp: Date.now()
    };
    
    setDiceHistory(prev => [newRoll, ...prev].slice(0, 30));

    // Construct 3D dice event
    const diceEvent: DdbDiceRollEvent = {
      id: newRoll.id,
      characterName: 'Dungeon Master',
      action: 'Dice Tray Roll',
      formula: diceSummary,
      diceNotation: dicePool.join('+'),
      dice: dicePool.map((type, idx) => ({
        sides: type === 'd100' ? 100 : parseInt(type.substring(1)),
        result: results[idx],
        type
      })),
      total,
      isCritical: dicePool.includes('d20') && results[dicePool.indexOf('d20')] === 20,
      isFumble: dicePool.includes('d20') && results[dicePool.indexOf('d20')] === 1,
      theme: 'default',
      themeColor: '#d97706',
      timestamp: Date.now(),
      source: 'local'
    };

    // Broadcast roll to connected players
    if (socketRef.current?.connected) {
      socketRef.current.emit('SYNC_LOCAL_DICE_ROLL', diceEvent);
    }

    // Trigger local 3D roll
    if (typeof window !== 'undefined' && (window as any).__mistwalkerRoll3d) {
      (window as any).__mistwalkerRoll3d(diceEvent);
    }

    setDicePool([]);
    return total;
  };

  const stageRef = useRef<any>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState({
    width: typeof window !== 'undefined' ? window.innerWidth : 1920,
    height: typeof window !== 'undefined' ? window.innerHeight : 1080,
  });

  const getMapDimensions = useCallback(() => {
    let baseWidth = mapType === 'image' ? (image ? image.width : dimensions.width) : (videoSize.width || dimensions.width);
    let baseHeight = mapType === 'image' ? (image ? image.height : dimensions.height) : (videoSize.height || dimensions.height);

    // When editing a Battle Arena map live on the VTT canvas, lock to Arena 1320x840 world coordinates
    if (activeSceneInfo?.campaignId === '__arena__' && activeSceneInfo.mapWidth && activeSceneInfo.mapHeight) {
      baseWidth = activeSceneInfo.mapWidth;
      baseHeight = activeSceneInfo.mapHeight;
    } else if (mapType === 'image' && image && image.width > 0 && image.height > 0) {
      const hasSceneDims = Boolean(
        activeSceneInfo?.mapWidth &&
        activeSceneInfo?.mapHeight &&
        activeSceneInfo.mapWidth > 0 &&
        activeSceneInfo.mapHeight > 0
      );
      const aspectMatch =
        hasSceneDims &&
        Math.abs((image.width / image.height) - (activeSceneInfo!.mapWidth! / activeSceneInfo!.mapHeight!)) < 0.03;
      if (hasSceneDims && (aspectMatch || (image.width < 1000 && activeSceneInfo!.mapWidth! > image.width))) {
        baseWidth = activeSceneInfo!.mapWidth!;
        baseHeight = activeSceneInfo!.mapHeight!;
      } else {
        baseWidth = image.width;
        baseHeight = image.height;
      }
    } else if (activeSceneInfo?.mapWidth && activeSceneInfo?.mapHeight && activeSceneInfo.mapWidth > 0 && activeSceneInfo.mapHeight > 0) {
      baseWidth = activeSceneInfo.mapWidth;
      baseHeight = activeSceneInfo.mapHeight;
    } else if (walls.length > 0) {
      // Check if walls span beyond the image dimensions (indicative of thumbnail or downscaled image)
      let maxWallX = 0;
      let maxWallY = 0;
      for (const w of walls) {
        if (w.p1.x > maxWallX) maxWallX = w.p1.x;
        if (w.p2.x > maxWallX) maxWallX = w.p2.x;
        if (w.p1.y > maxWallY) maxWallY = w.p1.y;
        if (w.p2.y > maxWallY) maxWallY = w.p2.y;
      }
      if (maxWallX > baseWidth * 1.15 || maxWallY > baseHeight * 1.15) {
        if (baseWidth > 0 && baseHeight > 0) {
          const aspect = baseWidth / baseHeight;
          const neededW = maxWallX + 328;
          const neededH = maxWallY + 121;
          if (neededW / neededH > aspect) {
            baseWidth = Math.round(neededW);
            baseHeight = Math.round(neededW / aspect);
          } else {
            baseHeight = Math.round(neededH);
            baseWidth = Math.round(neededH * aspect);
          }
        }
      }
    }

    const isRotated = mapRotation % 180 !== 0;
    return {
      width: isRotated ? baseHeight : baseWidth,
      height: isRotated ? baseWidth : baseHeight
    };
  }, [mapType, image, dimensions, videoSize, mapRotation, activeSceneInfo, walls]);

  const mapDimensions = useMemo(() => getMapDimensions(), [getMapDimensions]);

  // Zoom out / fit entire map cleanly into DM Viewport
  const fitWholeMapToScreen = useCallback((overrideW?: number, overrideH?: number) => {
    const vpWidth = Math.max(200, (dimensions.width || containerRef.current?.offsetWidth || window.innerWidth) - 64);
    const vpHeight = Math.max(200, dimensions.height || containerRef.current?.offsetHeight || window.innerHeight);

    const dims = getMapDimensions();
    const isRotated = mapRotation % 180 !== 0;
    const rawW = overrideW || (isRotated ? dims.height : dims.width);
    const rawH = overrideH || (isRotated ? dims.width : dims.height);
    if (!rawW || !rawH || rawW <= 0 || rawH <= 0) return;

    // 48px padding so map is comfortably contained within the viewport
    const padding = 48;
    const availW = Math.max(100, vpWidth - padding * 2);
    const availH = Math.max(100, vpHeight - padding * 2);

    const fitScale = Math.min(availW / rawW, availH / rawH, 1.0);
    const posX = (vpWidth - rawW * fitScale) / 2;
    const posY = (vpHeight - rawH * fitScale) / 2;

    setStageScale(fitScale);
    setStagePos({ x: posX, y: posY });
  }, [dimensions, getMapDimensions, mapRotation]);

  // Auto-fit whenever a new map or scene loads in DM view
  const lastFittedAssetRef = useRef<string | null>(null);
  useEffect(() => {
    const currentAssetKey = (image ? `${image.src}_${image.width}x${image.height}` : null) || (videoSize.width > 0 ? `${imageFile}_${videoSize.width}x${videoSize.height}` : null);
    if (currentAssetKey && currentAssetKey !== lastFittedAssetRef.current && (image || videoSize.width > 0)) {
      lastFittedAssetRef.current = currentAssetKey;
      fitWholeMapToScreen(image?.width || videoSize.width, image?.height || videoSize.height);
    }
  }, [image, imageFile, activeSceneInfo?.sceneId, videoSize, fitWholeMapToScreen]);

  // Track user modifications to flag scenes as unsaved
  const isSceneChangeMountedRef = useRef(true);
  useEffect(() => {
    if (isSceneChangeMountedRef.current) {
      isSceneChangeMountedRef.current = false;
      return;
    }
    if (imageFile) {
      isSceneSavedRef.current = false;
    }
  }, [tokens, walls, reveals, polygonReveals, roomAnnotations, activeDmNotes, visionConfig, gridSize]);

  // Keep a mutable ref to the latest backup payload builder so beforeunload registers only once
  // and debounced background saves never block mid-drag frames.
  const buildDmBackupPayloadRef = useRef<() => any>(() => null);
  buildDmBackupPayloadRef.current = () => {
    if (!imageFile) return null;
    return {
      activeMapId: activeMapIdRef.current,
      liveMapId: liveMapIdRef.current,
      mapsData: mapsDataRef.current,
      imageFile: (!imageFile.startsWith('blob:')) ? imageFile : null,
      mapType,
      videoSize,
      mapRotation,
      stageScale: stageScaleRef.current,
      stagePos: stagePosRef.current,
      tokens,
      walls,
      reveals,
      polygonReveals,
      isFogVisible,
      fogResetKey,
      visionConfig,
      gridVisible,
      gridOpacity,
      gridSize,
      gridOffsetX,
      gridOffsetY,
      roomAnnotations,
      activeSceneInfo,
      activeDmNotes,
      boardAnimatedFeatures,
      boardAnimatedEnabled,
      boardWeatherEffect,
      combatTrackerCombatants,
      combatTrackerRound,
      combatTrackerTurnIndex,
      showCombatTracker,
      isSaved: isSceneSavedRef.current,
      timestamp: Date.now()
    };
  };

  // Continuous debounced state snapshot saving to localStorage for instant DM crash recovery
  useEffect(() => {
    // Skip scheduling localStorage serialization while actively dragging a token
    if (isDraggingTokenRef.current) return;
    const timer = setTimeout(() => {
      if (typeof window === 'undefined' || isDraggingTokenRef.current) return;
      const stateToSave = buildDmBackupPayloadRef.current();
      if (!stateToSave) return;
      try {
        localStorage.setItem('mistwalker_dm_state_backup_v1', JSON.stringify(stateToSave));
      } catch (err) {
        // Safe against storage quota
      }
    }, 2000);
    return () => clearTimeout(timer);
  }, [
    imageFile, mapType, videoSize, mapRotation, tokens, walls,
    reveals, polygonReveals, isFogVisible, fogResetKey, visionConfig, gridVisible,
    gridOpacity, gridSize, gridOffsetX, gridOffsetY, roomAnnotations, activeSceneInfo,
    activeDmNotes, boardAnimatedFeatures, boardAnimatedEnabled, boardWeatherEffect,
    combatTrackerCombatants, combatTrackerRound, combatTrackerTurnIndex, showCombatTracker
  ]);

  // Synchronous beforeunload snapshot (registered once using ref to avoid listener churn during token drags)
  useEffect(() => {
    const handleBeforeUnload = () => {
      const stateToSave = buildDmBackupPayloadRef.current();
      if (!stateToSave) return;
      try {
        localStorage.setItem('mistwalker_dm_state_backup_v1', JSON.stringify(stateToSave));
      } catch {}
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, []);

  // Automatically convert any local blob: map URL into a persistent server /uploads/ URL so remote Player Views can load it
  useEffect(() => {
    if (!imageFile || !imageFile.startsWith('blob:')) return;
    let cancelled = false;
    (async () => {
      try {
        const resp = await fetch(imageFile);
        if (!resp.ok || cancelled) return;
        const blob = await resp.blob();
        const ext = blob.type.includes('png') ? '.png' : blob.type.includes('webp') ? '.webp' : blob.type.includes('mp4') ? '.mp4' : '.jpg';
        const formData = new FormData();
        formData.append('file', blob, `battlemap_${Date.now()}${ext}`);
        const upRes = await fetch('/api/upload', { method: 'POST', body: formData });
        if (upRes.ok && !cancelled) {
          const data = await upRes.json();
          if (data?.url && !data.url.startsWith('blob:')) {
            console.log('[App] Converted local blob map to server URL:', data.url);
            // CRITICAL: Do NOT call setImageFile(data.url) if imageFile is already a working local blob!
            // Changing imageFile drops the in-memory canvas texture and forces an unnecessary network refetch.
            // Only update activeSceneInfo, mapsDataRef, and broadcast for player views:
            setActiveSceneInfo(prev => prev ? { ...prev, mapUrl: data.url } : prev);
            if (mapsDataRef.current[activeMapIdRef.current]) {
              mapsDataRef.current[activeMapIdRef.current].imageFile = data.url;
            }
            if (socketRef.current?.connected) {
              socketRef.current.emit('SYNC_IMAGE', data.url);
            }
          }
        }
      } catch (err) {
        console.warn('[App] Could not auto-upload blob map:', err);
      }
    })();
    return () => { cancelled = true; };
  }, [imageFile]);

  const prepareTokensForSync = useCallback((rawTokens: Token[], monstersList: Monster[], combatantsList: Combatant[]) => {
    if (!Array.isArray(rawTokens)) return [];
    return rawTokens.map(t => {
      const repaired = repairMonsterToken(t, monstersList) as Token;
      const matchedCombatant = Array.isArray(combatantsList)
        ? combatantsList.find((c: any) =>
            c.id === repaired.id ||
            c.tokenId === repaired.id ||
            (c.name && repaired.name && c.name.toLowerCase().trim() === repaired.name.toLowerCase().trim())
          )
        : null;
      if (matchedCombatant && Array.isArray(matchedCombatant.conditions) && matchedCombatant.conditions.length > 0) {
        const merged = Array.from(new Set([...(repaired.conditions || []), ...matchedCombatant.conditions]));
        return { ...repaired, conditions: merged };
      }
      return repaired;
    });
  }, []);

  const handleUpdateToken = useCallback((tokenId: string, updates: Partial<Token>) => {
    setTokens(prev => {
      const next = prev.map(t => (t.id === tokenId ? { ...t, ...updates } : t));
      tokensRef.current = next;
      const curSlot = activeMapIdRef.current;
      if (mapsDataRef.current[curSlot]) {
        mapsDataRef.current[curSlot].tokens = next;
      }
      if (socketRef.current?.connected && (curSlot === liveMapIdRef.current)) {
        socketRef.current.emit('UPDATE_TOKEN', { id: tokenId, updates });
        const syncedTokens = prepareTokensForSync(next, compendiumMonsters, combatTrackerCombatants);
        socketRef.current.emit('SYNC_TOKENS', syncedTokens);
      }
      return next;
    });
  }, [compendiumMonsters, combatTrackerCombatants, prepareTokensForSync]);

  const { evaluateTokenMove } = useHazardZoneTrigger({
    annotations: roomAnnotations,
    mapWidth: mapDimensions.width,
    mapHeight: mapDimensions.height,
    gridSize,
    onUpdateToken: handleUpdateToken,
  });

  const evaluateTokenMoveRef = useRef(evaluateTokenMove);
  evaluateTokenMoveRef.current = evaluateTokenMove;

  // Automatically repair any monster tokens on the board that have fallback Guard icons or wrong sizes
  useEffect(() => {
    setTokens(prev => {
      if (!Array.isArray(prev) || prev.length === 0) return prev;
      let changed = false;
      const next = prev.map(t => {
        const repaired = repairMonsterToken(t, compendiumMonsters) as Token;
        if (repaired.url !== t.url || repaired.size !== t.size || repaired.ac !== t.ac || repaired.maxHp !== t.maxHp) {
          changed = true;
          return repaired;
        }
        return t;
      });
      return changed ? next : prev;
    });
  }, [compendiumMonsters]);

  // Full-state synchronization helper for emitting authoritative map, tokens, and lighting to Player View
  const broadcastFullState = useCallback((customMapUrl?: string) => {
    if (!socketRef.current?.connected) return;
    const dims = getMapDimensions();
    const rawUrl = customMapUrl || imageFile || activeSceneInfo?.mapUrl || '';
    const nonBlobSceneUrl = (activeSceneInfo?.mapUrl && !activeSceneInfo.mapUrl.startsWith('blob:'))
      ? activeSceneInfo.mapUrl
      : (activeSceneInfo?.mapThumbnailUrl || '');
    const authoritativeUrl = rawUrl.startsWith('blob:') ? (nonBlobSceneUrl || rawUrl) : rawUrl;
    if (!authoritativeUrl && tokens.length === 0) return;

    const syncedTokens = prepareTokensForSync(tokens, compendiumMonsters, combatTrackerCombatants);

    if (authoritativeUrl && !authoritativeUrl.startsWith('blob:')) {
      socketRef.current.emit('SYNC_IMAGE', authoritativeUrl);
    }
    socketRef.current.emit('SYNC_STATE', {
      imageFile: authoritativeUrl,
      tokens: syncedTokens,
      walls: walls,
      gridSize: gridSize,
      gridOpacity: gridOpacity,
      gridVisible: gridVisible,
      gridOffsetX: gridOffsetX,
      gridOffsetY: gridOffsetY,
      isFogVisible: isFogVisible,
      fogResetKey: fogResetKey,
      reveals: reveals,
      polygonReveals: polygonReveals,
      visionConfig: visionConfig,
      roomAnnotations: roomAnnotations,
      mapRotation: mapRotation,
      boardAnimatedFeatures: boardAnimatedFeatures,
      boardAnimatedEnabled: boardAnimatedEnabled,
      boardWeatherEffect: boardWeatherEffect,
      mapShaderEnabled: mapShaderEnabled,
      mapShaderConfig: activeMapShaderPreset,
      scene3d: scene3d,
      characters: compendiumCharacters,
      combatants: sortedCombatTrackerCombatants,
      combatRound: combatTrackerRound,
      combatTurnIndex: combatTrackerTurnIndex,
      showCombatTracker: showCombatTracker,
      activeSceneInfo: activeSceneInfo ? {
        ...activeSceneInfo,
        mapUrl: authoritativeUrl,
        mapWidth: dims.width || activeSceneInfo.mapWidth,
        mapHeight: dims.height || activeSceneInfo.mapHeight,
      } : {
        mapUrl: authoritativeUrl,
        mapWidth: dims.width,
        mapHeight: dims.height,
      }
    });
  }, [getMapDimensions, imageFile, activeSceneInfo, tokens, compendiumMonsters, combatTrackerCombatants, prepareTokensForSync, walls, gridSize, gridOpacity, gridVisible, gridOffsetX, gridOffsetY, isFogVisible, fogResetKey, reveals, polygonReveals, visionConfig, roomAnnotations, mapRotation, boardAnimatedFeatures, boardAnimatedEnabled, boardWeatherEffect, mapShaderEnabled, activeMapShaderPreset, scene3d, compendiumCharacters, sortedCombatTrackerCombatants, combatTrackerRound, combatTrackerTurnIndex, showCombatTracker]);

  const broadcastFullStateRef = useRef<() => void>(() => {});
  useEffect(() => {
    broadcastFullStateRef.current = broadcastFullState;
  }, [broadcastFullState]);

  // Flag to prevent echoing back token updates initiated remotely by players
  const isRemoteTokenUpdateRef = useRef<boolean>(false);
  const lastRemoteTokenUpdateTimeRef = useRef<number>(0);
  const isInitialTokenMountRef = useRef<boolean>(true);

  // Global failsafe so isDraggingTokenRef never stays stuck true if mouse/touch releases outside browser window
  useEffect(() => {
    const clearDragState = () => {
      if (isDraggingTokenRef.current) {
        isDraggingTokenRef.current = false;
        setIsDraggingToken(false);
      }
    };
    window.addEventListener('pointerup', clearDragState);
    window.addEventListener('blur', clearDragState);
    return () => {
      window.removeEventListener('pointerup', clearDragState);
      window.removeEventListener('blur', clearDragState);
    };
  }, []);

  // Real-time synchronization of DM token updates (conditions, monster spawns, edits, deletions) to Player View
  useEffect(() => {
    const currentSlot = activeMapIdRef.current;
    if (mapsDataRef.current[currentSlot]) {
      mapsDataRef.current[currentSlot].tokens = tokens;
    }
    if (isInitialTokenMountRef.current) {
      isInitialTokenMountRef.current = false;
      return;
    }
    if (isRemoteTokenUpdateRef.current) {
      isRemoteTokenUpdateRef.current = false;
      return;
    }
    // Skip full-array SYNC_TOKENS while actively dragging a token (throttled MOVE_TOKEN handles live movement, and onDragEnd emits SYNC_TOKENS)
    if (isDraggingTokenRef.current) return;
    // Prevent echo loop when tokens were updated remotely by a player within the last 1200ms
    if (Date.now() - lastRemoteTokenUpdateTimeRef.current < 1200) return;
    if (isSwitchingMapSlotRef.current || (Date.now() - lastSlotSwitchTimeRef.current < 1500)) return;
    if (currentSlot !== liveMapIdRef.current) return;
    if (socketRef.current?.connected) {
      const timer = window.setTimeout(() => {
        if (!socketRef.current?.connected || isDraggingTokenRef.current) return;
        if (activeMapIdRef.current !== liveMapIdRef.current) return;
        const syncedTokens = prepareTokensForSync(tokens, compendiumMonsters, combatTrackerCombatants);
        socketRef.current.emit('SYNC_TOKENS', syncedTokens);
      }, 60);
      return () => window.clearTimeout(timer);
    }
  }, [tokens, compendiumMonsters, combatTrackerCombatants, prepareTokensForSync]);

  // Real-time synchronization of board animated features & weather to Player View
  useEffect(() => {
    if (isSwitchingMapSlotRef.current || (Date.now() - lastSlotSwitchTimeRef.current < 1500)) return;
    if (activeMapIdRef.current !== liveMapIdRef.current) return;
    if (socketRef.current?.connected) {
      socketRef.current.emit('SYNC_STATE', {
        boardAnimatedFeatures,
        boardAnimatedEnabled,
        boardWeatherEffect,
        mapShaderEnabled,
        mapShaderConfig: activeMapShaderPreset
      });
    }
  }, [boardAnimatedFeatures, boardAnimatedEnabled, boardWeatherEffect, mapShaderEnabled, activeMapShaderPreset]);

  useEffect(() => {
    activeMapIdRef.current = activeMapId;
  }, [activeMapId]);

  useEffect(() => {
    liveMapIdRef.current = liveMapId;
  }, [liveMapId]);

  // Flag to prevent echoing back updates initiated remotely
  const isRemoteUpdateRef = useRef<boolean>(false);

  const lastRegisteredDdbIdsRef = useRef<string>('');
  const [socketReconnectTick, setSocketReconnectTick] = useState<number>(0);

  // Dedicated permanent socket connection & event handlers for DM view
  useEffect(() => {
    const socket = io({
      transports: ['websocket', 'polling'],
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000
    });
    socketRef.current = socket;
    (window as any).__mistwalkerSocket = socket;
    setSocketInstance(socket);

    socket.on('connect', () => {
      console.log('[DM Socket] Connected to server as ID:', socket.id);
      lastRegisteredDdbIdsRef.current = '';
      setSocketReconnectTick(t => t + 1);
      if (activeMapIdRef.current === liveMapIdRef.current) {
        broadcastFullStateRef.current?.();
      }
      // Clear any stale reload flag without triggering a thundering-herd FORCE_PLAYER_RELOAD
      // on reconnect; live state is already synchronized cleanly via broadcastFullStateRef above.
      try {
        sessionStorage.removeItem('dm_page_reloaded');
      } catch {
        // ignore storage errors
      }
    });

    socket.on('REQUEST_INITIAL_STATE', () => {
      console.log('[DM Socket] Player requested initial state. Pushing live slot state...');
      const currentSlot = activeMapIdRef.current;
      const liveSlot = liveMapIdRef.current;
      if (currentSlot === liveSlot) {
        broadcastFullStateRef.current?.();
      } else {
        const liveData = mapsDataRef.current[liveSlot];
        if (liveData && socketRef.current?.connected) {
          const authUrl = liveData.imageFile || liveData.activeSceneInfo?.mapUrl || '';
          if (authUrl) {
            socketRef.current.emit('SYNC_IMAGE', authUrl);
          }
          socketRef.current.emit('SYNC_STATE', {
            imageFile: authUrl,
            tokens: (liveData.tokens || []).map((t: any) => repairMonsterToken(t)),
            walls: liveData.walls || [],
            gridSize: liveData.gridSize || 50,
            gridOpacity: liveData.gridOpacity ?? 0.3,
            gridVisible: liveData.gridVisible ?? true,
            gridOffsetX: liveData.gridOffsetX || 0,
            gridOffsetY: liveData.gridOffsetY || 0,
            isFogVisible: liveData.isFogVisible ?? true,
            reveals: liveData.reveals || [],
            polygonReveals: liveData.polygonReveals || [],
            visionConfig: liveData.visionConfig,
            roomAnnotations: liveData.roomAnnotations || [],
            mapRotation: liveData.mapRotation || 0,
            boardAnimatedFeatures: liveData.boardAnimatedFeatures || [],
            boardAnimatedEnabled: liveData.boardAnimatedEnabled ?? true,
            boardWeatherEffect: liveData.boardWeatherEffect || 'none',
            scene3d: liveData.scene3d,
            characters: compendiumCharacters,
            activeSceneInfo: liveData.activeSceneInfo ? {
              ...liveData.activeSceneInfo,
              mapUrl: authUrl,
              mapWidth: liveData.activeSceneInfo.mapWidth || liveData.videoSize?.width,
              mapHeight: liveData.activeSceneInfo.mapHeight || liveData.videoSize?.height,
            } : {
              mapUrl: authUrl,
              mapWidth: liveData.videoSize?.width,
              mapHeight: liveData.videoSize?.height,
            }
          });
        }
      }
      emitFullHandoutsSyncRef.current?.();
    });

    let pendingRemoteMoveRafId: number | null = null;
    const pendingRemoteMoves = new Map<string, { x: number; y: number }>();

    socket.on('MOVE_TOKEN', (data: { id: string; x: number; y: number }) => {
      if (data?.id) {
        lastRemoteTokenUpdateTimeRef.current = Date.now();
        const liveSlot = liveMapIdRef.current;
        if (mapsDataRef.current[liveSlot]?.tokens) {
          mapsDataRef.current[liveSlot].tokens = mapsDataRef.current[liveSlot].tokens.map((t: any) =>
            t.id === data.id ? { ...t, x: data.x, y: data.y } : t
          );
        }
        if (activeMapIdRef.current === liveSlot) {
          pendingRemoteMoves.set(data.id, { x: data.x, y: data.y });
          if (pendingRemoteMoveRafId === null) {
            pendingRemoteMoveRafId = requestAnimationFrame(() => {
              pendingRemoteMoveRafId = null;
              if (pendingRemoteMoves.size === 0) return;
              const updates = new Map(pendingRemoteMoves);
              pendingRemoteMoves.clear();
              isRemoteTokenUpdateRef.current = true;
              setTokens(prev => {
                const next = prev.map(t => {
                  const u = updates.get(t.id);
                  return u ? { ...t, x: u.x, y: u.y } : t;
                });
                tokensRef.current = next;
                updates.forEach((pos, movedId) => {
                  const moved = next.find(t => t.id === movedId);
                  if (moved) {
                    evaluateTokenMoveRef.current(moved, pos.x, pos.y);
                  }
                });
                return next;
              });
            });
          }
        }
      }
    });

    socket.on('PLAYER_MOVE_TOKEN', (data: { tokenId?: string; id?: string; x: number; y: number; distanceMovedFt?: number }) => {
      const id = data?.tokenId || data?.id;
      if (id) {
        lastRemoteTokenUpdateTimeRef.current = Date.now();
        console.log('[DM Socket] Live PLAYER_MOVE_TOKEN from player:', id, data.x, data.y, data.distanceMovedFt);
        const liveSlot = liveMapIdRef.current;
        if (mapsDataRef.current[liveSlot]?.tokens) {
          mapsDataRef.current[liveSlot].tokens = mapsDataRef.current[liveSlot].tokens.map((t: any) =>
            t.id === id ? { ...t, x: data.x, y: data.y } : t
          );
        }
        if (activeMapIdRef.current === liveSlot) {
          isRemoteTokenUpdateRef.current = true;
          setTokens(prev => {
            const next = prev.map(t => t.id === id ? { ...t, x: data.x, y: data.y } : t);
            const moved = next.find(t => t.id === id);
            if (moved) {
              evaluateTokenMoveRef.current(moved, data.x, data.y);
            }
            return next;
          });
        }
      }
    });

    socket.on('UPDATE_TOKEN', (data: { id: string; updates: Partial<Token> }) => {
      if (data?.id && data.updates) {
        const liveSlot = liveMapIdRef.current;
        if (mapsDataRef.current[liveSlot]?.tokens) {
          mapsDataRef.current[liveSlot].tokens = mapsDataRef.current[liveSlot].tokens.map((t: any) =>
            t.id === data.id ? repairMonsterToken({ ...t, ...data.updates }) : t
          );
        }
        if (activeMapIdRef.current === liveSlot) {
          isRemoteTokenUpdateRef.current = true;
          setTokens(prev => prev.map(t => t.id === data.id ? (repairMonsterToken({ ...t, ...data.updates }) as Token) : t));
        }
      }
    });

    socket.on('ADD_TOKEN', (newToken: any) => {
      if (!newToken?.id) return;
      const liveSlot = liveMapIdRef.current;
      const repaired = repairMonsterToken(newToken) as any;
      if (mapsDataRef.current[liveSlot]?.tokens && !mapsDataRef.current[liveSlot].tokens.some((t: any) => t.id === repaired.id)) {
        mapsDataRef.current[liveSlot].tokens = [...mapsDataRef.current[liveSlot].tokens, repaired];
      }
      if (activeMapIdRef.current === liveSlot) {
        isRemoteTokenUpdateRef.current = true;
        setTokens(prev => {
          const next = prev.some(t => t.id === repaired.id) ? prev : [...prev, repaired as Token];
          tokensRef.current = next;
          return next;
        });
      }
    });

    socket.on('DELETE_TOKEN', (data: { id: string }) => {
      if (data?.id) {
        const liveSlot = liveMapIdRef.current;
        if (mapsDataRef.current[liveSlot]?.tokens) {
          mapsDataRef.current[liveSlot].tokens = mapsDataRef.current[liveSlot].tokens.filter((t: any) => t.id !== data.id);
        }
        if (activeMapIdRef.current === liveSlot) {
          isRemoteTokenUpdateRef.current = true;
          setTokens(prev => {
            const next = prev.filter(t => t.id !== data.id);
            tokensRef.current = next;
            return next;
          });
        }
      }
    });

    socket.on('SYNC_TOKENS', (syncedTokens: Token[]) => {
      if (Array.isArray(syncedTokens)) {
        console.log('[DM Socket] Live SYNC_TOKENS received:', syncedTokens.length, 'tokens');
        const repaired = syncedTokens.map(t => repairMonsterToken(t) as Token);
        const liveSlot = liveMapIdRef.current;
        if (mapsDataRef.current[liveSlot]) {
          mapsDataRef.current[liveSlot].tokens = repaired;
        }
        if (activeMapIdRef.current === liveSlot) {
          isRemoteTokenUpdateRef.current = true;
          setTokens(repaired);
        }
      }
    });

    socket.on('SYNC_STATE', (state: any) => {
      if (!hasRestoredInitialSessionRef.current && state && (state.imageFile || state.activeSceneInfo?.mapUrl)) {
        hasRestoredInitialSessionRef.current = true;
        const authUrl = state.imageFile || state.activeSceneInfo?.mapUrl;
        if (authUrl && !authUrl.startsWith('blob:')) {
          setImageFile(authUrl);
        }
        if (state.tokens && Array.isArray(state.tokens)) setTokens(state.tokens);
        if (state.walls && Array.isArray(state.walls)) setWalls(state.walls);
        if (state.gridSize) setGridSize(state.gridSize);
        if (state.gridOpacity !== undefined) setGridOpacity(state.gridOpacity);
        if (state.gridVisible !== undefined) setGridVisible(state.gridVisible);
        if (state.isFogVisible !== undefined) setIsFogVisible(state.isFogVisible);
        if (state.reveals) setReveals(state.reveals);
        if (state.polygonReveals) setPolygonReveals(state.polygonReveals);
        if (state.visionConfig) setVisionConfig(state.visionConfig);
        if (state.activeSceneInfo) setActiveSceneInfo(state.activeSceneInfo);
        if (state.effects && Array.isArray(state.effects)) setEffects(state.effects);
        if (typeof state.autoApplyMonsterDamage === 'boolean') setAutoApplyMonsterDamage(state.autoApplyMonsterDamage);
        return;
      }
      if (state?.effects && Array.isArray(state.effects)) {
        setEffects(state.effects);
      }
      if (state?.walls && Array.isArray(state.walls)) {
        const liveSlot = liveMapIdRef.current;
        if (mapsDataRef.current[liveSlot]) {
          mapsDataRef.current[liveSlot].walls = state.walls;
        }
        if (activeMapIdRef.current === liveSlot) {
          isRemoteUpdateRef.current = true;
          setWalls(state.walls);
        }
      }
    });



    socket.on('SYNC_SHAKE', () => {
      triggerShake(false);
    });

    socket.on('MAP_PING', (ping: MapPingItem) => {
      if (ping && typeof ping.x === 'number' && typeof ping.y === 'number') {
        receiveRemotePing(ping);
      }
    });

    socket.on('HANDOUTS_SYNC', (payload) => {
      if (payload) handleRemoteHandoutsSync(payload);
    });

    socket.on('HANDOUT_PRESENT', (presentation) => {
      handleRemoteHandoutPresent(presentation || null);
    });

    socket.on('HANDOUT_RIDDLE_GUESS', (payload) => {
      if (payload?.handoutId && payload?.guess) {
        handleRemoteHandoutRiddleGuess(payload);
      }
    });

    socket.on('HANDOUT_VIEWED', (payload) => {
      if (payload?.handoutId && payload?.characterName) {
        handleRemoteHandoutViewed(payload);
      }
    });

    socket.on('AUDIO_MIXER_SYNC', (mixerState) => {
      if (mixerState) handleRemoteJukeboxSync(mixerState);
    });

    socket.on('SOUNDBOARD_TRIGGER', (padPayload) => {
      if (padPayload?.padId) handleRemoteSoundboardTrigger(padPayload);
    });

    socket.on('SYNC_AUTO_APPLY_MONSTER_DAMAGE', (enabled: boolean) => {
      setAutoApplyMonsterDamage(enabled);
    });

    // Handle player submitting initiative from Player View dialog
    socket.on('SUBMIT_INITIATIVE', (data: { tokenId: string; characterName?: string; initiative: number }) => {
      if (!data?.tokenId || typeof data.initiative !== 'number') return;
      console.log(`[DM Socket] SUBMIT_INITIATIVE from ${data.characterName || data.tokenId}: ${data.initiative}`);
      
      setCombatTrackerCombatants(prev => {
        const existingIdx = prev.findIndex(c => c.tokenId === data.tokenId || c.id === data.tokenId);
        if (existingIdx !== -1) {
          const updated = [...prev];
          updated[existingIdx] = {
            ...updated[existingIdx],
            initiative: data.initiative
          };
          return updated;
        }
        return prev;
      });

      // Also update token locally if present
      setTokens(prev => prev.map(t => t.id === data.tokenId ? { ...t, initiative: data.initiative } : t));

      toast.success(`🎲 ${data.characterName || 'Player'} rolled Initiative: ${data.initiative}!`);
    });

    // Advance turn when player clicks Pass Turn in Player View HUD
    socket.on('PLAYER_END_TURN', (data: { tokenId?: string; name?: string }) => {
      console.log(`[DM Socket] PLAYER_END_TURN from ${data?.name || data?.tokenId}`);
      setCombatTrackerCombatants(currentCombatants => {
        const sorted = [...currentCombatants].sort((a, b) => {
          if (b.initiative !== a.initiative) {
            return b.initiative - a.initiative;
          }
          return 0;
        });

        if (sorted.length === 0) return currentCombatants;

        setCombatTrackerTurnIndex(prevIdx => {
          if (prevIdx >= sorted.length - 1) {
            setCombatTrackerRound(r => r + 1);
            toast.info(`Round ${combatTrackerRound + 1}! Next turn: ${sorted[0]?.name || 'Combatant'}`);
            return 0;
          }
          const nextIdx = prevIdx + 1;
          toast.info(`Next turn: ${sorted[nextIdx]?.name || 'Combatant'}`);
          return nextIdx;
        });

        return currentCombatants;
      });
    });

    // Receive applied token mutations (heals, monster damage from players, etc.)
    socket.on('APPLY_TOKEN_MUTATION', (data: {
      sourceTokenId?: string;
      sourceName?: string;
      targetTokenId: string;
      targetName?: string;
      actionName?: string;
      deltaHp: number;
    }) => {
      console.log('[DM Socket] APPLY_TOKEN_MUTATION received:', data);
      setTokens(prev => {
        const next = prev.map(t => {
          if (t.id === data.targetTokenId) {
            const current = typeof t.currentHp === 'number' ? t.currentHp : (t.hp || 10);
            const max = typeof t.maxHp === 'number' ? t.maxHp : (t.hp || 10);
            const nextHp = Math.max(0, Math.min(max, current + data.deltaHp));
            return { ...t, currentHp: nextHp, hp: nextHp };
          }
          return t;
        });
        const activeId = activeMapIdRef.current;
        if (mapsDataRef.current[activeId]) {
          mapsDataRef.current[activeId].tokens = next;
        }
        return next;
      });

      setCombatTrackerCombatants(prev => prev.map(c =>
        c.id === data.targetTokenId || (c as any).tokenId === data.targetTokenId || c.name.toLowerCase() === (data.targetName || '').toLowerCase()
          ? {
              ...c,
              currentHp: Math.max(0, Math.min(c.maxHp || 10, (c.currentHp ?? c.maxHp ?? 10) + data.deltaHp))
            }
          : c
      ));

      if (data.deltaHp < 0) {
        toast.error(`💥 ${data.sourceName || 'Player'} hit ${data.targetName || 'Monster'} for ${Math.abs(data.deltaHp)} damage!`, {
          description: `Action: ${data.actionName || 'Attack'}`
        });
      } else if (data.deltaHp > 0) {
        toast.success(`💚 ${data.sourceName || 'Player'} healed ${data.targetName || 'Token'} for +${data.deltaHp} HP!`, {
          description: `Action: ${data.actionName || 'Heal'}`
        });
      }
    });

    // Receive monster damage report when auto-damage is disabled
    socket.on('MONSTER_DAMAGE_REPORT', (data: {
      sourceTokenId?: string;
      sourceName?: string;
      targetTokenId: string;
      targetName?: string;
      actionName?: string;
      deltaHp: number;
    }) => {
      console.log('[DM Socket] MONSTER_DAMAGE_REPORT received (Manual Mode):', data);
      toast.warning(`🎯 ${data.sourceName || 'Player'} rolled ${Math.abs(data.deltaHp)} damage on ${data.targetName || 'Monster'}`, {
        description: `Action: ${data.actionName || 'Attack'}. Auto-damage is OFF. Click below to apply.`,
        action: {
          label: `Apply -${Math.abs(data.deltaHp)} HP`,
          onClick: () => {
            if (socketRef.current?.connected) {
              socketRef.current.emit('APPROVE_TOKEN_MUTATION', {
                targetTokenId: data.targetTokenId,
                deltaHp: data.deltaHp
              });
            }
          }
        },
        duration: 10000
      });
    });

    // Full party initial D&D Beyond synchronization on socket connection or campaign switch
    socket.on('DDB_CAMPAIGN_SYNC_INIT', (data: {
      campaignId: string;
      characters: Array<{
        id: string;
        name: string;
        currentHp: number;
        maxHp: number;
        tempHp: number;
        ac: number;
        race?: string;
        classLevel?: string;
        playerName?: string;
        avatarUrl?: string;
        readonlyUrl?: string;
        stats?: any;
        speed?: string;
      }>;
    }) => {
      if (!data.characters || data.characters.length === 0) return;
      console.log(`[DM Socket] ⚡ D&D Beyond Initial Sync for ${data.characters.length} characters`);
      const privateChars = data.characters.filter((c: any) => c.isPrivate);
      if (privateChars.length > 0 && !(window as any).__ddbPrivateNoticeShown) {
        (window as any).__ddbPrivateNoticeShown = true;
        toast.warning(`${privateChars.length} D&D Beyond character${privateChars.length > 1 ? 's have' : ' has'} Private profiles: ${privateChars.map((c: any) => c.name).join(', ')}`, {
          description: 'Have players set Character Privacy to Public on D&D Beyond for full player sheet access.',
          duration: 8000
        });
      }

      // 1. Update compendium characters and persist to Firestore
      setCompendiumCharacters(prev => {
        const next = [...prev];
        const toSave: Character[] = [];

        data.characters.forEach((d: any) => {
          const dId = String(d.id);
          const dName = (d.name || '').trim();
          const existingIdx = next.findIndex(c =>
            isDdbMatch(c.name, c.id, (c as any).ddbCharacterId, dId, dName)
          );
          const resolvedCamp = resolveCharacterCampaign({
            ddbCharacterId: dId,
            ddbCampaignId: d.campaignId,
            ddbCampaignTitle: d.campaignTitle,
            name: dName
          });

          if (existingIdx >= 0) {
            const existing = next[existingIdx];
            const updated: Character = {
              ...existing,
              ddbCharacterId: dId,
              ddbCampaignId: d.campaignId || existing.ddbCampaignId || resolvedCamp.campaignId,
              ddbCampaignTitle: (d.campaignTitle && d.campaignTitle !== 'My Campaigns' ? d.campaignTitle : undefined) || existing.ddbCampaignTitle || resolvedCamp.campaignTitle,
              playerName: d.playerName || existing.playerName,
              hp: d.currentHp,
              maxHp: d.maxHp,
              tempHp: d.tempHp || 0,
              ac: d.ac || existing.ac || 10,
              avatarUrl: existing.avatarUrl || d.avatarUrl || getCharacterTokenUrl(dName),
              updatedAt: Date.now()
            };
            next[existingIdx] = updated;
            toSave.push(updated);
          } else {
            const newChar: Character = {
              id: `char_ddb_${dId}`,
              ddbCharacterId: dId,
              ddbCampaignId: resolvedCamp.campaignId,
              ddbCampaignTitle: resolvedCamp.campaignTitle,
              playerName: d.playerName || 'Player',
              name: d.name,
              race: d.race || 'Humanoid',
              classLevel: d.classLevel || 'Level 1',
              alignment: 'Neutral',
              avatarUrl: d.avatarUrl || getCharacterTokenUrl(dName),
              ac: d.ac || 10,
              hp: d.currentHp,
              maxHp: d.maxHp,
              tempHp: d.tempHp || 0,
              speed: d.speed || '30 ft.',
              stats: d.stats || { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
              features: [],
              spells: [],
              notes: `Imported from D&D Beyond Campaign "${resolvedCamp.campaignTitle}" (Player: ${d.playerName || 'Player'}). Direct URL: ${d.readonlyUrl || ''}`,
              createdAt: Date.now(),
              updatedAt: Date.now()
            };
            next.push(newChar);
            toSave.push(newChar);
          }
        });

        toSave.forEach(char => {
          saveCharacter(char).catch(err =>
            console.warn('[D&D Beyond Socket Init] Failed to persist character:', char.name, err)
          );
        });

        return next;
      });

      // 2. Update tokens on the board
      setTokens(prev => {
        let changed = false;
        const next = prev.map(t => {
          const match = data.characters.find((d: any) =>
            isDdbMatch(t.name, (t as any).characterId || t.id, (t as any).ddbCharacterId, String(d.id), (d.name || '').trim())
          );

          if (match) {
            changed = true;
            return {
              ...t,
              ddbCharacterId: String(match.id),
              hp: match.currentHp,
              currentHp: match.currentHp,
              maxHp: match.maxHp,
              tempHp: match.tempHp || 0,
              ac: match.ac || t.ac
            };
          }
          return t;
        });

        if (changed) {
          const currentMap = activeMapIdRef.current;
          if (mapsDataRef.current[currentMap]) {
            mapsDataRef.current[currentMap].tokens = next;
          }
          if (socketRef.current?.connected && (currentMap === liveMapIdRef.current)) {
            socketRef.current.emit('SYNC_TOKENS', next);
          }
        }
        return next;
      });
    });

    // Real-time D&D Beyond HP synchronization
    socket.on('DDB_CHARACTER_HP_CHANGED', (data: {
      characterId: string | number;
      name: string;
      currentHp: number;
      maxHp: number;
      tempHp: number;
      previousHp: number;
      timestamp: number;
    }) => {
      console.log(`[DM Socket] ⚡ D&D Beyond HP Update: ${data.name} -> ${data.currentHp}/${data.maxHp} (temp: ${data.tempHp})`);
      const charIdStr = String(data.characterId);
      const ddbName = (data.name || '').trim();

      // 1. Update character in compendiumCharacters state and persist to Firestore
      let updatedCharToSave: Character | null = null;
      setCompendiumCharacters(prev => {
        let matched = false;
        const next = prev.map(c => {
          const isMatch = isDdbMatch(c.name, c.id, (c as any).ddbCharacterId, charIdStr, ddbName);
          if (isMatch) {
            matched = true;
            const updated: Character = {
              ...c,
              ddbCharacterId: charIdStr,
              hp: data.currentHp,
              maxHp: data.maxHp,
              tempHp: data.tempHp || 0,
              updatedAt: Date.now()
            };
            updatedCharToSave = updated;
            return updated;
          }
          return c;
        });

        if (!matched) {
          const newChar: Character = {
            id: `char_ddb_${charIdStr}`,
            ddbCharacterId: charIdStr,
            name: data.name,
            race: 'Humanoid',
            classLevel: 'Level 1',
            alignment: 'Neutral',
            avatarUrl: getCharacterTokenUrl(data.name),
            ac: 10,
            hp: data.currentHp,
            maxHp: data.maxHp,
            tempHp: data.tempHp || 0,
            speed: '30 ft.',
            stats: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
            features: [],
            spells: [],
            notes: `Auto-created from D&D Beyond sync`,
            createdAt: Date.now(),
            updatedAt: Date.now()
          };
          updatedCharToSave = newChar;
          next.push(newChar);
        }

        if (updatedCharToSave) {
          saveCharacter(updatedCharToSave).catch(err =>
            console.warn('[D&D Beyond Socket HP] Failed to persist character:', (updatedCharToSave as Character).name, err)
          );
        }

        return next;
      });

      // 2. Update matching tokens on canvas
      setTokens(prev => {
        let changed = false;
        const next = prev.map(t => {
          const isMatch = isDdbMatch(t.name, (t as any).characterId || t.id, (t as any).ddbCharacterId, charIdStr, ddbName);
          if (isMatch) {
            changed = true;
            return {
              ...t,
              ddbCharacterId: charIdStr,
              hp: data.currentHp,
              currentHp: data.currentHp,
              maxHp: data.maxHp,
              tempHp: data.tempHp || 0
            };
          }
          return t;
        });

        if (changed) {
          const currentMap = activeMapIdRef.current;
          if (mapsDataRef.current[currentMap]) {
            mapsDataRef.current[currentMap].tokens = next;
          }
          // Broadcast updated tokens to connected players only if currentMap is liveMapId
          if (socketRef.current?.connected && (currentMap === liveMapIdRef.current)) {
            socketRef.current.emit('SYNC_TOKENS', next);
          }
        }
        return next;
      });

      toast.info(`🎲 D&D Beyond: ${data.name}'s HP changed to ${data.currentHp}/${data.maxHp}`, {
        duration: 3500
      });
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  // Real-time automatic D&D Beyond HP registration for all active characters and tokens (deduplicated by ID set)
  useEffect(() => {
    const ddbIdSet = new Set<string>();
    tokens.forEach((t: any) => {
      if (t.ddbCharacterId) ddbIdSet.add(String(t.ddbCharacterId).trim());
    });
    compendiumCharacters.forEach((c: any) => {
      if (c.ddbCharacterId) ddbIdSet.add(String(c.ddbCharacterId).trim());
    });

    const ddbIds = Array.from(ddbIdSet).filter(id => id && !isNaN(Number(id))).sort();
    const ddbIdsKey = ddbIds.join(',');
    if (ddbIds.length > 0 && ddbIdsKey !== lastRegisteredDdbIdsRef.current) {
      lastRegisteredDdbIdsRef.current = ddbIdsKey;
      fetch('/api/ddb/monitor-characters', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ characterIds: ddbIds })
      }).catch(err => console.warn('[App] D&D Beyond monitor registration note:', err));
    }
  }, [tokens, compendiumCharacters, socketReconnectTick]);

  // D&D Beyond HP refresh is handled server-side by DdbHpSyncDaemon and pushed via Socket.IO
  // (removed redundant 4s client POST /api/ddb/campaigns/poll-now storm).

  // Automated debounced live-streaming of fog reveals, dynamic lighting, walls, and scene state
  const isInitialMountRef = useRef<boolean>(true);
  useEffect(() => {
    if (isInitialMountRef.current) {
      isInitialMountRef.current = false;
      return;
    }
    if (isRemoteUpdateRef.current) {
      isRemoteUpdateRef.current = false;
      return;
    }
    // CRITICAL: Do NOT broadcast to players if DM is switching slots or editing a slot that is not the live slot!
    if (isSwitchingMapSlotRef.current || (Date.now() - lastSlotSwitchTimeRef.current < 1500)) return;
    if (activeMapIdRef.current !== liveMapIdRef.current) return;

    if (!socketRef.current?.connected) return;
    if (!imageFile && !activeSceneInfo?.mapUrl) return;

    const timer = setTimeout(() => {
      // Re-check slot switch guard inside timer callback
      if (isSwitchingMapSlotRef.current || (Date.now() - lastSlotSwitchTimeRef.current < 1500)) return;
      if (activeMapIdRef.current !== liveMapIdRef.current) return;
      broadcastFullStateRef.current?.();
    }, 150);

    return () => clearTimeout(timer);
  }, [reveals, polygonReveals, isFogVisible, fogResetKey, visionConfig, walls, gridSize, gridOpacity, gridVisible, mapRotation, scene3d]);

  // Manual "Force Sync to Players" action
  const handleForceSyncToPlayers = useCallback(() => {
    const currentSlot = activeMapIdRef.current as 'DM1' | 'DM2' | 'DM3';
    setLiveMapId(currentSlot);
    liveMapIdRef.current = currentSlot;

    // Reset switching flags so force sync broadcast goes through cleanly
    isSwitchingMapSlotRef.current = false;
    lastSlotSwitchTimeRef.current = 0;

    const syncedTokens = prepareTokensForSync(tokens, compendiumMonsters, combatTrackerCombatants);
    setTokens(syncedTokens);

    // Save to mapsDataRef so it is always current
    mapsDataRef.current[currentSlot] = {
      imageFile,
      mapType,
      videoSize,
      mapRotation,
      stageScale,
      stagePos,
      reveals,
      polygonReveals,
      isFogVisible,
      tokens: syncedTokens,
      gridVisible,
      gridOpacity,
      gridSize,
      gridOffsetX,
      gridOffsetY,
      boardAnimatedFeatures,
      boardAnimatedEnabled,
      boardWeatherEffect,
      walls,
      visionConfig,
      roomAnnotations,
      scene3d,
      activeSceneInfo,
      activeDmNotes
    };

    broadcastFullState();
    if (socketRef.current?.connected) {
      socketRef.current.emit('SYNC_TOKENS', syncedTokens);
      socketRef.current.emit('SYNC_COMBAT_STATE', {
        combatants: sortedCombatTrackerCombatants,
        round: combatTrackerRound,
        turnIndex: combatTrackerTurnIndex,
        showCombatTracker: showCombatTracker
      });
    }

    const dims = getMapDimensions();
    const authoritativeUrl = imageFile || activeSceneInfo?.mapUrl || '';
    if (activeSceneInfo) {
      publishActiveSession({
        sessionId: 'current',
        campaignId: activeSceneInfo.campaignId,
        chapterId: activeSceneInfo.chapterId,
        sceneId: activeSceneInfo.sceneId,
        sceneTitle: activeSceneInfo.sceneTitle,
        mapUrl: authoritativeUrl,
        mapThumbnailUrl: activeSceneInfo.mapThumbnailUrl,
        mapWidth: activeSceneInfo.mapWidth || dims.width,
        mapHeight: activeSceneInfo.mapHeight || dims.height,
        dmNotes: activeDmNotes,
        tokens: syncedTokens as any,
        gridSize: gridSize,
        gridOpacity: gridOpacity,
        isFogVisible: isFogVisible,
        walls: walls,
        visionConfig: visionConfig,
        roomAnnotations: roomAnnotations,
        scene3d: scene3d,
        updatedAt: Date.now()
      }).catch(console.warn);
    }
    toast.success(`Force-synced ${currentSlot} to Player View!`);
  }, [broadcastFullState, getMapDimensions, imageFile, activeSceneInfo, activeDmNotes, tokens, compendiumMonsters, combatTrackerCombatants, prepareTokensForSync, sortedCombatTrackerCombatants, combatTrackerRound, combatTrackerTurnIndex, showCombatTracker, gridSize, gridOpacity, isFogVisible, walls, visionConfig, roomAnnotations, scene3d, mapType, videoSize, mapRotation, stageScale, stagePos, reveals, polygonReveals, gridVisible, gridOffsetX, gridOffsetY, boardAnimatedFeatures, boardAnimatedEnabled, boardWeatherEffect]);

  // Track DM browser refresh so player browsers are automatically reloaded
  useEffect(() => {
    const handleBeforeUnload = () => {
      sessionStorage.setItem('dm_page_reloaded', 'true');
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, []);

  // Suppress browser default right-click context menu in DM mode (matching Player View)
  useEffect(() => {
    const handleGlobalContextMenu = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      // Allow browser context menu only within editable text fields for copy/paste
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
        return;
      }
      e.preventDefault();
    };
    window.addEventListener('contextmenu', handleGlobalContextMenu);
    return () => window.removeEventListener('contextmenu', handleGlobalContextMenu);
  }, []);

  const handleReloadPlayers = useCallback(() => {
    if (socketRef.current?.connected) {
      socketRef.current.emit('DM_BROWSER_REFRESHED');
      toast.success('Sent reload command to all connected player browsers');
    }
  }, []);

  const handleSpawnMonsterToken = useCallback((tokenData: {
    name: string;
    avatarUrl: string;
    hp: number;
    ac: number;
    size: number;
    polygonPoints?: number[];
    customMonsterData?: Monster;
  }) => {
    const hasPolygon = Boolean(tokenData.polygonPoints && tokenData.polygonPoints.length >= 6);
    const { width: mapW, height: mapH } = hasPolygon ? getMapDimensions() : { width: 0, height: 0 };
    const fallbackBaseX = 350 + Math.floor(Math.random() * 80);
    const fallbackBaseY = 350 + Math.floor(Math.random() * 80);

    setTokens(prev => {
      const tokenSize = tokenData.size || 1;
      let spawnX: number;
      let spawnY: number;

      const polyPos = hasPolygon
        ? findTokenSpawnPositionInPolygon({
            polygonPoints: tokenData.polygonPoints!,
            mapW,
            mapH,
            tokenSize,
            gridSize: gridSize || 50,
            gridOffsetX,
            gridOffsetY,
            existingTokens: prev,
          })
        : null;

      if (polyPos) {
        spawnX = polyPos.x;
        spawnY = polyPos.y;
      } else {
        const step = Math.max(45, gridSize || 50);
        const nearbyCount = prev.filter(t => Math.abs(t.x - fallbackBaseX) < step * 2.5 && Math.abs(t.y - fallbackBaseY) < step * 2.5).length;
        const col = nearbyCount % 3;
        const row = Math.floor(nearbyCount / 3);
        spawnX = fallbackBaseX + col * step;
        spawnY = fallbackBaseY + row * step;
      }

      const rawToken: Token = {
        id: `token_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        name: tokenData.name,
        url: tokenData.avatarUrl,
        avatarUrl: tokenData.avatarUrl,
        x: spawnX,
        y: spawnY,
        size: tokenSize,
        hp: tokenData.hp,
        maxHp: tokenData.hp,
        currentHp: tokenData.hp,
        ac: tokenData.ac,
        isPlayer: false,
        isMonster: true,
        category: 'monster',
        visionEnabled: false,
        visionRadius: 0,
        ...(tokenData.customMonsterData ? {
          monsterId: tokenData.customMonsterData.monsterId,
          customMonsterData: tokenData.customMonsterData
        } : {})
      };
      const repaired = repairMonsterToken(rawToken, compendiumMonsters) as Token;
      if (needsMonsterTokenRender({ name: repaired.name, avatarUrl: repaired.url })) {
        const baseMonster: Monster = tokenData.customMonsterData || {
          monsterId: `monster_${repaired.name.replace(/\s+\d+$/, '').trim().toLowerCase().replace(/[^a-z0-9]/g, '_')}`,
          name: repaired.name.replace(/\s+\d+$/, '').trim(),
          size: repaired.size >= 4 ? 'Gargantuan' : repaired.size === 3 ? 'Huge' : repaired.size === 2 ? 'Large' : 'Medium',
          type: 'Creature',
          alignment: 'Unaligned',
          ac: repaired.ac || 13,
          hp: repaired.hp || 35,
          hpFormula: '',
          speed: '30 ft.',
          initiativeBonus: 1,
          str: 14,
          dex: 12,
          con: 14,
          int: 10,
          wis: 11,
          cha: 10,
          challenge: '1',
          proficiencyBonus: 2,
          avatarUrl: repaired.url,
          actions: [],
          source: 'Encounter Notes'
        };
        ensureMonsterTokenRenderedAndSaved(baseMonster, (saved) => {
          if (saved.avatarUrl) {
            setTokens(curr => curr.map(t =>
              t.id === repaired.id ? { ...t, url: saved.avatarUrl!, avatarUrl: saved.avatarUrl! } : t
            ));
          }
        }).catch(() => {});
      }
      return [...prev, repaired];
    });
  }, [getMapDimensions, gridSize, gridOffsetX, gridOffsetY, compendiumMonsters]);

  const handleSpawnAllyToken = useCallback((tokenData: {
    name: string;
    avatarUrl: string;
    hp: number;
    ac: number;
    size: number;
    category?: 'ally';
    allyId?: string;
  }) => {
    const baseSpawnX = 350 + Math.floor(Math.random() * 80);
    const baseSpawnY = 350 + Math.floor(Math.random() * 80);

    setTokens(prev => {
      const step = Math.max(45, gridSize || 50);
      const nearbyCount = prev.filter(t => Math.abs(t.x - baseSpawnX) < step * 2.5 && Math.abs(t.y - baseSpawnY) < step * 2.5).length;
      const offsetX = (nearbyCount % 3) * step;
      const offsetY = Math.floor(nearbyCount / 3) * step;

      const newToken: Token = {
        id: `token_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        name: tokenData.name,
        url: tokenData.avatarUrl,
        x: baseSpawnX + offsetX,
        y: baseSpawnY + offsetY,
        size: tokenData.size || 1,
        hp: tokenData.hp,
        maxHp: tokenData.hp,
        currentHp: tokenData.hp,
        ac: tokenData.ac,
        isPlayer: false,
        isMonster: false,
        category: 'ally',
        visionEnabled: true,
        visionRadius: 60,
        ...(tokenData.allyId ? { allyId: tokenData.allyId } : {})
      };
      return [...prev, newToken];
    });
  }, [gridSize]);
  



  // Campaign & Active Session Firestore subscriptions are managed by useCampaignSubscriptions()



  // Subscribe to persistent Uploaded Assets (maps, tokens, etc.) from Firebase
  useEffect(() => {
    const unsub = subscribeToUploadedAssets('all', (assets) => {
      const maps = assets.filter(a => a.type === 'map');
      const tokens = assets.filter(a => a.type === 'token');
      setUploadedMaps(maps);
      setCustomTokens(tokens.map(t => ({
        id: t.assetId,
        name: t.name,
        url: t.url,
        size: t.size || 1
      })));
    });
    return () => unsub();
  }, []);

  // Load Scene from Campaign Builder or Main Loader
  const handleLoadSceneFromCampaign = async (scene: Scene, campaignId: string, chapterId: string, targetView?: 'DM1' | 'DM2' | 'DM3') => {
    if (targetView && activeMapId !== targetView) {
      handleMapSwitch(targetView);
    }
    setUnsavedSceneBackup(null);
    setUnsavedSceneBackupWasCrash(false);
    isSceneSavedRef.current = true;
    
    // Clear existing annotations to start fresh
    setRoomAnnotations([]);
    setCurrentZonePolygonPoints([]);

    // 1. Immediate optimistic map display: pre-resolve potentially dead blobs, locals, or thumbnails first
    const targetSlot = (targetView || activeMapIdRef.current) as 'DM1' | 'DM2' | 'DM3';
    let fullResUrl = '';

    setMapLoadingState({
      isLoading: true,
      sceneTitle: scene.sceneTitle || 'Battlemap',
      campaignTitle: campaignId !== '__arena__' ? (chapterId ? `Chapter: ${chapterId}` : 'Campaign Scene') : 'Battle Arena',
      phase: 'resolving',
      slotName: targetSlot
    });

    // Check in-memory sync cache first (0ms instantaneous lookup)
    const memCached = getMemoryAssetSync(`scene_${scene.sceneId}`) ||
      (scene.mapUrl ? getMemoryAssetSync(scene.mapUrl.replace('local:', '')) : null) ||
      (scene.sceneTitle ? getMemoryAssetSync(scene.sceneTitle) : null);
    if (memCached && memCached !== scene.mapThumbnailUrl) {
      fullResUrl = memCached;
    }

    // Known canonical maps auto-resolution (e.g. Tomb of Valin Sarnaster)
    if (!fullResUrl && (scene.sceneId === 'scene-mvzhib38' || scene.sceneTitle?.toLowerCase().includes('valin sarnaster') || scene.sceneTitle?.toLowerCase().includes('tomb of valin'))) {
      fullResUrl = '/uploads/tomb_of_valin_sarnaster.jpg';
    }

    const isDataThumbnailUrl = (u?: string) => Boolean(u && u.startsWith('data:') && u.length < 150000);
    const isPotentiallyDeadOrLocal = !fullResUrl && (!scene.mapUrl ||
      scene.mapUrl.startsWith('blob:') ||
      scene.mapUrl.startsWith('local:') ||
      (isDataThumbnailUrl(scene.mapThumbnailUrl) && scene.mapUrl === scene.mapThumbnailUrl));

    if (isPotentiallyDeadOrLocal) {
      // Resolve authoritative map source first so we never flash a dead blob or pixelated thumbnail
      try {
        fullResUrl = await resolveMapSource(scene, uploadedMaps);
      } catch (err) {
        console.warn('[CampaignBuilder] resolveMapSource error:', err);
      }
    }

    // STRICT: Never fall back to a low-res base64 mapThumbnailUrl as full battlemap!
    const candidateUrl = fullResUrl || scene.mapUrl || '';
    const isThumbnail = Boolean(
      (isDataThumbnailUrl(scene.mapThumbnailUrl) && candidateUrl === scene.mapThumbnailUrl) ||
      isDataThumbnailUrl(candidateUrl)
    );
    const effectiveMapUrl = (!isThumbnail && !candidateUrl.startsWith('local:')) ? candidateUrl : '';

    if (effectiveMapUrl) {
      setMapLoadingState(prev => ({ ...prev, phase: 'decoding' }));
      const isVideo = isVideoAsset(effectiveMapUrl) || isVideoAsset(scene.mapUrl);
      setMapType(isVideo ? 'video' : 'image');
      setImageFile(effectiveMapUrl);
      if (isVideo) {
        if (scene.mapWidth && scene.mapHeight) {
          setVideoSize({ width: scene.mapWidth, height: scene.mapHeight });
        } else {
          getVideoNaturalDimensions(effectiveMapUrl).then(vDims => {
            if (vDims.width > 0 && vDims.height > 0) {
              setVideoSize({ width: vDims.width, height: vDims.height });
            }
          });
        }
      }
    } else {
      console.warn('[CampaignBuilder] Scene full-res map not immediately available; activating grid canvas to keep DM in editor...');
      const fallbackGridSvg = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
        '<svg width="1920" height="1080" xmlns="http://www.w3.org/2000/svg"><rect width="100%" height="100%" fill="#12151e"/><defs><pattern id="grid" width="50" height="50" patternUnits="userSpaceOnUse"><path d="M 50 0 L 0 0 0 50" fill="none" stroke="#262b3d" stroke-width="1"/></pattern></defs><rect width="100%" height="100%" fill="url(#grid)"/><text x="50%" y="50%" font-family="monospace" font-size="24" fill="#64748b" text-anchor="middle">' + (scene.sceneTitle || 'Tactical Battlemap') + ' (Click Re-link Map to upload image)</text></svg>'
      );
      setMapType('image');
      setImageFile(fallbackGridSvg);
    }

    // If not already resolved via isPotentiallyDeadOrLocal, run background resolution check
    if (!fullResUrl && (scene.mapUrl || scene.sceneTitle || scene.sceneId)) {
      setMapLoadingState(prev => ({ ...prev, phase: 'streaming' }));
      try {
        const resolvedMapUrl = await resolveMapSource(scene, uploadedMaps);
        const bestUrl = resolvedMapUrl || scene.mapUrl || '';
        const isBestThumb = Boolean(
          (isDataThumbnailUrl(scene.mapThumbnailUrl) && bestUrl === scene.mapThumbnailUrl) ||
          isDataThumbnailUrl(bestUrl)
        );
        // CRITICAL: Never replace effectiveMapUrl with a thumbnail or data URL!
        if (bestUrl && bestUrl !== effectiveMapUrl && !bestUrl.startsWith('local:') && !isBestThumb) {
          fullResUrl = bestUrl;
          const isVideo = isVideoAsset(bestUrl) || isVideoAsset(scene.mapUrl);
          setMapType(isVideo ? 'video' : 'image');
          setImageFile(bestUrl);
        }
      } catch (err) {
        console.warn('[CampaignBuilder] Background resolveMapSource completed with warning:', err);
      }
    }

    // 2. Load Tokens
    let tokenSource = scene.tokens;
    if (scene.sceneId === DEMO_GV_SCENE.sceneId && !Array.isArray(tokenSource)) {
      tokenSource = DEMO_GV_TOKENS;
    }
    let loadedTokens: any[] = [];
    if (tokenSource && Array.isArray(tokenSource)) {
      loadedTokens = tokenSource.map((t: any) => {
        const isCond = Boolean(t.isCondition);
        const isAlly = t.category === 'ally' || Boolean(t.allyId);
        const isMonster = !isCond && !isAlly && (t.isMonster === true || t.category === 'monster' || t.isPlayer === false || isMonsterToken(t));
        const effectiveTokenAvatar = t.url || t.avatarUrl || t.customMonsterData?.avatarUrl || (isMonster ? '' : 'https://img1.wsimg.com/isteam/ip/ae0194f8-656a-49f5-ac8e-6a453300a6df/Varrak.png/:/rs=w:1440,h:1440');
        const rawTok = {
          ...t,
          id: t.id,
          name: t.name,
          url: effectiveTokenAvatar,
          avatarUrl: effectiveTokenAvatar,
          x: t.x ?? 300,
          y: t.y ?? 300,
          size: t.size || (isCond ? 0.5 : 1),
          hp: t.hp,
          maxHp: t.maxHp ?? t.hp,
          currentHp: t.currentHp ?? t.hp,
          tempHp: t.tempHp,
          ac: t.ac,
          conditions: Array.isArray(t.conditions) ? t.conditions : undefined,
          hidden: t.hidden,
          isCondition: isCond,
          isPlayer: !isMonster && !isAlly && !isCond,
          isMonster: isMonster,
          category: isCond ? 'custom' : isMonster ? 'monster' : isAlly ? 'ally' : (t.category || 'character'),
          visionEnabled: isCond || isMonster ? false : (t.visionEnabled ?? true),
          visionRadius: isCond || isMonster ? 0 : (t.visionRadius ?? 60),
          visionAngle: t.visionAngle
        };
        return repairMonsterToken(rawTok, compendiumMonsters);
      });
      tokensRef.current = loadedTokens;
      setTokens(loadedTokens);
    } else {
      tokensRef.current = [];
      setTokens([]);
    }

    // 3. Grid & Fog configuration (restores full scene bundle with safe fallbacks)
    if (scene.gridSize) setGridSize(scene.gridSize);
    if (scene.gridOpacity !== undefined) setGridOpacity(scene.gridOpacity);
    if (scene.gridVisible !== undefined) setGridVisible(scene.gridVisible); else setGridVisible(true);
    if (scene.gridOffsetX !== undefined) setGridOffsetX(scene.gridOffsetX); else setGridOffsetX(0);
    if (scene.gridOffsetY !== undefined) setGridOffsetY(scene.gridOffsetY); else setGridOffsetY(0);

    // 3.5 Fog of War exploration status & brush/polygon reveals
    if (scene.isFogVisible !== undefined) setIsFogVisible(scene.isFogVisible);
    const loadedReveals = (scene.reveals && Array.isArray(scene.reveals)) ? scene.reveals : [];
    const loadedPolygonReveals = (scene.polygonReveals && Array.isArray(scene.polygonReveals)) ? scene.polygonReveals : [];
    setReveals(loadedReveals);
    setPolygonReveals(loadedPolygonReveals);
    if (scene.fogResetKey) setFogResetKey(scene.fogResetKey);

    // 3.6 Map orientation
    const loadedRotation = scene.mapRotation || 0;
    setMapRotation(loadedRotation);

    // 4. Walls, Doors, Windows & Vision
    if (scene.walls && Array.isArray(scene.walls)) {
      setWalls(scene.walls.map((w) => normalizeArenaWallSegment(w)));
      setSelectedWallId(null);
      setWallDrawStart(null);
    } else {
      setWalls([]);
      setSelectedWallId(null);
      setWallDrawStart(null);
    }
    if (scene.visionConfig) {
      setVisionConfig(scene.visionConfig);
    }
    if (campaignId === '__arena__') {
      setCampaignMode('creator');
    }

    // 5. Load Room Annotations, Polygon Zones & Map Labels (directly tied to the scene bundle)
    let annotationSource = scene.roomAnnotations;
    if (scene.sceneId === DEMO_GV_SCENE.sceneId && (!Array.isArray(annotationSource) || annotationSource.length === 0)) {
      annotationSource = DEMO_GV_ROOM_ZONES;
    }
    let loadedAnnotations: RoomAnnotation[] = [];
    if (annotationSource && Array.isArray(annotationSource) && annotationSource.length > 0) {
      const mapped = normalizeRoomAnnotations(annotationSource, scene.sceneId, campaignId);
      loadedAnnotations = mapped;
      roomAnnotationsRef.current = mapped;
      setRoomAnnotations(mapped);
      if (mapsDataRef.current[targetSlot]) {
        mapsDataRef.current[targetSlot].roomAnnotations = mapped;
      }
    } else if (campaignId !== '__arena__') {
      // Fallback if scene.roomAnnotations is empty or missing (e.g. legacy scenes stored in mapZones)
      fetchMapZones(campaignId, scene.sceneId)
        .then(zones => {
          if (zones && zones.length > 0) {
            const mapped = normalizeRoomAnnotations(zones, scene.sceneId, campaignId);
            roomAnnotationsRef.current = mapped;
            setRoomAnnotations(mapped);
            if (mapsDataRef.current[targetSlot]) {
              mapsDataRef.current[targetSlot].roomAnnotations = mapped;
            }
            // Auto-persist back onto the scene document so future loads find them directly on the scene
            saveSceneToCampaign(campaignId, chapterId, { ...scene, roomAnnotations: mapped }).catch(console.warn);
          } else {
            roomAnnotationsRef.current = [];
            setRoomAnnotations([]);
            if (mapsDataRef.current[targetSlot]) {
              mapsDataRef.current[targetSlot].roomAnnotations = [];
            }
          }
        })
        .catch(() => {
          roomAnnotationsRef.current = [];
          setRoomAnnotations([]);
        });
    } else {
      roomAnnotationsRef.current = [];
      setRoomAnnotations([]);
      if (mapsDataRef.current[targetSlot]) {
        mapsDataRef.current[targetSlot].roomAnnotations = [];
      }
    }
    setSelectedRoomAnnotation(null);
    setSelectedZoneForSidePanel(null);
    setIsRoomDrawerOpen(false);
    setIsZoneSidePanelOpen(false);
    setCurrentZonePolygonPoints([]);

    const authoritativeMapUrl = fullResUrl || scene.mapUrl || '';

    // 5.5 Tactical & Environmental FX: animated features, weather
    const loadedFeatures = scene.boardAnimatedFeatures && Array.isArray(scene.boardAnimatedFeatures) ? scene.boardAnimatedFeatures : [];
    const loadedFeaturesEnabled = scene.boardAnimatedEnabled !== undefined ? scene.boardAnimatedEnabled : true;
    const loadedWeather = scene.boardWeatherEffect || 'none';

    setBoardAnimatedFeatures(loadedFeatures);
    setBoardAnimatedEnabled(loadedFeaturesEnabled);
    setBoardWeatherEffect(loadedWeather);
    setCustomMapShaderConfig((scene as any).mapShaderConfig ?? null);
    if ((scene as any).mapShaderEnabled !== undefined) {
      setMapShaderEnabled(Boolean((scene as any).mapShaderEnabled));
    } else {
      setMapShaderEnabled(true);
    }
    setPickingShaderFeatureId(null);
    setScene3d((scene as any).scene3d);

    if (mapsDataRef.current[targetSlot]) {
      mapsDataRef.current[targetSlot].boardAnimatedFeatures = loadedFeatures;
      mapsDataRef.current[targetSlot].boardAnimatedEnabled = loadedFeaturesEnabled;
      mapsDataRef.current[targetSlot].boardWeatherEffect = loadedWeather;
      mapsDataRef.current[targetSlot].scene3d = (scene as any).scene3d;
    }

    // 6. Update tracking & notes with authoritative full-res URL
    setActiveSceneInfo({
      campaignId,
      chapterId,
      sceneId: scene.sceneId,
      sceneTitle: scene.sceneTitle,
      mapUrl: authoritativeMapUrl,
      mapThumbnailUrl: scene.mapThumbnailUrl,
      mapWidth: scene.mapWidth,
      mapHeight: scene.mapHeight
    });
    setActiveDmNotes(scene.dmNotes || '');

    // Automatically fit the entire map inside the DM view
    fitWholeMapToScreen(scene.mapWidth, scene.mapHeight);

    // Pre-calculate fit scale and pos so switching slots immediately renders properly
    const vpWidth = Math.max(200, (dimensions.width || containerRef.current?.offsetWidth || window.innerWidth) - 64);
    const vpHeight = Math.max(200, dimensions.height || containerRef.current?.offsetHeight || window.innerHeight);
    const isRot = loadedRotation % 180 !== 0;
    const rawW = scene.mapWidth ? (isRot ? scene.mapHeight || 1080 : scene.mapWidth) : 1920;
    const rawH = scene.mapHeight ? (isRot ? scene.mapWidth || 1920 : scene.mapHeight) : 1080;
    const fitScale = Math.min(Math.max(100, vpWidth - 96) / rawW, Math.max(100, vpHeight - 96) / rawH, 1.0);
    const posX = (vpWidth - rawW * fitScale) / 2;
    const posY = (vpHeight - rawH * fitScale) / 2;

    // Cache complete scene state in mapsDataRef for this slot
    mapsDataRef.current[targetSlot] = {
      imageFile: authoritativeMapUrl,
      mapType: (isVideoAsset(authoritativeMapUrl) || isVideoAsset(scene.mapUrl)) ? 'video' : 'image',
      videoSize: { width: scene.mapWidth || 0, height: scene.mapHeight || 0 },
      mapRotation: loadedRotation,
      stageScale: fitScale,
      stagePos: { x: posX, y: posY },
      reveals: loadedReveals,
      polygonReveals: loadedPolygonReveals,
      isFogVisible: scene.isFogVisible ?? true,
      tokens: loadedTokens,
      gridVisible: scene.gridVisible !== undefined ? scene.gridVisible : true,
      gridOpacity: scene.gridOpacity ?? 0.3,
      gridSize: scene.gridSize || 50,
      gridOffsetX: scene.gridOffsetX || 0,
      gridOffsetY: scene.gridOffsetY || 0,
      boardAnimatedFeatures: loadedFeatures,
      boardAnimatedEnabled: loadedFeaturesEnabled,
      boardWeatherEffect: loadedWeather,
      walls: scene.walls || [],
      visionConfig: scene.visionConfig || visionConfig,
      roomAnnotations: loadedAnnotations,
      scene3d: (scene as any).scene3d,
      activeSceneInfo: {
        campaignId,
        chapterId,
        sceneId: scene.sceneId,
        sceneTitle: scene.sceneTitle,
        mapUrl: authoritativeMapUrl,
        mapThumbnailUrl: scene.mapThumbnailUrl,
        mapWidth: scene.mapWidth,
        mapHeight: scene.mapHeight
      },
      activeDmNotes: scene.dmNotes || ''
    };

    // Suppress automatic background debounced broadcast right after scene load
    lastSlotSwitchTimeRef.current = Date.now();

    // Persist as last active scene in local storage for instant offline resume
    try {
      const matchedCamp = campaignsList.find(c => c.campaignId === campaignId);
      const matchedChap = matchedCamp?.chapters?.find(ch => ch.chapterId === chapterId);
      const safeAuthoritativeUrl = (authoritativeMapUrl && authoritativeMapUrl.startsWith('blob:'))
        ? `local:scene_${scene.sceneId}`
        : authoritativeMapUrl;
      const activeMeta = {
        campaignId,
        chapterId,
        campaignTitle: matchedCamp?.campaignTitle || (campaignId === '__arena__' ? 'Battle Arena' : 'Campaign'),
        chapterTitle: matchedChap?.chapterTitle || 'Chapter',
        sceneId: scene.sceneId,
        sceneTitle: scene.sceneTitle,
        mapUrl: safeAuthoritativeUrl,
        mapThumbnailUrl: scene.mapThumbnailUrl || (authoritativeMapUrl && !authoritativeMapUrl.startsWith('blob:') && !authoritativeMapUrl.startsWith('local:') ? authoritativeMapUrl : undefined),
        mapWidth: scene.mapWidth,
        mapHeight: scene.mapHeight,
        tokensCount: loadedTokens.length,
        wallsCount: (scene.walls || []).length,
        tokens: loadedTokens,
        walls: scene.walls || [],
        roomAnnotations: loadedAnnotations,
        gridSize: scene.gridSize || 50,
        reveals: loadedReveals,
        polygonReveals: loadedPolygonReveals,
        timestamp: Date.now()
      };
      localStorage.setItem('mistwalker_last_active_scene', JSON.stringify(activeMeta));
      localStorage.setItem('mistwalker_last_active_scene_meta', JSON.stringify(activeMeta));
    } catch {}

    const wallCount = scene.walls?.length || 0;
    const roomCount = scene.roomAnnotations?.length || 0;
    if (campaignId === '__arena__') {
      toast.success(`Loaded "${scene.sceneTitle}" into ${targetSlot} for live editing! Any walls or doors you draw auto-save to the Battle Arena.`, {
        duration: 4500
      });
    } else {
      toast.success(`Loaded scene "${scene.sceneTitle}" into ${targetSlot} (Press "Force Sync" to broadcast to players)`, {
        duration: 4000
      });
    }
  };

  // Load a saved runtime session checkpoint (Play Save) while preserving the pristine scene blueprint
  const handleLoadPlayInstance = useCallback(async (
    instance: ScenePlayInstance,
    baseScene: Scene,
    campaignId: string,
    chapterId: string
  ) => {
    // 1. First load the pristine base scene blueprint for map asset, grid, annotations, etc.
    await handleLoadSceneFromCampaign(baseScene, campaignId, chapterId);

    // 2. Overlay live game runtime state (tokens, open/closed doors, fog reveals, active combat)
    const runtime = instance.runtimeState;
    if (runtime) {
      if (runtime.tokens && Array.isArray(runtime.tokens)) {
        const mappedTokens: Token[] = (runtime.tokens as any[]).map(t => {
          const effectiveUrl = t.url || t.avatarUrl || '';
          return {
            ...t,
            url: effectiveUrl,
            avatarUrl: effectiveUrl
          } as Token;
        });
        setTokens(mappedTokens);
        tokensRef.current = mappedTokens;
        const curSlot = activeMapIdRef.current;
        if (mapsDataRef.current[curSlot]) {
          mapsDataRef.current[curSlot].tokens = mappedTokens;
        }
      }
      if (runtime.walls && Array.isArray(runtime.walls)) {
        const normalizedWalls = runtime.walls.map(w => normalizeArenaWallSegment(w));
        setWalls(normalizedWalls);
        const curSlot = activeMapIdRef.current;
        if (mapsDataRef.current[curSlot]) {
          mapsDataRef.current[curSlot].walls = normalizedWalls;
        }
      }
      if (runtime.reveals && Array.isArray(runtime.reveals)) {
        setReveals(runtime.reveals);
      }
      if (runtime.polygonReveals && Array.isArray(runtime.polygonReveals)) {
        setPolygonReveals(runtime.polygonReveals);
      }
      if (typeof runtime.isFogVisible === 'boolean') {
        setIsFogVisible(runtime.isFogVisible);
      }
      if (runtime.combatants && Array.isArray(runtime.combatants)) {
        setCombatTrackerCombatants(runtime.combatants);
      }
      if (typeof runtime.combatRound === 'number') {
        setCombatTrackerRound(runtime.combatRound);
      }
      if (typeof runtime.combatTurnIndex === 'number') {
        setCombatTrackerTurnIndex(runtime.combatTurnIndex);
      }
      if (typeof runtime.showCombatTracker === 'boolean') {
        setShowCombatTracker(runtime.showCombatTracker);
      }
    }

    // 3. Broadcast to all connected player views via Socket.IO
    setTimeout(() => {
      broadcastFullState();
      if (socketRef.current?.connected && runtime) {
        socketRef.current.emit('SYNC_COMBAT_STATE', {
          combatants: runtime.combatants || [],
          round: runtime.combatRound || 1,
          turnIndex: runtime.combatTurnIndex || 0,
          showCombatTracker: runtime.showCombatTracker ?? false
        });
      }
    }, 150);

    toast.success(`Resumed Game Checkpoint: "${instance.instanceName}"`, {
      description: `Loaded ${runtime?.tokens?.length || 0} tokens, Round ${runtime?.combatRound || 1}, and runtime fog reveals.`
    });
  }, [handleLoadSceneFromCampaign, broadcastFullState]);

  // Automatically sync live VTT wall & door edits back to Battle Arena config when an Arena Map is loaded live
  useEffect(() => {
    if (!activeSceneInfo || activeSceneInfo.campaignId !== '__arena__') return;
    const arenaMapId = activeSceneInfo.sceneId;
    if (!arenaMapId) return;

    const timer = setTimeout(() => {
      const currentCfg = loadArenaConfig();
      const normalizedWalls = (walls || []).map((w) => normalizeArenaWallSegment(w));
      const nextCfg = {
        ...currentCfg,
        mapWalls: {
          ...(currentCfg.mapWalls || {}),
          [arenaMapId]: normalizedWalls
        }
      };
      saveArenaConfig(nextCfg, socketRef.current).catch(console.warn);
    }, 250);

    return () => clearTimeout(timer);
  }, [walls, activeSceneInfo]);

  // Quick Save current canvas state to active scene (supports silent 1-minute live auto-save)
  const handleQuickSaveScene = async (silentOrEvent?: boolean | any) => {
    const isSilent = silentOrEvent === true;
    if (!activeSceneInfo) {
      if (!isSilent) {
        setShowSaveToCampaignModal(true);
      }
      return;
    }

    if (activeSceneInfo.campaignId === '__arena__') {
      if (isSilent) return;
      setIsQuickSaving(true);
      try {
        const currentCfg = loadArenaConfig();
        const normalizedWalls = (walls || []).map((w) => normalizeArenaWallSegment(w));
        const nextCfg = {
          ...currentCfg,
          gridOpacity: gridOpacity ?? currentCfg.gridOpacity,
          mapWalls: {
            ...(currentCfg.mapWalls || {}),
            [activeSceneInfo.sceneId]: normalizedWalls
          }
        };
        await saveArenaConfig(nextCfg, socketRef.current);
        toast.success(`Saved ${normalizedWalls.length} walls/doors to ${activeSceneInfo.sceneTitle}!`);
      } catch (err) {
        console.error('[App] Failed to quick-save Arena map:', err);
        toast.error('Failed to save Arena map');
      } finally {
        setIsQuickSaving(false);
      }
      return;
    }

    setIsQuickSaving(true);
    try {
      const currentTokensList = tokensRef.current || tokens;
      const sceneTokensToSave: SceneToken[] = currentTokensList.map(t => serializeTokenForScene(t));

      const currentDims = getMapDimensions();
      const targetMapUrl = (imageFile && !imageFile.startsWith('blob:') && !imageFile.startsWith('local:'))
        ? imageFile
        : ((activeSceneInfo.mapUrl && !activeSceneInfo.mapUrl.startsWith('blob:') && !activeSceneInfo.mapUrl.startsWith('local:'))
            ? activeSceneInfo.mapUrl
            : (imageFile || activeSceneInfo.mapUrl || ''));

      // Safe non-destructive lookup of existing scene in campaign list
      const existingCamp = campaignsList.find(c => c.campaignId === activeSceneInfo.campaignId);
      const existingChap = existingCamp?.chapters?.find(ch => ch.chapterId === activeSceneInfo.chapterId);
      const existingScene = existingChap?.scenes?.find(s => s.sceneId === activeSceneInfo.sceneId);

      const currentRoomAnnotations = (roomAnnotationsRef.current && roomAnnotationsRef.current.length > 0)
        ? roomAnnotationsRef.current
        : ((roomAnnotations && roomAnnotations.length > 0)
            ? roomAnnotations
            : (existingScene?.roomAnnotations || []));

      const updatedScene: Scene = {
        ...(existingScene || {}),
        sceneId: activeSceneInfo.sceneId,
        sceneTitle: activeSceneInfo.sceneTitle,
        mapUrl: targetMapUrl,
        mapThumbnailUrl: activeSceneInfo.mapThumbnailUrl || existingScene?.mapThumbnailUrl,
        mapWidth: activeSceneInfo.mapWidth || currentDims.width || existingScene?.mapWidth,
        mapHeight: activeSceneInfo.mapHeight || currentDims.height || existingScene?.mapHeight,
        mapType: mapType || existingScene?.mapType || 'image',
        mapRotation: mapRotation || existingScene?.mapRotation || 0,
        dmNotes: activeDmNotes,
        tokens: sceneTokensToSave,
        gridSize: gridSize ?? existingScene?.gridSize ?? 50,
        gridOpacity: gridOpacity ?? existingScene?.gridOpacity ?? 0.25,
        gridVisible: gridVisible !== undefined ? gridVisible : (existingScene?.gridVisible ?? true),
        gridOffsetX: gridOffsetX ?? existingScene?.gridOffsetX ?? 0,
        gridOffsetY: gridOffsetY ?? existingScene?.gridOffsetY ?? 0,
        isFogVisible: isFogVisible ?? existingScene?.isFogVisible ?? true,
        reveals: (reveals && reveals.length > 0) ? reveals : (existingScene?.reveals || []),
        polygonReveals: (polygonReveals && polygonReveals.length > 0) ? polygonReveals : (existingScene?.polygonReveals || []),
        fogResetKey: fogResetKey || existingScene?.fogResetKey,
        walls: (walls && walls.length > 0) ? walls : (existingScene?.walls || []),
        visionConfig: visionConfig || existingScene?.visionConfig,
        roomAnnotations: currentRoomAnnotations,
        boardAnimatedFeatures: boardAnimatedFeatures,
        boardAnimatedEnabled: boardAnimatedEnabled,
        boardWeatherEffect: boardWeatherEffect,
        ...(customMapShaderConfig ? { mapShaderConfig: customMapShaderConfig } : {}),
        mapShaderEnabled: mapShaderEnabled,
        ...(scene3d ? { scene3d } : {}),
        updatedAt: Date.now()
      };

      // Optimistically update in-memory campaigns list and active map slot
      setCampaignsList(prev => prev.map(c => {
        if (c.campaignId === activeSceneInfo.campaignId) {
          return {
            ...c,
            chapters: c.chapters.map(ch => {
              if (ch.chapterId === activeSceneInfo.chapterId) {
                return {
                  ...ch,
                  scenes: ch.scenes.map(sc => sc.sceneId === activeSceneInfo.sceneId ? updatedScene : sc)
                };
              }
              return ch;
            })
          };
        }
        return c;
      }));

      const curSlot = activeMapIdRef.current;
      if (mapsDataRef.current[curSlot]) {
        mapsDataRef.current[curSlot].tokens = currentTokensList;
        mapsDataRef.current[curSlot].roomAnnotations = currentRoomAnnotations;
      }

      await saveSceneToCampaign(
        activeSceneInfo.campaignId,
        activeSceneInfo.chapterId,
        updatedScene
      );

      setActiveSceneInfo(prev => prev ? ({ ...prev, mapUrl: targetMapUrl }) : null);

      if (activeMapIdRef.current === liveMapIdRef.current) {
        await publishActiveSession({
          sessionId: 'current',
          campaignId: activeSceneInfo.campaignId,
          chapterId: activeSceneInfo.chapterId,
          sceneId: updatedScene.sceneId,
          sceneTitle: updatedScene.sceneTitle,
          mapUrl: updatedScene.mapUrl,
          mapThumbnailUrl: updatedScene.mapThumbnailUrl,
          mapWidth: updatedScene.mapWidth,
          mapHeight: updatedScene.mapHeight,
          mapType: updatedScene.mapType,
          mapRotation: updatedScene.mapRotation,
          dmNotes: updatedScene.dmNotes,
          tokens: updatedScene.tokens,
          gridSize: updatedScene.gridSize,
          gridOpacity: updatedScene.gridOpacity,
          gridVisible: updatedScene.gridVisible,
          gridOffsetX: updatedScene.gridOffsetX,
          gridOffsetY: updatedScene.gridOffsetY,
          isFogVisible: updatedScene.isFogVisible,
          reveals: updatedScene.reveals,
          polygonReveals: updatedScene.polygonReveals,
          fogResetKey: updatedScene.fogResetKey,
          walls: updatedScene.walls,
          visionConfig: updatedScene.visionConfig,
          roomAnnotations: updatedScene.roomAnnotations,
          boardAnimatedFeatures: updatedScene.boardAnimatedFeatures,
          boardAnimatedEnabled: updatedScene.boardAnimatedEnabled,
          boardWeatherEffect: updatedScene.boardWeatherEffect,
          scene3d: (updatedScene as any).scene3d,
          updatedAt: Date.now()
        });
      }

      if (!isSilent && socketRef.current?.connected && targetMapUrl && (activeMapIdRef.current === liveMapIdRef.current)) {
        socketRef.current.emit('SYNC_IMAGE', targetMapUrl);
        socketRef.current.emit('SYNC_STATE', {
          imageFile: targetMapUrl,
          tokens: sceneTokensToSave,
          walls: walls,
          gridSize: gridSize,
          gridOpacity: gridOpacity,
          isFogVisible: isFogVisible,
          reveals: reveals,
          polygonReveals: polygonReveals,
          visionConfig: visionConfig,
          roomAnnotations: currentRoomAnnotations,
          boardAnimatedFeatures: boardAnimatedFeatures,
          boardAnimatedEnabled: boardAnimatedEnabled,
          boardWeatherEffect: boardWeatherEffect,
          scene3d: (updatedScene as any).scene3d,
          activeSceneInfo: {
            ...activeSceneInfo,
            mapUrl: targetMapUrl,
            mapWidth: updatedScene.mapWidth,
            mapHeight: updatedScene.mapHeight
          }
        });
      }

      const wallCount = walls.length;
      const roomCount = currentRoomAnnotations.length;
      isSceneSavedRef.current = true;
      try {
        const raw = localStorage.getItem('mistwalker_dm_state_backup_v1');
        if (raw) {
          const parsed = JSON.parse(raw);
          parsed.isSaved = true;
          localStorage.setItem('mistwalker_dm_state_backup_v1', JSON.stringify(parsed));
        }
        localStorage.removeItem('mistwalker_crash_detected');
      } catch {}
      if (!isSilent) {
        toast.success(`Saved "${updatedScene.sceneTitle}" with ${sceneTokensToSave.length} tokens${wallCount > 0 ? `, ${wallCount} walls/doors` : ''}${roomCount > 0 ? `, and ${roomCount} polygon rooms` : ''} to Campaign!`);
      } else {
        console.log(`[App] Auto-saved live scene "${updatedScene.sceneTitle}" (${sceneTokensToSave.length} tokens)`);
      }
      try {
        const matchedCamp = campaignsList.find(c => c.campaignId === activeSceneInfo.campaignId);
        const matchedChap = matchedCamp?.chapters?.find(ch => ch.chapterId === activeSceneInfo.chapterId);
        const safeQuickMapUrl = (updatedScene.mapUrl && updatedScene.mapUrl.startsWith('blob:'))
          ? `local:scene_${updatedScene.sceneId}`
          : updatedScene.mapUrl;
        const activeMeta = {
          campaignId: activeSceneInfo.campaignId,
          chapterId: activeSceneInfo.chapterId,
          campaignTitle: matchedCamp?.campaignTitle || (activeSceneInfo.campaignId === '__arena__' ? 'Battle Arena' : 'Campaign'),
          chapterTitle: matchedChap?.chapterTitle || 'Chapter',
          sceneId: updatedScene.sceneId,
          sceneTitle: updatedScene.sceneTitle,
          mapUrl: safeQuickMapUrl,
          mapThumbnailUrl: updatedScene.mapThumbnailUrl || (safeQuickMapUrl && !safeQuickMapUrl.startsWith('local:') ? safeQuickMapUrl : undefined),
          mapWidth: updatedScene.mapWidth,
          mapHeight: updatedScene.mapHeight,
          tokensCount: sceneTokensToSave.length,
          wallsCount: (walls || []).length,
          tokens: sceneTokensToSave,
          walls: walls || [],
          roomAnnotations: currentRoomAnnotations,
          gridSize: gridSize || 50,
          reveals: reveals || [],
          polygonReveals: polygonReveals || [],
          timestamp: Date.now()
        };
        localStorage.setItem('mistwalker_last_active_scene', JSON.stringify(activeMeta));
        localStorage.setItem('mistwalker_last_active_scene_meta', JSON.stringify(activeMeta));
      } catch {}
    } catch (err: any) {
      console.error('Quick save scene error:', err);
      if (!isSilent) {
        toast.error('Failed to save scene: ' + (err.message || 'Firestore error'));
      }
    } finally {
      setIsQuickSaving(false);
    }
  };

  // Live-game auto-save every 60 seconds while an active campaign scene is running
  const handleQuickSaveSceneRef = useRef(handleQuickSaveScene);
  handleQuickSaveSceneRef.current = handleQuickSaveScene;
  const isQuickSavingRef = useRef(isQuickSaving);
  isQuickSavingRef.current = isQuickSaving;

  useEffect(() => {
    if (!activeSceneInfo || !imageFile || activeSceneInfo.campaignId === '__arena__') return;
    const timer = window.setInterval(() => {
      if (!isQuickSavingRef.current && !isHydratingScene) {
        handleQuickSaveSceneRef.current(true);
      }
    }, 60_000);
    return () => window.clearInterval(timer);
  }, [activeSceneInfo?.campaignId, activeSceneInfo?.sceneId, Boolean(imageFile), isHydratingScene]);

  const handleSceneSaved = (scene: Scene, campaignId: string, chapterId: string) => {
    isSceneSavedRef.current = true;
    try {
      const raw = localStorage.getItem('mistwalker_dm_state_backup_v1');
      if (raw) {
        const parsed = JSON.parse(raw);
        parsed.isSaved = true;
        localStorage.setItem('mistwalker_dm_state_backup_v1', JSON.stringify(parsed));
      }
      localStorage.removeItem('mistwalker_crash_detected');
    } catch {}
    setCampaignsList(prev => prev.map(c => {
      if (c.campaignId === campaignId) {
        return {
          ...c,
          chapters: c.chapters.map(ch => {
            if (ch.chapterId === chapterId) {
              const exists = ch.scenes.some(sc => sc.sceneId === scene.sceneId);
              return {
                ...ch,
                scenes: exists
                  ? ch.scenes.map(sc => sc.sceneId === scene.sceneId ? scene : sc)
                  : [...ch.scenes, scene]
              };
            }
            return ch;
          })
        };
      }
      return c;
    }));
    setActiveSceneInfo({
      campaignId,
      chapterId,
      sceneId: scene.sceneId,
      sceneTitle: scene.sceneTitle,
      mapUrl: scene.mapUrl,
      mapThumbnailUrl: scene.mapThumbnailUrl,
      mapWidth: scene.mapWidth,
      mapHeight: scene.mapHeight
    });
    setActiveDmNotes(scene.dmNotes || '');
    try {
      const matchedCamp = campaignsList.find(c => c.campaignId === campaignId);
      const matchedChap = matchedCamp?.chapters?.find(ch => ch.chapterId === chapterId);
      const safeSavedMapUrl = (scene.mapUrl && scene.mapUrl.startsWith('blob:'))
        ? `local:scene_${scene.sceneId}`
        : scene.mapUrl;
      const activeMeta = {
        campaignId,
        chapterId,
        campaignTitle: matchedCamp?.campaignTitle || (campaignId === '__arena__' ? 'Battle Arena' : 'Campaign'),
        chapterTitle: matchedChap?.chapterTitle || 'Chapter',
        sceneId: scene.sceneId,
        sceneTitle: scene.sceneTitle,
        mapUrl: safeSavedMapUrl,
        mapThumbnailUrl: scene.mapThumbnailUrl || (safeSavedMapUrl && !safeSavedMapUrl.startsWith('local:') ? safeSavedMapUrl : undefined),
        mapWidth: scene.mapWidth,
        mapHeight: scene.mapHeight,
        tokensCount: scene.tokens?.length || 0,
        wallsCount: scene.walls?.length || 0,
        tokens: scene.tokens || [],
        walls: scene.walls || [],
        roomAnnotations: scene.roomAnnotations || roomAnnotationsRef.current || [],
        gridSize: scene.gridSize || 50,
        reveals: scene.reveals || [],
        polygonReveals: scene.polygonReveals || [],
        timestamp: Date.now()
      };
      localStorage.setItem('mistwalker_last_active_scene', JSON.stringify(activeMeta));
      localStorage.setItem('mistwalker_last_active_scene_meta', JSON.stringify(activeMeta));
    } catch {}
    toast.success(`Saved scene "${scene.sceneTitle}" into Campaign!`);
  };

  // ==========================================
  // MistWalker 4.0 Effects Engine Handlers
  // ==========================================
  useEffect(() => {
    // Pre-warm top 15 combat spells in background CacheStorage
    videoCacheManager.prewarmUrls([
      'https://cdn.jsdelivr.net/gh/Jules-Bens-Aa/JB2A_DnD5e@latest/Spells/3rd_Level/Fireball/Fireball_01_Orange_800x800.webm',
      'https://cdn.jsdelivr.net/gh/Jules-Bens-Aa/JB2A_DnD5e@latest/Spells/Cantrip/Eldritch_Blast/EldritchBlast_01_Regular_Purple_Impact_800x800.webm',
      'https://cdn.jsdelivr.net/gh/Jules-Bens-Aa/JB2A_DnD5e@latest/Spells/Cantrip/Fire_Bolt/FireBolt_01_Regular_Orange_Impact_800x800.webm',
      'https://cdn.jsdelivr.net/gh/Jules-Bens-Aa/JB2A_DnD5e@latest/Spells/1st_Level/Shield/Shield_01_Regular_Blue_400x400.webm',
      'https://cdn.jsdelivr.net/gh/Jules-Bens-Aa/JB2A_DnD5e@latest/Spells/3rd_Level/Spirit_Guardians/SpiritGuardians_01_Light_Blue_600x600.webm'
    ]);
  }, []);

  useEffect(() => {
    if (!socketRef.current) return;
    const socket = socketRef.current;
    const onSpawn = (eff: VttEffectInstance) => {
      setEffects(prev => [...prev.filter(e => e.id !== eff.id), eff]);
    };
    const onUpdate = (data: { id: string; updates: any }) => {
      setEffects(prev => prev.map(e => e.id === data.id ? { ...e, ...data.updates } : e));
    };
    const onRemove = (data: { id: string } | string) => {
      const targetId = typeof data === 'string' ? data : data?.id;
      if (targetId) {
        setEffects(prev => prev.filter(e => e.id !== targetId));
      }
    };
    const onClearAll = () => {
      setEffects([]);
    };
    socket.on('EFFECT_SPAWN', onSpawn);
    socket.on('EFFECT_UPDATE', onUpdate);
    socket.on('EFFECT_REMOVE', onRemove);
    socket.on('EFFECT_CLEAR_ALL', onClearAll);
    return () => {
      socket.off('EFFECT_SPAWN', onSpawn);
      socket.off('EFFECT_UPDATE', onUpdate);
      socket.off('EFFECT_REMOVE', onRemove);
      socket.off('EFFECT_CLEAR_ALL', onClearAll);
    };
  }, [socketRef.current]);

  // Auto-clean Spiritual Weapon visual effect whenever its token is deleted from the battlemap
  useEffect(() => {
    setEffects(prev => {
      const staleIds = prev
        .filter(e => e.assetKey === 'spiritual_weapon' && e.attachedTokenId && !tokens.some(t => t.id === e.attachedTokenId))
        .map(e => e.id);
      if (staleIds.length === 0) return prev;
      if (socketRef.current?.connected) {
        staleIds.forEach(id => socketRef.current?.emit('EFFECT_REMOVE', { id }));
      }
      return prev.filter(e => !staleIds.includes(e.id));
    });
  }, [tokens]);

  const isSpiritualWeaponAsset = useCallback((asset?: { id?: string; name?: string } | null) => {
    if (!asset) return false;
    return asset.id === 'spiritual_weapon' || (asset.name || '').toLowerCase().includes('spiritual weapon');
  }, []);

  const isPolymorphAsset = useCallback((asset?: { id?: string; name?: string } | null) => {
    if (!asset) return false;
    return asset.id === 'polymorph' || (asset.name || '').toLowerCase().includes('polymorph');
  }, []);

  const [polymorphPending, setPolymorphPending] = useState<{
    targetToken: Token;
    casterToken?: Token | null;
    asset: Jb2aAssetDefinition;
  } | null>(null);

  const applyDmPolymorph = useCallback((form: PolymorphForm) => {
    if (!polymorphPending) return;
    const { targetToken, casterToken, asset } = polymorphPending;
    const existingOrig: PolymorphOriginalSnapshot | undefined = (targetToken as any).polymorphOriginal;
    const baseName = existingOrig?.name || targetToken.name || 'Creature';
    const resolvedOrigUrl = targetToken.url || targetToken.avatarUrl || getCharacterTokenUrl(baseName);
    const snapshot: PolymorphOriginalSnapshot = existingOrig || {
      name: baseName,
      url: resolvedOrigUrl,
      avatarUrl: resolvedOrigUrl,
      size: targetToken.size || 1,
      hp: targetToken.hp ?? targetToken.currentHp ?? 20,
      maxHp: targetToken.maxHp ?? targetToken.hp ?? 20,
      currentHp: targetToken.currentHp ?? targetToken.hp ?? 20,
      ac: targetToken.ac ?? 12,
      speed: targetToken.speed ?? 30,
      isFlying: Boolean(targetToken.isFlying),
      customMonsterData: (targetToken as any).customMonsterData,
      polymorphFormId: form.id,
      polymorphFormName: form.name,
      casterName: casterToken?.name || 'DM'
    };
    const updatedSnapshot: PolymorphOriginalSnapshot = {
      ...snapshot,
      polymorphFormId: form.id,
      polymorphFormName: form.name
    };

    const existingBubbles = Array.isArray((targetToken as any).bubbles) ? (targetToken as any).bubbles : [];
    const nextBubbles = [
      ...existingBubbles.filter((b: any) => b?.id !== 'poly_badge'),
      {
        id: 'poly_badge',
        label: `Polymorphed (${form.name})`,
        subLabel: 'POLY',
        icon: '✨',
        color: '#e879f9',
        style: 'glow',
        description: `Polymorphed into ${form.name} (CR ${form.cr}, ${form.hp} HP, AC ${form.ac}, ${form.speedLabel}). ${form.attacksSummary}`
      }
    ];

    setTokens(prev => {
      const next = prev.map(t => {
        if (t.id !== targetToken.id) return t;
        return {
          ...t,
          name: `${baseName} (${form.name})`,
          url: form.avatarUrl,
          avatarUrl: form.avatarUrl,
          size: form.tokenSize,
          hp: form.hp,
          maxHp: form.hp,
          currentHp: form.hp,
          ac: form.ac,
          speed: form.speed,
          isFlying: Boolean(form.isFlying),
          customMonsterData: buildPolymorphMonsterData(form),
          bubbles: nextBubbles,
          polymorphOriginal: updatedSnapshot
        } as Token;
      });
      tokensRef.current = next;
      const curSlot = activeMapIdRef.current;
      if (mapsDataRef.current[curSlot]) {
        mapsDataRef.current[curSlot].tokens = next;
      }
      if (socketRef.current?.connected && (curSlot === liveMapIdRef.current)) {
        socketRef.current.emit('SYNC_TOKENS', next);
      }
      return next;
    });

    const tRad = (form.tokenSize * gridSize) / 2;
    const polyEffect: VttEffectInstance = {
      id: `eff_polymorph_${Date.now()}`,
      name: `Polymorph (${form.name})`,
      label: `Polymorph: ${form.name}`,
      assetKey: asset.id || 'polymorph',
      videoUrl: asset.webm,
      thumbUrl: asset.thumb,
      paradigm: 'aura',
      x: (targetToken.x ?? 0) + tRad,
      y: (targetToken.y ?? 0) + tRad,
      sizeFt: Math.max(10, form.tokenSize * 5 + 5),
      rotation: 0,
      opacity: 1.0,
      blendMode: asset.blendMode || 'screen',
      isPersistent: false,
      loop: false,
      attachedTokenId: targetToken.id,
      ownerId: casterToken?.id || 'dm',
      casterName: casterToken?.name || 'DM',
      castTime: Date.now(),
      durationMs: 3200,
      soundKey: asset.soundKey || 'fey_shimmer',
      color: '#e879f9'
    };
    setEffects(prev => [...prev, polyEffect]);
    soundCatalog.play((asset.soundKey || 'fey_shimmer') as any);
    if (socketRef.current?.connected) {
      socketRef.current.emit('EFFECT_SPAWN', polyEffect);
    }

    toast.success(`Polymorphed ${baseName} into a ${form.name}!`, {
      description: `CR ${form.cr} • ${form.hp} HP • AC ${form.ac} • ${form.sizeLabel} (${form.tokenSize}×${form.tokenSize}). Cast Polymorph again on them to revert.`
    });
    setPolymorphPending(null);
  }, [polymorphPending, gridSize]);

  const revertDmPolymorphById = useCallback((tokenId: string) => {
    const targetTok = tokensRef.current.find(t => t.id === tokenId);
    const orig: PolymorphOriginalSnapshot | undefined = (targetTok as any)?.polymorphOriginal;
    if (!targetTok || !orig) return;

    const restoredUrl = orig.url || orig.avatarUrl || getCharacterTokenUrl(orig.name);
    const nextBubbles = (Array.isArray((targetTok as any).bubbles) ? (targetTok as any).bubbles : []).filter((b: any) => b?.id !== 'poly_badge');

    setTokens(prev => {
      const next = prev.map(t => {
        if (t.id !== tokenId) return t;
        const cleaned = { ...(t as any) };
        cleaned.name = orig.name;
        cleaned.url = restoredUrl;
        cleaned.avatarUrl = restoredUrl;
        cleaned.size = orig.size;
        cleaned.hp = orig.hp;
        cleaned.maxHp = orig.maxHp;
        cleaned.currentHp = orig.currentHp;
        cleaned.ac = orig.ac;
        cleaned.speed = orig.speed;
        cleaned.isFlying = Boolean(orig.isFlying);
        if (orig.customMonsterData !== undefined && orig.customMonsterData !== null) {
          cleaned.customMonsterData = orig.customMonsterData;
        } else {
          delete cleaned.customMonsterData;
        }
        cleaned.bubbles = nextBubbles;
        delete cleaned.polymorphOriginal;
        return cleaned as Token;
      });
      tokensRef.current = next;
      const curSlot = activeMapIdRef.current;
      if (mapsDataRef.current[curSlot]) {
        mapsDataRef.current[curSlot].tokens = next;
      }
      if (socketRef.current?.connected && (curSlot === liveMapIdRef.current)) {
        socketRef.current.emit('UPDATE_TOKEN', {
          id: tokenId,
          updates: {
            name: orig.name,
            url: restoredUrl,
            avatarUrl: restoredUrl,
            size: orig.size,
            hp: orig.hp,
            maxHp: orig.maxHp,
            currentHp: orig.currentHp,
            ac: orig.ac,
            speed: orig.speed,
            isFlying: Boolean(orig.isFlying),
            customMonsterData: orig.customMonsterData ?? null,
            bubbles: nextBubbles,
            polymorphOriginal: null
          }
        });
        socketRef.current.emit('SYNC_TOKENS', next);
      }
      return next;
    });

    // Clean any lingering polymorph effect attached to this token
    setEffects(prev => {
      const removed = prev.filter(e => e.assetKey === 'polymorph' && e.attachedTokenId === tokenId);
      if (removed.length > 0 && socketRef.current?.connected) {
        removed.forEach(e => socketRef.current?.emit('EFFECT_REMOVE', { id: e.id }));
      }
      return prev.filter(e => !(e.assetKey === 'polymorph' && e.attachedTokenId === tokenId));
    });

    soundCatalog.play('fey_shimmer');
    toast.success(`${orig.name} reverted to their original form!`);
  }, []);

  const revertDmPolymorph = useCallback(() => {
    if (!polymorphPending) return;
    revertDmPolymorphById(polymorphPending.targetToken.id);
    setPolymorphPending(null);
  }, [polymorphPending, revertDmPolymorphById]);

  // Spawn a selectable, moveable Spiritual Weapon token with its looping JB2A VFX locked onto it
  const spawnDmSpiritualWeapon = useCallback((
    asset: Jb2aAssetDefinition,
    worldPos: { x: number; y: number },
    casterToken?: Token | null,
    action?: any
  ) => {
    const ownerId = casterToken?.id || 'dm';
    const ownerFirstName = casterToken?.name ? casterToken.name.split(/[\s"(]+/)[0] : '';
    const wSnapX = Math.floor((worldPos.x - gridOffsetX) / gridSize) * gridSize + gridOffsetX;
    const wSnapY = Math.floor((worldPos.y - gridOffsetY) / gridSize) * gridSize + gridOffsetY;
    const wCenterX = wSnapX + gridSize / 2;
    const wCenterY = wSnapY + gridSize / 2;
    const swThumb = asset.thumb || '/jb2a/Library/2nd_Level/Spiritual_Weapon/SpiritualWeapon_Club01_02_Spectral_Green_Thumb.webp';
    const weaponId = `spiritual_weapon_${ownerId}_${Date.now()}`;

    const weaponToken: any = {
      id: weaponId,
      name: ownerFirstName ? `Spiritual Weapon (${ownerFirstName})` : 'Spiritual Weapon',
      url: swThumb,
      avatarUrl: swThumb,
      x: wSnapX,
      y: wSnapY,
      size: 1,
      hp: 20,
      maxHp: 20,
      currentHp: 20,
      ac: 15,
      speed: 20,
      category: 'ally',
      allyId: 'ally_spiritual_weapon',
      isPlayer: false,
      isMonster: false,
      visionEnabled: false,
      spiritualWeapon: {
        ownerId,
        hitBonus: action?.hitBonus || '+5',
        damageFormula: action?.damageFormula || '1d8 + 3',
        castLevel: action?.castAtLevel ?? action?.level ?? 2
      }
    };

    // Replace previous Spiritual Weapon for the same caster (if a caster was selected)
    const previousWeapon = casterToken
      ? tokensRef.current.find((t: any) => t?.spiritualWeapon?.ownerId === ownerId)
      : null;

    setTokens(prev => {
      const next = [
        ...prev.filter(t => !previousWeapon || t.id !== previousWeapon.id),
        weaponToken as Token
      ];
      tokensRef.current = next;
      const curSlot = activeMapIdRef.current;
      if (mapsDataRef.current[curSlot]) {
        mapsDataRef.current[curSlot].tokens = next;
      }
      if (socketRef.current?.connected && (curSlot === liveMapIdRef.current)) {
        socketRef.current.emit('SYNC_TOKENS', next);
      }
      return next;
    });
    setSelectedTokenIds([weaponId]);

    const weaponEffect: VttEffectInstance = {
      id: `eff_spiritual_weapon_${Date.now()}`,
      name: weaponToken.name,
      label: asset.label || 'Spiritual Weapon',
      assetKey: 'spiritual_weapon',
      videoUrl: asset.webm,
      loopVideoUrl: asset.loopWebm,
      thumbUrl: swThumb,
      paradigm: 'point',
      x: wCenterX,
      y: wCenterY,
      sizeFt: asset.defaultSizeFt || 5,
      rotation: 0,
      opacity: 1.0,
      blendMode: asset.blendMode,
      isPersistent: true,
      loop: true,
      attachedTokenId: weaponId,
      ownerId,
      casterName: casterToken?.name || 'DM',
      castTime: Date.now(),
      durationMs: 60000,
      soundKey: asset.soundKey,
      color: asset.color
    };

    setEffects(prev => [
      ...prev.filter(e => !(casterToken && e.assetKey === 'spiritual_weapon' && e.ownerId === ownerId)),
      weaponEffect
    ]);
    if (asset.soundKey) soundCatalog.play(asset.soundKey);
    if (socketRef.current?.connected) {
      socketRef.current.emit('EFFECT_SPAWN', weaponEffect);
    }

    toast.success(`Conjured ${weaponToken.name}!`, {
      description: 'Click & drag the Spiritual Weapon token anywhere on the map (20 ft speed).'
    });

    return { weaponToken, weaponEffect };
  }, [gridSize, gridOffsetX, gridOffsetY]);

  const executeMonsterRoll = useCallback((token: Token, action: MonsterActionItem) => {
    // Play JB2A visual & audio cue on the monster token
    const matchedAsset = resolveMonsterActionJb2aAsset(action);
    if (matchedAsset) {
      const tokenRadius = ((token.size || 1) * gridSize) / 2;
      const center = { x: token.x + tokenRadius, y: token.y + tokenRadius };
      const newEffect: VttEffectInstance = {
        id: `eff_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        name: `${matchedAsset.name} (${token.name})`,
        label: `${action.name} (${token.name})`,
        assetKey: matchedAsset.id,
        videoUrl: matchedAsset.webm,
        loopVideoUrl: matchedAsset.loopWebm,
        thumbUrl: matchedAsset.thumb,
        paradigm: matchedAsset.paradigm === 'projectile' ? 'point' : matchedAsset.paradigm,
        x: center.x,
        y: center.y,
        sizeFt: matchedAsset.defaultSizeFt || 5,
        rotation: 0,
        opacity: 1.0,
        blendMode: matchedAsset.blendMode,
        isPersistent: false,
        loop: false,
        attachedTokenId: token.id,
        ownerId: token.id,
        casterName: token.name,
        castTime: Date.now(),
        durationMs: 2800,
        soundKey: matchedAsset.soundKey || 'sword-hit',
        color: matchedAsset.color
      };
      setEffects(prev => [...prev, newEffect]);
      soundCatalog.play(matchedAsset.soundKey || 'sword-hit');
      if (socketRef.current?.connected) {
        socketRef.current.emit('EFFECT_SPAWN', newEffect);
      }
    } else {
      soundCatalog.play('sword-hit');
    }

    const diceResults: Array<{ sides: number; result: number; type: string }> = [];
    let d20Result = 0;
    let attackTotal = 0;
    let isCrit = false;
    let isFumble = false;

    // 1. Attack Roll
    if (action.hitBonus !== undefined) {
      const rawHit = parseInt(String(action.hitBonus).replace('+', ''), 10) || 0;
      d20Result = Math.floor(Math.random() * 20) + 1;
      attackTotal = d20Result + rawHit;
      isCrit = d20Result === 20;
      isFumble = d20Result === 1;
      diceResults.push({ sides: 20, result: d20Result, type: 'd20' });
    }

    // 2. Damage Roll (Primary + Secondary)
    let rolledDamage = 0;
    let damageBreakdown = '';
    if (action.damageFormula) {
      const evalDmg = evaluateDiceFormula(action.damageFormula, isCrit);
      rolledDamage = evalDmg.total;
      damageBreakdown = `${evalDmg.breakdown} ${action.damageType || ''}`.trim();
      diceResults.push(...evalDmg.dice.map(d => ({ sides: d.sides, result: d.result, type: d.type || `d${d.sides}` })));
    }

    if (action.secondaryDamageFormula) {
      const evalSec = evaluateDiceFormula(action.secondaryDamageFormula, isCrit);
      rolledDamage += evalSec.total;
      damageBreakdown += ` + ${evalSec.breakdown} ${action.secondaryDamageType || ''}`.trim();
      diceResults.push(...evalSec.dice.map(d => ({ sides: d.sides, result: d.result, type: d.type || `d${d.sides}` })));
    }

    // 3. Save DC Roll if this is a saving throw without hitBonus
    let saveD20 = 0;
    if (action.saveDc && action.hitBonus === undefined) {
      saveD20 = Math.floor(Math.random() * 20) + 1;
      diceResults.push({ sides: 20, result: saveD20, type: 'd20' });
    }

    // 4. 3D Physics Dice Event
    const rawHit = action.hitBonus !== undefined ? (parseInt(String(action.hitBonus).replace('+', ''), 10) || 0) : 0;
    const hitSignStr = rawHit >= 0 ? `+ ${rawHit}` : `- ${Math.abs(rawHit)}`;
    const diceEvent: DdbDiceRollEvent = {
      id: `roll-${Date.now()}`,
      characterName: token.name || 'Monster',
      avatarUrl: token.url,
      action: action.name,
      rollType: action.isHeal ? 'heal' : (action.hitBonus !== undefined ? 'attack' : 'damage'),
      formula: action.hitBonus !== undefined
        ? `1d20 ${hitSignStr} → [${d20Result}] ${hitSignStr} = ${attackTotal}${action.damageFormula ? ` | Dmg: ${action.damageFormula} → ${damageBreakdown}` : ''}`
        : (action.saveDc ? `DC ${action.saveDc} ${action.saveAbility || ''} Save [d20: ${saveD20}] | Dmg: ${damageBreakdown}` : `${action.damageFormula || ''} → ${damageBreakdown}`),
      diceNotation: diceResults.map(d => d.type).join('+'),
      dice: diceResults,
      total: action.hitBonus !== undefined ? attackTotal : rolledDamage,
      isCritical: isCrit,
      isFumble: isFumble,
      theme: 'rust',
      themeColor: '#dc2626',
      timestamp: Date.now(),
      source: 'local'
    };

    if (socketRef.current?.connected) {
      socketRef.current.emit('SYNC_LOCAL_DICE_ROLL', diceEvent);
    }
    if (typeof window !== 'undefined' && (window as any).__mistwalkerRoll3d) {
      (window as any).__mistwalkerRoll3d(diceEvent);
    }

    // 4. Update Token Consumable State
    setTokens(prev => {
      const next = prev.map(t => {
        if (t.id !== token.id) return t;
        const curState = t.monsterState || {
          rechargeAvailable: {},
          spellSlotsUsed: {},
          legendaryActionsMax: 3,
          legendaryActionsUsed: 0
        };
        const nextState = { ...curState };

        if (action.recharge) {
          nextState.rechargeAvailable = {
            ...nextState.rechargeAvailable,
            [action.name]: false
          };
        }
        if (action.category === 'legendary') {
          const cost = action.legendaryCost || 1;
          nextState.legendaryActionsUsed = Math.min(nextState.legendaryActionsMax, (nextState.legendaryActionsUsed || 0) + cost);
        }
        if (action.level && action.level > 0) {
          nextState.spellSlotsUsed = {
            ...nextState.spellSlotsUsed,
            [action.level]: (nextState.spellSlotsUsed[action.level] || 0) + 1
          };
        }

        return { ...t, monsterState: nextState };
      });

      if (mapsDataRef.current[activeMapId]) {
        mapsDataRef.current[activeMapId].tokens = next;
      }
      if (socketRef.current?.connected && (activeMapIdRef.current === liveMapIdRef.current)) {
        socketRef.current.emit('SYNC_TOKENS', next);
      }
      return next;
    });

    const desc = action.hitBonus !== undefined
      ? `Attack: ${attackTotal} (d20: ${d20Result})${isCrit ? ' CRITICAL HIT!' : isFumble ? ' NATURAL 1 FUMBLE!' : ''}${action.damageFormula ? ` • Damage: ${rolledDamage} ${action.damageType || ''}` : ''}`
      : `Damage: ${rolledDamage} ${action.damageType || ''}`;

    toast.success(`${token.name}: ${action.name}!`, { description: desc });
  }, [activeMapId, gridSize]);

  const findTargetTokenFromPoint = useCallback((
    point: { x: number; y: number },
    targetNode?: any,
    stage?: any,
    excludeTokenId?: string
  ): Token | null => {
    // 1. Direct hit on Konva node
    let curr = targetNode;
    while (curr && curr !== stage) {
      if (curr.name && curr.name() === 'token') {
        const tokenId = curr.id && curr.id();
        const found = tokens.find(t => t.id === tokenId);
        if (found && (!excludeTokenId || found.id !== excludeTokenId)) {
          return found;
        }
      }
      curr = curr.parent;
    }

    // 2. Proximity snap (within token radius + margin)
    let nearestToken: Token | null = null;
    let nearestDist = Infinity;
    const margin = Math.max(26, 36 / (stageScale || 1));
    for (const t of tokens) {
      if (excludeTokenId && t.id === excludeTokenId) continue;
      const tRad = ((t.size || 1) * gridSize) / 2;
      const tCenter = { x: t.x + tRad, y: t.y + tRad };
      const dist = Math.hypot(point.x - tCenter.x, point.y - tCenter.y);
      if (dist <= tRad + margin && dist < nearestDist) {
        nearestDist = dist;
        nearestToken = t;
      }
    }
    if (nearestToken) return nearestToken;

    // 3. Fallback: if clicking on the caster itself (e.g. self-buff/target self)
    if (excludeTokenId) {
      const caster = tokens.find(t => t.id === excludeTokenId);
      if (caster) {
        const cRad = ((caster.size || 1) * gridSize) / 2;
        const cCenter = { x: caster.x + cRad, y: caster.y + cRad };
        const dist = Math.hypot(point.x - cCenter.x, point.y - cCenter.y);
        if (dist <= cRad + margin) {
          return caster;
        }
      }
    }

    return null;
  }, [tokens, gridSize, stageScale]);

  const castSpellAt = useCallback((origin: { x: number; y: number }, target: { x: number; y: number }) => {
    if (!activeEquippedAsset) return;

    const dx = target.x - origin.x;
    const dy = target.y - origin.y;
    const dist = Math.hypot(dx, dy);
    const rotation = Math.atan2(dy, dx) * (180 / Math.PI);
    const isTrajectory = (activeEquippedAsset.paradigm === 'projectile' || activeEquippedAsset.paradigm === 'ray') ||
                         (Boolean(activeEquippedAsset.projectileWebm) && dist > 25);
    const lowerAssetName = activeEquippedAsset.name.toLowerCase();
    const isCasterSelfAura = Boolean(
      activeEquippedAsset.targetType === 'aura' ||
      activeEquippedAsset.targetType === 'self' ||
      ['spirit_guardians', 'aura_of_vitality', 'aura_of_life', 'aura_of_purity', 'crusaders_mantle', 'aura_of_protection', 'aura_of_courage', 'antilife_shell', 'holy_aura', 'circle_of_power', 'detect_magic', 'shield', 'armor_of_agathys', 'fire_shield', 'shadow_of_moil', 'ashardalons_stride', 'twilight_sanctuary'].includes(activeEquippedAsset.id) ||
      ['spirit guardians', 'aura of vitality', 'aura of life', 'aura of purity', 'crusader\'s mantle', 'aura of protection', 'aura of courage', 'antilife shell', 'antilife', 'holy aura', 'circle of power', 'detect magic', 'armor of agathys', 'fire shield', 'shadow of moil', 'ashardalon\'s stride', 'twilight sanctuary'].some(k => lowerAssetName.includes(k))
    );

    const isAuraOrBuff = Boolean(
      isCasterSelfAura ||
      activeEquippedAsset.paradigm === 'aura' ||
      activeEquippedAsset.shape === 'aura' ||
      activeEquippedAsset.id === 'shield_of_faith' ||
      activeEquippedAsset.id === 'sanctuary' ||
      activeEquippedAsset.id === 'shield' ||
      activeEquippedAsset.id === 'bless' ||
      activeEquippedAsset.id === 'mage_armor' ||
      ['shield of faith', 'sanctuary', 'bless', 'mage armor', 'barkskin', 'warding bond', 'hunter\'s mark'].some(k => lowerAssetName.includes(k))
    );

    const selectedToken = selectedTokenIds.length > 0 ? tokens.find(t => t.id === selectedTokenIds[0]) : null;
    const hitToken = isAuraOrBuff ? (
      tokens.find(t => {
        const tRad = ((t.size || 1) * gridSize) / 2;
        const tcX = (t.x ?? 0) + tRad;
        const tcY = (t.y ?? 0) + tRad;
        return Math.hypot(target.x - tcX, target.y - tcY) <= tRad + 15;
      }) ||
      selectedToken ||
      tokens.find(t => {
        const tRad = ((t.size || 1) * gridSize) / 2;
        const tcX = (t.x ?? 0) + tRad;
        const tcY = (t.y ?? 0) + tRad;
        return Math.hypot(origin.x - tcX, origin.y - tcY) <= tRad + 15;
      }) ||
      tokens[0] ||
      null
    ) : null;

    const hitTokenRadius = hitToken ? (((hitToken.size || 1) * gridSize) / 2) : 0;
    const isPointAoe = activeEquippedAsset.paradigm === 'point' || activeEquippedAsset.paradigm === 'aura';
    const lockedPos = hitToken
      ? { x: (hitToken.x ?? 0) + hitTokenRadius, y: (hitToken.y ?? 0) + hitTokenRadius }
      : (isPointAoe ? target : origin);

    const isCone = activeEquippedAsset.paradigm === 'cone' || activeEquippedAsset.targetType === 'cone' || activeEquippedAsset.shape === 'cone';
    let castOrigin = origin;
    let castRotation = rotation;
    if (isCone) {
      const coneInfo = getDirectionalConeOrigin(origin, target, tokens, gridSize, selectedToken);
      castOrigin = { x: coneInfo.x, y: coneInfo.y };
      castRotation = Math.atan2(target.y - coneInfo.tokenCenter.y, target.x - coneInfo.tokenCenter.x) * (180 / Math.PI);
    }

    const lastingDebuff = findLastingDebuffConfig(activeEquippedAsset.id || activeEquippedAsset.name);
    const targetCreatureToken = tokens.find(t => {
      const tRad = ((t.size || 1) * gridSize) / 2;
      const tcX = (t.x ?? 0) + tRad;
      const tcY = (t.y ?? 0) + tRad;
      return Math.hypot(target.x - tcX, target.y - tcY) <= tRad + 15;
    }) || hitToken;

    const spellBadgeTargets = lastingDebuff
      ? resolveSpellBadgeTargets({
          config: lastingDebuff,
          allTokens: tokens,
          gridSize,
          castPoint: target,
          aoeRadiusFt: activeEquippedAsset.defaultSizeFt,
          directTargetToken: targetCreatureToken,
          casterToken: selectedToken || hitToken
        })
      : [];

    const isDebuffOnTarget = Boolean(
      lastingDebuff &&
      spellBadgeTargets.length > 0 &&
      (lastingDebuff.behavior ?? 'replace_after_cast') === 'replace_after_cast'
    );

    // Spiritual Weapon: spawn as a selectable, moveable token with attached looping VFX
    if (isSpiritualWeaponAsset(activeEquippedAsset)) {
      spawnDmSpiritualWeapon(activeEquippedAsset, target, selectedToken, activeDmMonsterAction);
      if (activeDmMonsterAction) {
        const singleSelected = selectedTokenIds.length === 1 ? tokens.find(t => t.id === selectedTokenIds[0]) : null;
        const targetCreature = findTargetTokenFromPoint(target, undefined, undefined, singleSelected?.id);
        if (targetCreature && handleDmTargetTokenRef.current) {
          handleDmTargetTokenRef.current(targetCreature, activeDmMonsterAction, true);
        }
        setActiveDmMonsterAction(null);
      }
      setAimOrigin(null);
      setAimCurrent(null);
      setActiveEquippedAsset(null);
      setTool('pan');
      return;
    }

    // Polymorph: open beast form picker for the targeted (or selected) creature
    if (isPolymorphAsset(activeEquippedAsset)) {
      const polyTarget = targetCreatureToken || hitToken || selectedToken;
      if (polyTarget) {
        setPolymorphPending({
          targetToken: polyTarget,
          casterToken: selectedToken,
          asset: activeEquippedAsset
        });
        setActiveDmMonsterAction(null);
        setAimOrigin(null);
        setAimCurrent(null);
        setActiveEquippedAsset(null);
        setTool('pan');
        return;
      }
    }

    const newEffect: VttEffectInstance = {
      id: `eff_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      name: hitToken ? `${activeEquippedAsset.name} (${hitToken.name})` : activeEquippedAsset.name,
      label: hitToken ? `${activeEquippedAsset.label} on ${hitToken.name}` : activeEquippedAsset.label,
      assetKey: activeEquippedAsset.id,
      videoUrl: (isTrajectory && activeEquippedAsset.projectileWebm)
        ? activeEquippedAsset.projectileWebm
        : activeEquippedAsset.webm,
      loopVideoUrl: activeEquippedAsset.loopWebm,
      thumbUrl: activeEquippedAsset.thumb,
      paradigm: isTrajectory ? 'projectile' : (isAuraOrBuff ? 'aura' : activeEquippedAsset.paradigm),
      x: isCone ? castOrigin.x : (isTrajectory ? origin.x : lockedPos.x),
      y: isCone ? castOrigin.y : (isTrajectory ? origin.y : lockedPos.y),
      originX: castOrigin.x,
      originY: castOrigin.y,
      targetX: hitToken ? lockedPos.x : target.x,
      targetY: hitToken ? lockedPos.y : target.y,
      sizeFt: activeEquippedAsset.defaultSizeFt,
      rotation: (activeEquippedAsset.paradigm === 'cone' || activeEquippedAsset.paradigm === 'line') ? (isCone ? castRotation : rotation) : 0,
      opacity: 1.0,
      blendMode: activeEquippedAsset.blendMode,
      isPersistent: isDebuffOnTarget ? false : (isAuraOrBuff || Boolean(activeEquippedAsset.isPersistent)),
      loop: isDebuffOnTarget ? false : (isAuraOrBuff || Boolean(activeEquippedAsset.isPersistent)),
      attachedTokenId: hitToken ? hitToken.id : undefined,
      ownerId: hitToken?.id || selectedToken?.id,
      casterName: selectedToken?.name || hitToken?.name,
      castTime: Date.now(),
      durationMs: isDebuffOnTarget ? 2800 : (isTrajectory ? 2500 : 5000),
      soundKey: activeEquippedAsset.soundKey,
      color: activeEquippedAsset.color,
      trajectory: isTrajectory ? {
        startX: origin.x,
        startY: origin.y,
        endX: target.x,
        endY: target.y,
        speedPxSec: 1400,
        burstOnImpact: true,
        burstVideoUrl: activeEquippedAsset.burstWebm || activeEquippedAsset.webm,
        burstSoundKey: activeEquippedAsset.soundKey
      } : undefined
    };

    setEffects(prev => [...prev, newEffect]);
    if (activeEquippedAsset.soundKey) soundCatalog.play(activeEquippedAsset.soundKey);
    if (socketRef.current?.connected) {
      socketRef.current.emit('EFFECT_SPAWN', newEffect);
    }

    if (activeDmMonsterAction) {
      const singleSelected = selectedTokenIds.length === 1 ? tokens.find(t => t.id === selectedTokenIds[0]) : null;
      const targetCreatureToken = findTargetTokenFromPoint(target, undefined, undefined, singleSelected?.id);
      if (targetCreatureToken) {
        if (handleDmTargetTokenRef.current) {
          handleDmTargetTokenRef.current(targetCreatureToken, activeDmMonsterAction, true);
          return;
        }
      }
      // If no creature was targeted, just trigger the visual effect animation without rolling dice
      toast.success(`Cast ${activeDmMonsterAction.name}!`);
      setActiveDmMonsterAction(null);
    } else {
      toast.success(`Cast ${activeEquippedAsset.name}!`);
    }

    // Automatically apply status/buff/debuff badges for applicable spells
    if (lastingDebuff && spellBadgeTargets.length > 0) {
      scheduleSpellBadgeApplication({
        config: lastingDebuff,
        casterName: selectedToken?.name || 'Caster',
        targetTokens: spellBadgeTargets,
        effectIdToRemove: newEffect.id,
        onRemoveEffect: (effectId) => {
          setEffects(prev => prev.filter(e => e.id !== effectId));
          if (socketRef.current?.connected) {
            socketRef.current.emit('EFFECT_REMOVE', { id: effectId });
          }
        },
        updateTokens: (updater) => {
          setTokens(prev => {
            const next = updater(prev);
            if (mapsDataRef.current[activeMapId]) mapsDataRef.current[activeMapId].tokens = next;
            if (socketRef.current?.connected && (activeMapIdRef.current === liveMapIdRef.current)) {
              socketRef.current.emit('SYNC_TOKENS', next);
            }
            return next;
          });
        }
      });
    }

    setAimOrigin(null);
    setAimCurrent(null);
    setActiveEquippedAsset(null);
    setTool('pan');
  }, [activeEquippedAsset, activeDmMonsterAction, selectedTokenIds, tokens, executeMonsterRoll, findTargetTokenFromPoint, isSpiritualWeaponAsset, spawnDmSpiritualWeapon]);

  const handleEquipAsset = useCallback((asset: Jb2aAssetDefinition) => {
    setActiveEquippedAsset(asset);
    setTool('spell_aim');
    setActiveMenu(null);

    if (selectedTokenIds.length > 0) {
      const selectedToken = tokens.find(t => t.id === selectedTokenIds[0]);
      if (selectedToken) {
        const tokenRadius = ((selectedToken.size || 1) * gridSize) / 2;
        setAimOrigin({ x: selectedToken.x + tokenRadius, y: selectedToken.y + tokenRadius });
      } else {
        setAimOrigin(null);
      }
    } else {
      setAimOrigin(null);
    }

    const isPoint = asset.paradigm === 'point' || asset.shape === 'circle' || asset.paradigm === 'aura';
    toast.info(`Equipped ${asset.name}`, {
      description: isPoint
        ? 'Click anywhere on the battlemap to detonate.'
        : 'Click caster then target, or click and drag towards target.'
    });
  }, [setTool, selectedTokenIds, tokens, gridSize]);

  const handleToggleDmAutoRoll = useCallback((enabled: boolean) => {
    setIsDmAutoRollEnabled(enabled);
    if (typeof window !== 'undefined') {
      localStorage.setItem('mistwalker_dm_autoroll', String(enabled));
    }
    toast.info(enabled ? '🎲 Auto Roll enabled for DM monster actions' : '🎲 Auto Roll disabled - manual roll prompts enabled');
  }, []);

  const singleSelectedMonsterToken = useMemo(() => {
    if (selectedTokenIds.length !== 1) return null;
    const t = tokens.find(tk => tk.id === selectedTokenIds[0]);
    if (!t || t.isCondition || t.allyId) return null;
    const isMon = t.isMonster === true || t.category === 'monster' || t.isPlayer === false || isMonsterToken(t);
    return isMon ? t : null;
  }, [selectedTokenIds, tokens]);

  const memoizedDmMonsterHudData = useMemo(() => {
    if (!singleSelectedMonsterToken) return null;
    return buildDmMonsterHudData(singleSelectedMonsterToken, compendiumMonsters);
  }, [
    singleSelectedMonsterToken?.id,
    singleSelectedMonsterToken?.name,
    singleSelectedMonsterToken?.url,
    singleSelectedMonsterToken?.avatarUrl,
    singleSelectedMonsterToken?.currentHp,
    singleSelectedMonsterToken?.hp,
    singleSelectedMonsterToken?.maxHp,
    singleSelectedMonsterToken?.tempHp,
    singleSelectedMonsterToken?.ac,
    singleSelectedMonsterToken?.monsterState,
    singleSelectedMonsterToken?.customMonsterData,
    compendiumMonsters
  ]);

  const advanceOrClearDmMonsterTargeting = useCallback(() => {
    const q = dmMultiattackQueueRef.current;
    if (q && q.currentIndex + 1 < q.actions.length) {
      const nextIdx = q.currentIndex + 1;
      const nextAction = q.actions[nextIdx];
      const nextQueue = { ...q, currentIndex: nextIdx };
      dmMultiattackQueueRef.current = nextQueue;
      setDmMultiattackQueue(nextQueue);
      setActiveDmMonsterAction(nextAction);
      const nextAsset = resolveMonsterActionJb2aAsset(nextAction);
      if (nextAsset) {
        setActiveEquippedAsset(nextAsset);
        setTool('spell_aim');
      }
      toast.info(`⚔️ ${q.parentName} (${nextIdx + 1}/${q.actions.length}): Aiming ${nextAction.name}`, {
        description: 'Click a target token on the battlemap for the next strike!'
      });
      return;
    }
    dmMultiattackQueueRef.current = null;
    setDmMultiattackQueue(null);
    setActiveDmMonsterAction(null);
    setActiveEquippedAsset(null);
    setAimOrigin(null);
    setAimCurrent(null);
    setTool('pan');
  }, [setTool]);

  const handleSelectDmMonsterAction = useCallback((action: MonsterActionItem) => {
    const isMulti = Boolean(action.isMultiattack || action.type === 'multiattack');
    if (
      activeDmMonsterAction?.id === action.id ||
      (isMulti && dmMultiattackQueueRef.current && activeDmMonsterAction)
    ) {
      dmMultiattackQueueRef.current = null;
      setDmMultiattackQueue(null);
      setActiveDmMonsterAction(null);
      setActiveEquippedAsset(null);
      setAimOrigin(null);
      setAimCurrent(null);
      setTool('pan');
      return;
    }

    const singleToken = selectedTokenIds.length === 1 ? tokens.find(t => t.id === selectedTokenIds[0]) : null;
    if (!singleToken) return;

    // Handle Multiattack routine expansion
    if (isMulti) {
      const hudData = memoizedDmMonsterHudData || buildDmMonsterHudData(singleToken, compendiumMonsters);
      const availableAttacks = (hudData?.attacks || []).filter(a => !a.isMultiattack && a.type !== 'multiattack');
      const expandedStrikes: MonsterActionItem[] = [];
      if (action.multiattackActions && action.multiattackActions.length > 0) {
        for (const sub of action.multiattackActions) {
          const found = availableAttacks.find(
            a => a.id === sub.actionId || a.name.toLowerCase() === sub.name.toLowerCase()
          );
          if (found) {
            for (let c = 0; c < sub.count; c++) expandedStrikes.push(found);
          }
        }
      }
      if (expandedStrikes.length === 0 && availableAttacks.length > 0) {
        expandedStrikes.push(availableAttacks[0], availableAttacks[0]);
      }

      if (expandedStrikes.length > 0) {
        const firstStrike = expandedStrikes[0];
        const queueObj = {
          actions: expandedStrikes,
          currentIndex: 0,
          parentName: action.name
        };
        dmMultiattackQueueRef.current = queueObj;
        setDmMultiattackQueue(queueObj);
        setActiveDmMonsterAction(firstStrike);
        const firstAsset = resolveMonsterActionJb2aAsset(firstStrike);
        if (firstAsset) {
          handleEquipAsset(firstAsset);
        }
        toast.info(`⚔️ ${action.name} (1/${expandedStrikes.length}): Aiming ${firstStrike.name}`, {
          description: 'Click a target token on the battlemap for each strike!'
        });
        return;
      }
    }

    dmMultiattackQueueRef.current = null;
    setDmMultiattackQueue(null);

    const matchedAsset = resolveMonsterActionJb2aAsset(action);

    // Only non-damaging pure self actions trigger immediately without targeting
    const isPureSelfBuff = Boolean(
      action.isSelfAction &&
      !action.damageFormula &&
      !action.saveDc &&
      action.hitBonus === undefined &&
      action.category !== 'attacks' &&
      action.type !== 'attack'
    );

    if (isPureSelfBuff) {
      const tokenRadius = ((singleToken.size || 1) * gridSize) / 2;
      const center = { x: singleToken.x + tokenRadius, y: singleToken.y + tokenRadius };

      if (matchedAsset) {
        const newEffect: VttEffectInstance = {
          id: `eff_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
          name: matchedAsset.name,
          label: matchedAsset.label,
          assetKey: matchedAsset.id,
          videoUrl: matchedAsset.webm,
          loopVideoUrl: matchedAsset.loopWebm,
          thumbUrl: matchedAsset.thumb,
          paradigm: matchedAsset.paradigm,
          x: center.x,
          y: center.y,
          sizeFt: matchedAsset.defaultSizeFt,
          rotation: 0,
          opacity: 1.0,
          blendMode: matchedAsset.blendMode,
          isPersistent: matchedAsset.isPersistent,
          loop: matchedAsset.isPersistent,
          attachedTokenId: singleToken.id,
          ownerId: singleToken.id,
          casterName: singleToken.name,
          castTime: Date.now(),
          durationMs: 4000,
          soundKey: matchedAsset.soundKey,
          color: matchedAsset.color
        };
        setEffects(prev => [...prev, newEffect]);
        if (matchedAsset.soundKey) soundCatalog.play(matchedAsset.soundKey);
        if (socketRef.current?.connected) {
          socketRef.current.emit('EFFECT_SPAWN', newEffect);
        }
      }

      toast.success(`${singleToken.name} activated ${action.name}!`, {
        description: action.description
      });

      setActiveDmMonsterAction(null);
      return;
    }

    setActiveDmMonsterAction(action);
    if (matchedAsset) {
      handleEquipAsset(matchedAsset);
    } else {
      const fallbackAsset: Jb2aAssetDefinition = {
        id: `generic_${action.id}`,
        name: action.name,
        label: `${action.name} (${action.rangeFt || 5} ft)`,
        level: 0,
        school: 'evocation',
        color: '#f59e0b',
        paradigm: (action.rangeFt || 5) > 5 ? 'projectile' : 'point',
        shape: (action.rangeFt || 5) > 5 ? 'ray' : 'circle',
        defaultSizeFt: action.rangeFt || 5,
        webm: '/jb2a/Library/Cantrip/Fire_Bolt/FireBolt_01_Regular_Orange_30ft_1600x400.webm',
        projectileWebm: '/jb2a/Library/Cantrip/Fire_Bolt/FireBolt_01_Regular_Orange_30ft_1600x400.webm',
        thumb: '/jb2a/Library/Cantrip/Fire_Bolt/FireBolt_01_Regular_Orange_Thumb.webp',
        isPersistent: false,
        blendMode: 'screen',
        tags: ['attack']
      };
      handleEquipAsset(fallbackAsset);
    }
  }, [activeDmMonsterAction, selectedTokenIds, tokens, gridSize, memoizedDmMonsterHudData, compendiumMonsters, handleEquipAsset, setTool]);

  const findNearestHostileTargetForMonster = useCallback((monsterToken: Token, maxRangeFt: number): Token | null => {
    const mRad = ((monsterToken.size || 1) * gridSize) / 2;
    const mCenter = { x: monsterToken.x + mRad, y: monsterToken.y + mRad };
    let nearest: Token | null = null;
    let bestDistFt = Infinity;
    for (const t of tokens) {
      if (t.id === monsterToken.id || t.isCondition) continue;
      const isPlayerOrAlly = Boolean(t.isPlayer || t.allyId || t.category === 'character' || t.category === 'ally' || !isMonsterToken(t));
      if (!isPlayerOrAlly) continue;
      const tRad = ((t.size || 1) * gridSize) / 2;
      const tCenter = { x: t.x + tRad, y: t.y + tRad };
      const centerDistPx = Math.hypot(tCenter.x - mCenter.x, tCenter.y - mCenter.y);
      const edgeDistPx = Math.max(0, centerDistPx - mRad - tRad);
      const edgeDistFt = Math.round((edgeDistPx / gridSize) * 5);
      if (edgeDistFt <= maxRangeFt + 5 && edgeDistFt < bestDistFt) {
        bestDistFt = edgeDistFt;
        nearest = t;
      }
    }
    return nearest;
  }, [tokens, gridSize]);

  const handleQuickRollDmMonsterAction = useCallback((action: MonsterActionItem) => {
    const singleToken = selectedTokenIds.length === 1 ? tokens.find(t => t.id === selectedTokenIds[0]) : null;
    if (!singleToken) return;

    const isMulti = Boolean(action.isMultiattack || action.type === 'multiattack');
    if (isMulti) {
      const hudData = memoizedDmMonsterHudData || buildDmMonsterHudData(singleToken, compendiumMonsters);
      const availableAttacks = (hudData?.attacks || []).filter(a => !a.isMultiattack && a.type !== 'multiattack');
      const expandedStrikes: MonsterActionItem[] = [];
      if (action.multiattackActions && action.multiattackActions.length > 0) {
        for (const sub of action.multiattackActions) {
          const found = availableAttacks.find(
            a => a.id === sub.actionId || a.name.toLowerCase() === sub.name.toLowerCase()
          );
          if (found) {
            for (let c = 0; c < sub.count; c++) expandedStrikes.push(found);
          }
        }
      }
      if (expandedStrikes.length === 0 && availableAttacks.length > 0) {
        expandedStrikes.push(availableAttacks[0], availableAttacks[0]);
      }

      if (expandedStrikes.length > 0) {
        const firstStrike = expandedStrikes[0];
        const maxReach = Math.max(...expandedStrikes.map(s => s.rangeFt || 5), 5);
        const nearestTarget = findNearestHostileTargetForMonster(singleToken, maxReach);
        if (nearestTarget && handleDmTargetTokenRef.current) {
          const queueObj = {
            actions: expandedStrikes,
            currentIndex: 0,
            parentName: action.name
          };
          dmMultiattackQueueRef.current = queueObj;
          setDmMultiattackQueue(queueObj);
          handleDmTargetTokenRef.current(nearestTarget, firstStrike);
          return;
        }
        // If no target in immediate reach and Auto Roll is OFF, arm Multiattack on the map so DM can click targets
        if (!isDmAutoRollEnabled) {
          handleSelectDmMonsterAction(action);
          return;
        }
        // Otherwise roll each strike in the Multiattack routine with animations & 3D dice
        expandedStrikes.forEach((strike, idx) => {
          setTimeout(() => {
            executeMonsterRoll(singleToken, strike);
          }, idx * 650);
        });
        return;
      }
    }

    // For single attacks: if a hostile/player token is within reach, resolve against them (with directional JB2A FX + HP damage)!
    const isOffensive = Boolean(action.hitBonus !== undefined || action.damageFormula !== undefined || action.saveDc !== undefined);
    if (isOffensive && !action.isSelfAction && !action.isHeal) {
      const nearestTarget = findNearestHostileTargetForMonster(singleToken, action.rangeFt || 5);
      if (nearestTarget && handleDmTargetTokenRef.current) {
        handleDmTargetTokenRef.current(nearestTarget, action);
        return;
      }
      if (!isDmAutoRollEnabled) {
        // When Auto Roll is OFF and no adjacent target was auto-found, open the CombatDicePromptModal or arm targeting
        const anyPlayerToken = tokens.find(t => t.id !== singleToken.id && !t.isCondition && (t.isPlayer || !isMonsterToken(t)));
        if (anyPlayerToken && handleDmTargetTokenRef.current) {
          handleDmTargetTokenRef.current(anyPlayerToken, action);
          return;
        }
      }
    }

    executeMonsterRoll(singleToken, action);
  }, [selectedTokenIds, tokens, memoizedDmMonsterHudData, compendiumMonsters, findNearestHostileTargetForMonster, isDmAutoRollEnabled, handleSelectDmMonsterAction, executeMonsterRoll]);

  const handleRollDmMonsterToHit = useCallback((action: MonsterActionItem) => {
    const singleToken = selectedTokenIds.length === 1 ? tokens.find(t => t.id === selectedTokenIds[0]) : null;
    if (!singleToken || action.hitBonus === undefined) return;

    const rawHit = typeof action.hitBonus === 'number'
      ? action.hitBonus
      : (parseInt(String(action.hitBonus).replace('+', ''), 10) || 0);
    const modStr = rawHit >= 0 ? `+${rawHit}` : `${rawHit}`;
    const d20 = Math.floor(Math.random() * 20) + 1;
    const total = d20 + rawHit;
    const isCrit = d20 === 20;
    const isFumble = d20 === 1;

    const diceEvent: DdbDiceRollEvent = {
      id: `roll-${Date.now()}`,
      characterName: singleToken.name || 'Monster',
      avatarUrl: singleToken.url,
      action: `${action.name} (To Hit)`,
      rollType: 'attack',
      formula: `1d20 ${modStr}`,
      diceNotation: '1d20',
      dice: [{ sides: 20, result: d20, type: 'd20' }],
      modifier: rawHit,
      total,
      isCritical: isCrit,
      isFumble: isFumble,
      theme: 'rust',
      themeColor: isCrit ? '#10b981' : isFumble ? '#ef4444' : '#dc2626',
      timestamp: Date.now(),
      source: 'local'
    };

    if (socketRef.current?.connected) {
      socketRef.current.emit('SYNC_LOCAL_DICE_ROLL', diceEvent);
    }
    if (typeof window !== 'undefined' && (window as any).__mistwalkerRoll3d) {
      (window as any).__mistwalkerRoll3d(diceEvent);
    }

    toast.success(`${singleToken.name}: ${action.name} To Hit!`, {
      description: isCrit
        ? `CRITICAL HIT! Nat 20 ${modStr} = ${total}`
        : isFumble
        ? `NATURAL 1 FUMBLE! Nat 1 ${modStr} = ${total}`
        : `Rolled ${d20} ${modStr} = ${total} to Hit!`
    });
  }, [selectedTokenIds, tokens]);

  const handleRollDmMonsterDamage = useCallback((action: MonsterActionItem) => {
    const singleToken = selectedTokenIds.length === 1 ? tokens.find(t => t.id === selectedTokenIds[0]) : null;
    if (!singleToken || !action.damageFormula) return;

    const evalDmg = evaluateDiceFormula(action.damageFormula, false);
    let rolledDamage = evalDmg.total;
    let damageBreakdown = `${evalDmg.breakdown} ${action.damageType || ''}`.trim();
    const diceResults = evalDmg.dice.map(d => ({ sides: d.sides, result: d.result, type: d.type || `d${d.sides}` }));

    if (action.secondaryDamageFormula) {
      const evalSec = evaluateDiceFormula(action.secondaryDamageFormula, false);
      rolledDamage += evalSec.total;
      damageBreakdown += ` + ${evalSec.breakdown} ${action.secondaryDamageType || ''}`.trim();
      diceResults.push(...evalSec.dice.map(d => ({ sides: d.sides, result: d.result, type: d.type || `d${d.sides}` })));
    }

    const diceEvent: DdbDiceRollEvent = {
      id: `roll-${Date.now()}`,
      characterName: singleToken.name || 'Monster',
      avatarUrl: singleToken.url,
      action: `${action.name} (Damage)`,
      rollType: action.isHeal ? 'heal' : 'damage',
      formula: `${action.damageFormula}${action.secondaryDamageFormula ? ` + ${action.secondaryDamageFormula}` : ''} → ${damageBreakdown}`,
      diceNotation: diceResults.map(d => d.type).join('+') || '1d6',
      dice: diceResults,
      total: rolledDamage,
      isCritical: false,
      isFumble: false,
      theme: 'rust',
      themeColor: '#dc2626',
      timestamp: Date.now(),
      source: 'local'
    };

    if (socketRef.current?.connected) {
      socketRef.current.emit('SYNC_LOCAL_DICE_ROLL', diceEvent);
    }
    if (typeof window !== 'undefined' && (window as any).__mistwalkerRoll3d) {
      (window as any).__mistwalkerRoll3d(diceEvent);
    }

    toast.success(`${singleToken.name}: ${action.name} Damage!`, {
      description: `Rolled ${rolledDamage} total (${damageBreakdown})`
    });
  }, [selectedTokenIds, tokens]);

  const handleRollDmMonsterSaveDc = useCallback((action: MonsterActionItem) => {
    const singleToken = selectedTokenIds.length === 1 ? tokens.find(t => t.id === selectedTokenIds[0]) : null;
    if (!singleToken || !action.saveDc) return;

    const saveDc = action.saveDc;
    const ab = action.saveAbility || 'Save';
    const d20 = Math.floor(Math.random() * 20) + 1;
    const passed = d20 >= saveDc;

    const diceEvent: DdbDiceRollEvent = {
      id: `roll-${Date.now()}`,
      characterName: `${singleToken.name || 'Monster'} • ${action.name}`,
      avatarUrl: singleToken.url,
      action: `${ab} Save vs DC ${saveDc}`,
      rollType: 'save',
      formula: `1d20 vs DC ${saveDc} → [${d20}]`,
      diceNotation: '1d20',
      dice: [{ sides: 20, result: d20, type: 'd20' }],
      total: d20,
      isCritical: d20 === 20,
      isFumble: d20 === 1,
      theme: 'rust',
      themeColor: passed ? '#10b981' : '#ef4444',
      timestamp: Date.now(),
      source: 'local'
    };

    if (socketRef.current?.connected) socketRef.current.emit('SYNC_LOCAL_DICE_ROLL', diceEvent);
    if (typeof window !== 'undefined' && (window as any).__mistwalkerRoll3d) {
      (window as any).__mistwalkerRoll3d(diceEvent);
    }

    if (passed) {
      toast.success(`🛡️ DC ${saveDc} ${ab} Save SUCCESS (Rolled ${d20})`, {
        description: `${action.name}: Target succeeded on saving throw!`
      });
    } else {
      toast.error(`💥 DC ${saveDc} ${ab} Save FAILED (Rolled ${d20})`, {
        description: `${action.name}: Target failed saving throw (DC ${saveDc})!`
      });
    }
  }, [selectedTokenIds, tokens]);

  const handleRollDmMonsterAbilityCheck = useCallback((ability: string, score: number) => {
    const singleToken = selectedTokenIds.length === 1 ? tokens.find(t => t.id === selectedTokenIds[0]) : null;
    if (!singleToken) return;

    const mod = Math.floor((score - 10) / 2);
    const modStr = mod >= 0 ? `+${mod}` : `${mod}`;
    const d20 = Math.floor(Math.random() * 20) + 1;
    const total = d20 + mod;

    const diceEvent: DdbDiceRollEvent = {
      id: `roll-${Date.now()}`,
      characterName: singleToken.name || 'Monster',
      avatarUrl: singleToken.url,
      action: `${ability} Check`,
      rollType: 'check',
      formula: `1d20 ${modStr} → [${d20}] ${modStr} = ${total}`,
      diceNotation: '1d20',
      dice: [{ sides: 20, result: d20, type: 'd20' }],
      modifier: mod,
      total,
      isCritical: d20 === 20,
      isFumble: d20 === 1,
      theme: 'rust',
      themeColor: d20 === 20 ? '#10b981' : d20 === 1 ? '#ef4444' : '#f59e0b',
      timestamp: Date.now(),
      source: 'local'
    };

    if (socketRef.current?.connected) socketRef.current.emit('SYNC_LOCAL_DICE_ROLL', diceEvent);
    if (typeof window !== 'undefined' && (window as any).__mistwalkerRoll3d) {
      (window as any).__mistwalkerRoll3d(diceEvent);
    }

    toast.success(`${singleToken.name}: ${ability} Check = ${total}`, {
      description: `d20: ${d20} ${modStr} = ${total}`
    });
  }, [selectedTokenIds, tokens]);

  const handleRollDmMonsterSavingThrow = useCallback((ability: string, score: number) => {
    const singleToken = selectedTokenIds.length === 1 ? tokens.find(t => t.id === selectedTokenIds[0]) : null;
    if (!singleToken) return;

    const mod = Math.floor((score - 10) / 2);
    const modStr = mod >= 0 ? `+${mod}` : `${mod}`;
    const d20 = Math.floor(Math.random() * 20) + 1;
    const total = d20 + mod;

    const diceEvent: DdbDiceRollEvent = {
      id: `roll-${Date.now()}`,
      characterName: singleToken.name || 'Monster',
      avatarUrl: singleToken.url,
      action: `${ability} Saving Throw`,
      rollType: 'save',
      formula: `1d20 ${modStr} → [${d20}] ${modStr} = ${total}`,
      diceNotation: '1d20',
      dice: [{ sides: 20, result: d20, type: 'd20' }],
      modifier: mod,
      total,
      isCritical: d20 === 20,
      isFumble: d20 === 1,
      theme: 'rust',
      themeColor: d20 === 20 ? '#10b981' : d20 === 1 ? '#ef4444' : '#3b82f6',
      timestamp: Date.now(),
      source: 'local'
    };

    if (socketRef.current?.connected) socketRef.current.emit('SYNC_LOCAL_DICE_ROLL', diceEvent);
    if (typeof window !== 'undefined' && (window as any).__mistwalkerRoll3d) {
      (window as any).__mistwalkerRoll3d(diceEvent);
    }

    toast.success(`${singleToken.name}: ${ability} Save = ${total}`, {
      description: `d20: ${d20} ${modStr} = ${total}`
    });
  }, [selectedTokenIds, tokens]);

  const handleRollDmMonsterInitiative = useCallback(() => {
    const singleToken = selectedTokenIds.length === 1 ? tokens.find(t => t.id === selectedTokenIds[0]) : null;
    if (!singleToken) return;

    const dmMonsterHudData = buildDmMonsterHudData(singleToken, compendiumMonsters);
    const bonus = dmMonsterHudData?.initiativeBonus ?? 0;
    const d20 = Math.floor(Math.random() * 20) + 1;
    const total = Math.max(1, d20 + bonus);
    const modStr = bonus >= 0 ? `+${bonus}` : `${bonus}`;

    const diceEvent: DdbDiceRollEvent = {
      id: `roll-${Date.now()}`,
      characterName: singleToken.name || 'Monster',
      avatarUrl: singleToken.url,
      action: 'Initiative Roll',
      rollType: 'check',
      formula: `1d20 ${modStr} → [${d20}] ${modStr} = ${total}`,
      diceNotation: '1d20',
      dice: [{ sides: 20, result: d20, type: 'd20' }],
      modifier: bonus,
      total,
      isCritical: d20 === 20,
      isFumble: d20 === 1,
      theme: 'rust',
      themeColor: d20 === 20 ? '#10b981' : d20 === 1 ? '#ef4444' : '#f59e0b',
      timestamp: Date.now(),
      source: 'local'
    };

    if (socketRef.current?.connected) {
      socketRef.current.emit('SYNC_LOCAL_DICE_ROLL', diceEvent);
    }
    if (typeof window !== 'undefined' && (window as any).__mistwalkerRoll3d) {
      (window as any).__mistwalkerRoll3d(diceEvent);
    }

    // Update token initiative locally & via socket
    setTokens(prev => {
      const next = prev.map(t => t.id === singleToken.id ? { ...t, initiative: total } : t);
      if (mapsDataRef.current[activeMapId]) mapsDataRef.current[activeMapId].tokens = next;
      if (socketRef.current?.connected && (activeMapIdRef.current === liveMapIdRef.current)) socketRef.current.emit('SYNC_TOKENS', next);
      return next;
    });

    // Update or insert into Combat Tracker
    setCombatTrackerCombatants(prev => {
      const existingIdx = prev.findIndex(c => c.tokenId === singleToken.id || c.id === singleToken.id || (c.name && singleToken.name && c.name.toLowerCase() === singleToken.name.toLowerCase()));
      if (existingIdx !== -1) {
        const next = [...prev];
        next[existingIdx] = { ...next[existingIdx], initiative: total };
        return next;
      } else {
        const newCombatant = {
          id: singleToken.id,
          name: singleToken.name || 'Monster',
          type: 'enemy' as const,
          initiative: total,
          initiativeBonus: bonus,
          maxHp: singleToken.maxHp || singleToken.hp || 10,
          currentHp: singleToken.currentHp ?? singleToken.hp ?? 10,
          ac: singleToken.ac || 10,
          passivePerception: dmMonsterHudData?.passivePerception || 10,
          conditions: singleToken.conditions || [],
          elevation: singleToken.elevation || 0,
          isFlying: Boolean(singleToken.isFlying)
        };
        return [...prev, newCombatant];
      }
    });

    toast.success(`🎲 ${singleToken.name} rolled Initiative: ${total}!`, {
      description: `d20: ${d20} ${modStr} = ${total}. Set in Combat Tracker.`
    });
  }, [selectedTokenIds, tokens, compendiumMonsters, activeMapId]);

  const handleRollDmMonsterPerception = useCallback(() => {
    const singleToken = selectedTokenIds.length === 1 ? tokens.find(t => t.id === selectedTokenIds[0]) : null;
    if (!singleToken) return;

    const dmMonsterHudData = buildDmMonsterHudData(singleToken, compendiumMonsters);
    const pp = dmMonsterHudData?.passivePerception || 10;
    const bonus = pp - 10;
    const d20 = Math.floor(Math.random() * 20) + 1;
    const total = d20 + bonus;
    const modStr = bonus >= 0 ? `+${bonus}` : `${bonus}`;

    const diceEvent: DdbDiceRollEvent = {
      id: `roll-${Date.now()}`,
      characterName: singleToken.name || 'Monster',
      avatarUrl: singleToken.url,
      action: 'Perception Check',
      rollType: 'check',
      formula: `1d20 ${modStr} → [${d20}] ${modStr} = ${total}`,
      diceNotation: '1d20',
      dice: [{ sides: 20, result: d20, type: 'd20' }],
      modifier: bonus,
      total,
      isCritical: d20 === 20,
      isFumble: d20 === 1,
      theme: 'rust',
      themeColor: d20 === 20 ? '#10b981' : d20 === 1 ? '#ef4444' : '#10b981',
      timestamp: Date.now(),
      source: 'local'
    };

    if (socketRef.current?.connected) socketRef.current.emit('SYNC_LOCAL_DICE_ROLL', diceEvent);
    if (typeof window !== 'undefined' && (window as any).__mistwalkerRoll3d) {
      (window as any).__mistwalkerRoll3d(diceEvent);
    }

    toast.success(`👁️ ${singleToken.name}: Perception = ${total}`, {
      description: `d20: ${d20} ${modStr} = ${total} (Passive Perception: ${pp})`
    });
  }, [selectedTokenIds, tokens, compendiumMonsters]);

  const handleInspectDmMonsterAc = useCallback(() => {
    const singleToken = selectedTokenIds.length === 1 ? tokens.find(t => t.id === selectedTokenIds[0]) : null;
    if (!singleToken) return;
    const dmMonsterHudData = buildDmMonsterHudData(singleToken, compendiumMonsters);
    toast.info(`🛡️ ${singleToken.name} Armor Class: ${dmMonsterHudData?.ac || singleToken.ac || 10}`, {
      description: dmMonsterHudData?.acNotes ? `Notes: ${dmMonsterHudData.acNotes}` : 'Standard Armor Class rating.'
    });
  }, [selectedTokenIds, tokens, compendiumMonsters]);

  const handleInspectDmMonsterSpeed = useCallback(() => {
    const singleToken = selectedTokenIds.length === 1 ? tokens.find(t => t.id === selectedTokenIds[0]) : null;
    if (!singleToken) return;
    const dmMonsterHudData = buildDmMonsterHudData(singleToken, compendiumMonsters);
    toast.info(`👟 ${singleToken.name} Movement Speeds`, {
      description: dmMonsterHudData?.speed || singleToken.speed || '30 ft.'
    });
  }, [selectedTokenIds, tokens, compendiumMonsters]);

  const handleDmTargetToken = useCallback((targetToken: Token, overrideAction?: MonsterActionItem, skipVisualEffect = false) => {
    const action = overrideAction || activeDmMonsterAction;
    const singleToken = selectedTokenIds.length === 1 ? tokens.find(t => t.id === selectedTokenIds[0]) : null;
    if (!singleToken || !action) return;

    // 0. Resolve target token real AC and HP
    const charStats = resolveTokenCharacterStats(targetToken, compendiumCharacters);
    const defTargetMonster = findDefaultMonsterByName(targetToken.name);
    const targetAc = charStats.ac ?? targetToken.ac ?? defTargetMonster?.ac ?? 10;
    const targetMaxHp = charStats.maxHp ?? targetToken.maxHp ?? defTargetMonster?.hp ?? 10;
    const targetCurrentHp = targetToken.currentHp !== undefined ? targetToken.currentHp : (targetToken.hp !== undefined ? targetToken.hp : targetMaxHp);

    // 1. Calculate distance on battlemap grid
    const cRadius = ((singleToken.size || 1) * gridSize) / 2;
    const tRadius = ((targetToken.size || 1) * gridSize) / 2;
    const casterCenter = { x: singleToken.x + cRadius, y: singleToken.y + cRadius };
    const targetCenter = { x: targetToken.x + tRadius, y: targetToken.y + tRadius };
    const distPx = Math.hypot(targetCenter.x - casterCenter.x, targetCenter.y - casterCenter.y);
    const distFt = Math.round((distPx / gridSize) * 5);

    // Range advisory
    if (action.rangeFt && action.rangeFt > 0 && distFt > action.rangeFt + 5) {
      toast.info(`Target ${targetToken.name} is ${distFt} ft away (${action.name} range: ${action.rangeFt} ft). Executing action.`);
    }

    // 2. Visual Animation & Sound
    let matchedAsset = resolveMonsterActionJb2aAsset(action) || activeEquippedAsset;
    if (!matchedAsset) {
      matchedAsset = findJb2aAsset('attack_slash') || JB2A_REGISTRY.find(a => a.id === 'attack_slash');
    }

    const isSelfTarget = targetToken.id === singleToken.id;
    const isTrajectory = !isSelfTarget && (
      matchedAsset?.paradigm === 'projectile' ||
      matchedAsset?.paradigm === 'ray' ||
      Boolean(matchedAsset?.projectileWebm && distFt > 10)
    );
    const isDirectionalMeleeOrCone = !isSelfTarget && !isTrajectory && (
      matchedAsset?.paradigm === 'cone' ||
      matchedAsset?.paradigm === 'line' ||
      matchedAsset?.shape === 'cone' ||
      matchedAsset?.shape === 'line'
    );
    const aimAngleDeg = Math.atan2(targetCenter.y - casterCenter.y, targetCenter.x - casterCenter.x) * (180 / Math.PI);

    if (matchedAsset && !skipVisualEffect) {
      if (isPolymorphAsset(matchedAsset)) {
        setPolymorphPending({
          targetToken,
          casterToken: singleToken,
          asset: matchedAsset
        });
        setActiveDmMonsterAction(null);
        return;
      }
      if (isSpiritualWeaponAsset(matchedAsset)) {
        spawnDmSpiritualWeapon(matchedAsset, targetCenter, singleToken, action);
      } else {
        const newEffect: VttEffectInstance = {
          id: `eff_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
          name: isSelfTarget ? matchedAsset.name : `${matchedAsset.name} (${targetToken.name})`,
          label: isSelfTarget ? matchedAsset.label : `${matchedAsset.label} on ${targetToken.name}`,
          assetKey: matchedAsset.id,
          videoUrl: (isTrajectory && matchedAsset.projectileWebm) ? matchedAsset.projectileWebm : matchedAsset.webm,
          loopVideoUrl: matchedAsset.loopWebm,
          thumbUrl: matchedAsset.thumb,
          paradigm: isTrajectory ? 'projectile' : matchedAsset.paradigm,
          x: isTrajectory ? casterCenter.x : targetCenter.x,
          y: isTrajectory ? casterCenter.y : targetCenter.y,
          originX: casterCenter.x,
          originY: casterCenter.y,
          targetX: targetCenter.x,
          targetY: targetCenter.y,
          sizeFt: matchedAsset.defaultSizeFt || 5,
          rotation: (isTrajectory || isDirectionalMeleeOrCone) ? aimAngleDeg : 0,
          opacity: 1.0,
          blendMode: matchedAsset.blendMode,
          isPersistent: Boolean(matchedAsset.isPersistent),
          loop: Boolean(matchedAsset.isPersistent),
          attachedTokenId: isSelfTarget ? singleToken.id : undefined,
          castTime: Date.now(),
          durationMs: isTrajectory ? 2500 : 4000,
          soundKey: matchedAsset.soundKey || 'sword-hit',
          color: matchedAsset.color,
          trajectory: isTrajectory ? {
            startX: casterCenter.x,
            startY: casterCenter.y,
            endX: targetCenter.x,
            endY: targetCenter.y,
            speedPxSec: 1400,
            burstOnImpact: true,
            burstVideoUrl: matchedAsset.burstWebm || matchedAsset.webm,
            burstSoundKey: matchedAsset.soundKey || 'sword-hit'
          } : undefined,
          ownerId: singleToken.id,
          casterName: singleToken.name
        };
        setEffects(prev => [...prev, newEffect]);
        if (matchedAsset.soundKey) {
          soundCatalog.play(matchedAsset.soundKey);
        } else {
          soundCatalog.play('sword-hit');
        }
        if (socketRef.current?.connected) {
          socketRef.current.emit('EFFECT_SPAWN', newEffect);
        }
      }
    }

    // 3. Combat Resolution (To-Hit, Save, Damage, HP Mutation)
    if (!isDmAutoRollEnabled) {
      const isAttackAction = Boolean(
        action.hitBonus !== undefined ||
        action.category === 'attacks' ||
        action.type === 'attack'
      );
      const rawHit = typeof action.hitBonus === 'number'
        ? action.hitBonus
        : (parseInt(String(action.hitBonus || '+0').replace('+', ''), 10) || 0);
      const atkFormula = action.damageFormula
        ? (action.secondaryDamageFormula ? `${action.damageFormula} + ${action.secondaryDamageFormula}` : action.damageFormula)
        : (action.isHeal ? '1d8 + 3' : '1d8');

      setPendingDmCombatRoll({
        actor: {
          id: singleToken.id,
          name: singleToken.name,
          avatarUrl: singleToken.url || singleToken.avatarUrl
        },
        target: {
          id: targetToken.id,
          name: targetToken.name,
          avatarUrl: targetToken.url || targetToken.avatarUrl,
          ac: targetAc,
          currentHp: targetCurrentHp,
          maxHp: targetMaxHp
        },
        action: action as any,
        phase: isAttackAction ? 'to_hit' : 'damage',
        hitBonus: rawHit,
        damageFormula: atkFormula,
        isHeal: Boolean(action.isHeal),
        saveDc: action.saveDc ? Number(action.saveDc) : undefined,
        saveAbility: action.saveAbility,
        isAttack: isAttackAction
      });

      // Clear active reticle while modal is open; handleResolveDmHit / handleResolveDmDamage will advance multiattack queue
      setActiveDmMonsterAction(null);
      setActiveEquippedAsset(null);
      setAimOrigin(null);
      setAimCurrent(null);
      setTool('pan');
      return;
    }

    const diceResults: Array<{ sides: number; result: number; type: string }> = [];
    let isHit = true;
    let isCrit = false;
    let isFumble = false;
    let attackTotal = 0;
    let d20Result = 0;

    // A. Attack roll if hitBonus is present
    if (action.hitBonus !== undefined) {
      const rawHit = typeof action.hitBonus === 'number'
        ? action.hitBonus
        : (parseInt(String(action.hitBonus).replace('+', ''), 10) || 0);
      d20Result = Math.floor(Math.random() * 20) + 1;
      attackTotal = d20Result + rawHit;
      isCrit = d20Result === 20;
      isFumble = d20Result === 1;
      isHit = isCrit || (!isFumble && attackTotal >= targetAc);
      diceResults.push({ sides: 20, result: d20Result, type: 'd20' });
    }

    // B. Saving Throw roll if saveDc is present and no hitBonus
    let saveFailed = true;
    let targetSaveRoll = 0;
    if (action.saveDc && action.hitBonus === undefined) {
      const saveD20 = Math.floor(Math.random() * 20) + 1;
      targetSaveRoll = saveD20;
      saveFailed = targetSaveRoll < action.saveDc;
    }

    // C. Damage calculation (Primary + Secondary)
    let rolledDamage = 0;
    let damageBreakdown = '';
    if (action.damageFormula) {
      if (action.hitBonus !== undefined && !isHit) {
        rolledDamage = 0;
      } else {
        const evalDmg = evaluateDiceFormula(action.damageFormula, isCrit);
        rolledDamage = evalDmg.total;
        damageBreakdown = evalDmg.breakdown;
        diceResults.push(...evalDmg.dice.map(d => ({ sides: d.sides, result: d.result, type: d.type || `d${d.sides}` })));

        if (action.secondaryDamageFormula) {
          const evalSec = evaluateDiceFormula(action.secondaryDamageFormula, isCrit);
          rolledDamage += evalSec.total;
          damageBreakdown += ` + ${evalSec.breakdown} ${action.secondaryDamageType || ''}`.trim();
          diceResults.push(...evalSec.dice.map(d => ({ sides: d.sides, result: d.result, type: d.type || `d${d.sides}` })));
        }

        if (action.saveDc && !saveFailed) {
          // Half damage on save success
          rolledDamage = Math.floor(rolledDamage / 2);
        }
      }
    }

    // D. Apply HP Mutation to Target Token
    const deltaHp = action.isHeal ? rolledDamage : -rolledDamage;
    if (deltaHp !== 0 && (action.hitBonus === undefined || isHit)) {
      setTokens(prev => {
        const next = prev.map(t => {
          if (t.id !== targetToken.id) return t;
          const currentMax = t.maxHp || targetMaxHp;
          const current = t.currentHp !== undefined ? t.currentHp : (t.hp !== undefined ? t.hp : currentMax);
          let nextHp = current;
          let nextTemp = t.tempHp || 0;

          if (deltaHp < 0) {
            const dmg = Math.abs(deltaHp);
            if (nextTemp > 0) {
              if (nextTemp >= dmg) {
                nextTemp -= dmg;
              } else {
                const rem = dmg - nextTemp;
                nextTemp = 0;
                nextHp = Math.max(0, nextHp - rem);
              }
            } else {
              nextHp = Math.max(0, nextHp - dmg);
            }
          } else if (deltaHp > 0) {
            nextHp = Math.min(currentMax, nextHp + deltaHp);
          }

          return { ...t, currentHp: nextHp, hp: nextHp, tempHp: nextTemp };
        });

        if (mapsDataRef.current[activeMapId]) mapsDataRef.current[activeMapId].tokens = next;
        if (socketRef.current?.connected && (activeMapIdRef.current === liveMapIdRef.current)) {
          const syncedTokens = prepareTokensForSync(next, compendiumMonsters, combatTrackerCombatants);
          socketRef.current.emit('SYNC_TOKENS', syncedTokens);
        }
        return next;
      });

      setCombatTrackerCombatants(prev => prev.map(c => {
        if (c.id === targetToken.id || (c as any).tokenId === targetToken.id || (c.name && targetToken.name && c.name.toLowerCase() === targetToken.name.toLowerCase())) {
          const currentMax = c.maxHp || targetMaxHp;
          const current = c.currentHp !== undefined ? c.currentHp : currentMax;
          const nextHp = Math.max(0, Math.min(currentMax, current + deltaHp));
          return { ...c, currentHp: nextHp };
        }
        return c;
      }));
    }

    // E. 3D Physics Dice Roll broadcast
    const rawHit = action.hitBonus !== undefined ? (parseInt(String(action.hitBonus).replace('+', ''), 10) || 0) : 0;
    const hitSignStr = rawHit >= 0 ? `+ ${rawHit}` : `- ${Math.abs(rawHit)}`;
    const diceEvent: DdbDiceRollEvent = {
      id: `roll-${Date.now()}`,
      characterName: singleToken.name || 'Monster',
      avatarUrl: singleToken.url,
      action: `${action.name} vs ${targetToken.name}`,
      rollType: action.isHeal ? 'heal' : (action.hitBonus !== undefined ? 'attack' : 'damage'),
      formula: action.hitBonus !== undefined
        ? `1d20 ${hitSignStr} → [${d20Result}] ${hitSignStr} = ${attackTotal} vs AC ${targetAc}${isHit && action.damageFormula ? ` | Dmg: ${action.damageFormula} → ${damageBreakdown}` : ''}`
        : `${action.damageFormula || ''} → ${damageBreakdown}`,
      diceNotation: diceResults.map(d => d.type).join('+') || '1d20',
      dice: diceResults.length > 0 ? diceResults : [{ sides: 20, result: d20Result || 10, type: 'd20' }],
      total: action.hitBonus !== undefined ? attackTotal : rolledDamage,
      isCritical: isCrit,
      isFumble: isFumble,
      theme: 'rust',
      themeColor: isCrit ? '#10b981' : isFumble ? '#ef4444' : '#dc2626',
      timestamp: Date.now(),
      source: 'local'
    };

    if (socketRef.current?.connected) {
      socketRef.current.emit('SYNC_LOCAL_DICE_ROLL', diceEvent);
    }
    if (typeof window !== 'undefined' && (window as any).__mistwalkerRoll3d) {
      (window as any).__mistwalkerRoll3d(diceEvent);
    }

    // F. Update Monster Consumable State
    setTokens(prev => {
      const next = prev.map(t => {
        if (t.id !== singleToken.id) return t;
        const curState = t.monsterState || {
          rechargeAvailable: {},
          spellSlotsUsed: {},
          legendaryActionsMax: 3,
          legendaryActionsUsed: 0
        };
        const nextState = { ...curState };
        if (action.recharge) {
          nextState.rechargeAvailable = { ...nextState.rechargeAvailable, [action.name]: false };
        }
        if (action.category === 'legendary') {
          const cost = action.legendaryCost || 1;
          nextState.legendaryActionsUsed = Math.min(nextState.legendaryActionsMax, (nextState.legendaryActionsUsed || 0) + cost);
        }
        if (action.level && action.level > 0) {
          nextState.spellSlotsUsed = { ...nextState.spellSlotsUsed, [action.level]: (nextState.spellSlotsUsed[action.level] || 0) + 1 };
        }
        return { ...t, monsterState: nextState };
      });
      if (mapsDataRef.current[activeMapId]) mapsDataRef.current[activeMapId].tokens = next;
      if (socketRef.current?.connected && (activeMapIdRef.current === liveMapIdRef.current)) {
        const syncedTokens = prepareTokensForSync(next, compendiumMonsters, combatTrackerCombatants);
        socketRef.current.emit('SYNC_TOKENS', syncedTokens);
      }
      return next;
    });

    // G. Descriptive Toast & Feedback
    if (action.hitBonus !== undefined) {
      if (isCrit) {
        toast.success(`💥 CRITICAL HIT! ${singleToken.name}'s ${action.name} strikes ${targetToken.name}!`, {
          description: `Attack: Natural 20 (${attackTotal}) vs AC ${targetAc} • Dealt ${rolledDamage} ${action.damageType || ''} damage!`
        });
      } else if (isFumble) {
        toast.error(`❌ CRITICAL MISS! ${singleToken.name}'s ${action.name} fumbled!`, {
          description: `Attack: Natural 1 vs AC ${targetAc} • Misses ${targetToken.name}.`
        });
      } else if (isHit) {
        toast.success(`⚔️ ${singleToken.name}'s ${action.name} hits ${targetToken.name}!`, {
          description: `Attack: ${attackTotal} vs AC ${targetAc} • Dealt ${rolledDamage} ${action.damageType || ''} damage.`
        });
      } else {
        toast.info(`🛡️ ${singleToken.name}'s ${action.name} missed ${targetToken.name}.`, {
          description: `Attack: ${attackTotal} vs AC ${targetAc} (Miss).`
        });
      }
    } else if (action.saveDc) {
      toast.success(`✨ ${singleToken.name} unleashed ${action.name} on ${targetToken.name}!`, {
        description: `DC ${action.saveDc} ${action.saveAbility || ''} Save: Target rolled ${targetSaveRoll} (${saveFailed ? 'FAILED' : 'SUCCESS'}) • Dealt ${rolledDamage} ${action.damageType || ''} damage.`
      });
    } else {
      toast.success(`${singleToken.name} executed ${action.name} on ${targetToken.name}!`, {
        description: action.isHeal ? `Restored +${rolledDamage} HP.` : (rolledDamage > 0 ? `Dealt ${rolledDamage} ${action.damageType || ''} damage.` : action.description)
      });
    }

    // Advance Multiattack queue or clear targeting while keeping token selected
    advanceOrClearDmMonsterTargeting();
  }, [activeDmMonsterAction, activeEquippedAsset, selectedTokenIds, tokens, gridSize, activeMapId, isDmAutoRollEnabled, compendiumCharacters, compendiumMonsters, combatTrackerCombatants, prepareTokensForSync, advanceOrClearDmMonsterTargeting]);

  useEffect(() => {
    handleDmTargetTokenRef.current = handleDmTargetToken;
  }, [handleDmTargetToken]);

  const handleDmTargetSelf = useCallback(() => {
    const singleToken = selectedTokenIds.length === 1 ? tokens.find(t => t.id === selectedTokenIds[0]) : null;
    if (singleToken && activeDmMonsterAction) {
      handleDmTargetToken(singleToken, activeDmMonsterAction);
    }
  }, [selectedTokenIds, tokens, activeDmMonsterAction, handleDmTargetToken]);

  const handleResolveDmHit = useCallback((result: {
    d20: number;
    total: number;
    isCrit: boolean;
    isFumble: boolean;
    hits: boolean;
    advantageMode: RollAdvantageMode;
  }) => {
    if (!pendingDmCombatRoll) return;
    const { actor, target, action } = pendingDmCombatRoll;

    if (!result.hits) {
      toast.error(
        result.isFumble
          ? `${actor.name}'s ${action.name} MISSED ${target.name} (Natural 1 Fumble)!`
          : `${actor.name}'s ${action.name} missed ${target.name} (Rolled ${result.total} vs AC ${target.ac || 10}).`
      );
      setPendingDmCombatRoll(null);
      advanceOrClearDmMonsterTargeting();
      return;
    }

    toast.success(
      result.isCrit
        ? `💥 ${actor.name} CRITICAL HIT on ${target.name}! (Nat 20) — Roll damage!`
        : `🎯 ${actor.name} hits ${target.name}! (Rolled ${result.total} vs AC ${target.ac || 10}) — Roll damage!`
    );

    setPendingDmCombatRoll(prev => prev ? {
      ...prev,
      phase: 'damage',
      d20Roll: result.d20,
      toHitTotal: result.total,
      isCrit: result.isCrit,
      isFumble: result.isFumble
    } : null);
  }, [pendingDmCombatRoll]);

  const handleResolveDmDamage = useCallback((result: {
    damageTotal: number;
    breakdown: string;
    isCrit: boolean;
    diceEvent?: DdbDiceRollEvent;
  }) => {
    if (!pendingDmCombatRoll) return;
    const { actor, target, action, isHeal } = pendingDmCombatRoll;
    const targetToken = tokens.find(t => t.id === target.id);
    const deltaHp = isHeal ? result.damageTotal : -result.damageTotal;

    if (targetToken && deltaHp !== 0) {
      setTokens(prev => {
        const next = prev.map(t => {
          if (t.id !== targetToken.id) return t;
          const currentMax = t.maxHp || target.maxHp || 10;
          const current = t.currentHp !== undefined ? t.currentHp : (t.hp !== undefined ? t.hp : currentMax);
          let nextHp = current;
          let nextTemp = t.tempHp || 0;

          if (deltaHp < 0) {
            const dmg = Math.abs(deltaHp);
            if (nextTemp > 0) {
              if (nextTemp >= dmg) {
                nextTemp -= dmg;
              } else {
                const rem = dmg - nextTemp;
                nextTemp = 0;
                nextHp = Math.max(0, nextHp - rem);
              }
            } else {
              nextHp = Math.max(0, nextHp - dmg);
            }
          } else if (deltaHp > 0) {
            nextHp = Math.min(currentMax, nextHp + deltaHp);
          }

          return { ...t, currentHp: nextHp, hp: nextHp, tempHp: nextTemp };
        });

        if (mapsDataRef.current[activeMapId]) mapsDataRef.current[activeMapId].tokens = next;
        if (socketRef.current?.connected && (activeMapIdRef.current === liveMapIdRef.current)) {
          const syncedTokens = prepareTokensForSync(next, compendiumMonsters, combatTrackerCombatants);
          socketRef.current.emit('SYNC_TOKENS', syncedTokens);
        }
        return next;
      });

      setCombatTrackerCombatants(prev => prev.map(c => {
        if (c.id === targetToken.id || (c as any).tokenId === targetToken.id || (c.name && targetToken.name && c.name.toLowerCase() === targetToken.name.toLowerCase())) {
          const currentMax = c.maxHp || target.maxHp || 10;
          const current = c.currentHp !== undefined ? c.currentHp : currentMax;
          const nextHp = Math.max(0, Math.min(currentMax, current + deltaHp));
          return { ...c, currentHp: nextHp };
        }
        return c;
      }));
    }

    if (result.diceEvent) {
      if (socketRef.current?.connected) {
        socketRef.current.emit('SYNC_LOCAL_DICE_ROLL', result.diceEvent);
      }
      if (typeof window !== 'undefined' && (window as any).__mistwalkerRoll3d) {
        (window as any).__mistwalkerRoll3d(result.diceEvent);
      }
    }

    soundCatalog.play(isHeal ? 'magic_heal' : 'sword-hit');

    toast.success(
      isHeal
        ? `💚 Restored +${result.damageTotal} HP to ${target.name}!`
        : `⚔️ ${actor.name} dealt ${result.damageTotal} damage to ${target.name} with ${action.name}!`
    );

    setPendingDmCombatRoll(null);
    advanceOrClearDmMonsterTargeting();
  }, [pendingDmCombatRoll, tokens, activeMapId, compendiumMonsters, combatTrackerCombatants, prepareTokensForSync, advanceOrClearDmMonsterTargeting]);

  const handleEnableDmAutoRollAndContinue = useCallback(() => {
    if (!pendingDmCombatRoll) return;
    const { action, target } = pendingDmCombatRoll;
    handleToggleDmAutoRoll(true);
    setPendingDmCombatRoll(null);
    const targetToken = tokens.find(t => t.id === target.id);
    if (targetToken) {
      handleDmTargetToken(targetToken, action as any);
    }
  }, [pendingDmCombatRoll, handleToggleDmAutoRoll, tokens, handleDmTargetToken]);

  const handleRollDmMonsterRecharge = useCallback((action: MonsterActionItem) => {
    const singleToken = selectedTokenIds.length === 1 ? tokens.find(t => t.id === selectedTokenIds[0]) : null;
    if (!singleToken) return;

    const roll = Math.floor(Math.random() * 6) + 1;
    const targetMin = action.recharge?.includes('5') ? 5 : 6;
    const succeeded = roll >= targetMin;

    const diceEvent: DdbDiceRollEvent = {
      id: `roll-${Date.now()}`,
      characterName: singleToken.name,
      avatarUrl: singleToken.url,
      action: `${action.name} Recharge Check`,
      rollType: 'check',
      formula: `1d6 (Target ${action.recharge || '5-6'})`,
      dice: [{ sides: 6, result: roll, type: 'd6' }],
      total: roll,
      isCritical: roll === 6,
      theme: 'rust',
      themeColor: succeeded ? '#10b981' : '#dc2626',
      timestamp: Date.now(),
      source: 'local'
    };

    if (socketRef.current?.connected) {
      socketRef.current.emit('SYNC_LOCAL_DICE_ROLL', diceEvent);
    }
    if (typeof window !== 'undefined' && (window as any).__mistwalkerRoll3d) {
      (window as any).__mistwalkerRoll3d(diceEvent);
    }

    if (succeeded) {
      setTokens(prev => {
        const next = prev.map(t => {
          if (t.id !== singleToken.id) return t;
          const state = t.monsterState || { rechargeAvailable: {}, spellSlotsUsed: {}, legendaryActionsMax: 3, legendaryActionsUsed: 0 };
          return {
            ...t,
            monsterState: {
              ...state,
              rechargeAvailable: { ...state.rechargeAvailable, [action.name]: true }
            }
          };
        });
        if (mapsDataRef.current[activeMapId]) mapsDataRef.current[activeMapId].tokens = next;
        if (socketRef.current?.connected && (activeMapIdRef.current === liveMapIdRef.current)) socketRef.current.emit('SYNC_TOKENS', next);
        return next;
      });
      toast.success(`${singleToken.name}: Recharge SUCCESS! (Rolled ${roll})`, {
        description: `${action.name} is ready to use again!`
      });
    } else {
      toast.error(`${singleToken.name}: Recharge FAILED (Rolled ${roll})`, {
        description: `Needed ${action.recharge}. Try again next round!`
      });
    }
  }, [selectedTokenIds, tokens, activeMapId]);

  const handleToggleMonsterRecharge = useCallback((actionName: string) => {
    const singleToken = selectedTokenIds.length === 1 ? tokens.find(t => t.id === selectedTokenIds[0]) : null;
    if (!singleToken) return;

    setTokens(prev => {
      const next = prev.map(t => {
        if (t.id !== singleToken.id) return t;
        const state = t.monsterState || { rechargeAvailable: {}, spellSlotsUsed: {}, legendaryActionsMax: 3, legendaryActionsUsed: 0 };
        const cur = state.rechargeAvailable[actionName] ?? true;
        return {
          ...t,
          monsterState: {
            ...state,
            rechargeAvailable: { ...state.rechargeAvailable, [actionName]: !cur }
          }
        };
      });
      if (mapsDataRef.current[activeMapId]) mapsDataRef.current[activeMapId].tokens = next;
      if (socketRef.current?.connected && (activeMapIdRef.current === liveMapIdRef.current)) socketRef.current.emit('SYNC_TOKENS', next);
      return next;
    });
  }, [selectedTokenIds, tokens, activeMapId]);

  const handleModifyMonsterHp = useCallback((delta: number) => {
    const singleToken = selectedTokenIds.length === 1 ? tokens.find(t => t.id === selectedTokenIds[0]) : null;
    if (!singleToken) return;

    const currentMax = singleToken.maxHp || 10;
    const current = singleToken.currentHp !== undefined ? singleToken.currentHp : (singleToken.hp !== undefined ? singleToken.hp : currentMax);
    const nextHp = Math.max(0, Math.min(currentMax, current + delta));

    setTokens(prev => {
      const next = prev.map(t => t.id === singleToken.id ? { ...t, currentHp: nextHp, hp: nextHp } : t);
      if (mapsDataRef.current[activeMapId]) mapsDataRef.current[activeMapId].tokens = next;
      if (socketRef.current?.connected && (activeMapIdRef.current === liveMapIdRef.current)) socketRef.current.emit('SYNC_TOKENS', next);
      return next;
    });

    setCombatTrackerCombatants(prev => prev.map(c =>
      c.id === singleToken.id || (c as any).tokenId === singleToken.id || c.name.toLowerCase() === singleToken.name.toLowerCase()
        ? { ...c, currentHp: nextHp }
        : c
    ));

    toast.info(`${singleToken.name} HP: ${nextHp} / ${currentMax} (${delta >= 0 ? `+${delta}` : delta})`);
  }, [selectedTokenIds, tokens, activeMapId]);

  const handleModifyMonsterTempHp = useCallback((delta: number) => {
    const singleToken = selectedTokenIds.length === 1 ? tokens.find(t => t.id === selectedTokenIds[0]) : null;
    if (!singleToken) return;

    const nextTemp = Math.max(0, (singleToken.tempHp || 0) + delta);
    setTokens(prev => {
      const next = prev.map(t => t.id === singleToken.id ? { ...t, tempHp: nextTemp } : t);
      if (mapsDataRef.current[activeMapId]) mapsDataRef.current[activeMapId].tokens = next;
      if (socketRef.current?.connected && (activeMapIdRef.current === liveMapIdRef.current)) socketRef.current.emit('SYNC_TOKENS', next);
      return next;
    });
  }, [selectedTokenIds, tokens, activeMapId]);

  const handleConsumeMonsterSpellSlot = useCallback((level: number) => {
    const singleToken = selectedTokenIds.length === 1 ? tokens.find(t => t.id === selectedTokenIds[0]) : null;
    if (!singleToken) return;

    setTokens(prev => {
      const next = prev.map(t => {
        if (t.id !== singleToken.id) return t;
        const state = t.monsterState || { rechargeAvailable: {}, spellSlotsUsed: {}, legendaryActionsMax: 3, legendaryActionsUsed: 0 };
        return {
          ...t,
          monsterState: {
            ...state,
            spellSlotsUsed: {
              ...state.spellSlotsUsed,
              [level]: (state.spellSlotsUsed[level] || 0) + 1
            }
          }
        };
      });
      if (mapsDataRef.current[activeMapId]) mapsDataRef.current[activeMapId].tokens = next;
      if (socketRef.current?.connected && (activeMapIdRef.current === liveMapIdRef.current)) socketRef.current.emit('SYNC_TOKENS', next);
      return next;
    });
    toast.info(`${singleToken.name}: Used Level ${level} spell slot`);
  }, [selectedTokenIds, tokens, activeMapId]);

  const handleRestoreMonsterSpellSlot = useCallback((level: number) => {
    const singleToken = selectedTokenIds.length === 1 ? tokens.find(t => t.id === selectedTokenIds[0]) : null;
    if (!singleToken) return;

    setTokens(prev => {
      const next = prev.map(t => {
        if (t.id !== singleToken.id) return t;
        const state = t.monsterState || { rechargeAvailable: {}, spellSlotsUsed: {}, legendaryActionsMax: 3, legendaryActionsUsed: 0 };
        return {
          ...t,
          monsterState: {
            ...state,
            spellSlotsUsed: {
              ...state.spellSlotsUsed,
              [level]: Math.max(0, (state.spellSlotsUsed[level] || 0) - 1)
            }
          }
        };
      });
      if (mapsDataRef.current[activeMapId]) mapsDataRef.current[activeMapId].tokens = next;
      if (socketRef.current?.connected && (activeMapIdRef.current === liveMapIdRef.current)) socketRef.current.emit('SYNC_TOKENS', next);
      return next;
    });
    toast.info(`${singleToken.name}: Restored Level ${level} spell slot`);
  }, [selectedTokenIds, tokens, activeMapId]);

  const handleUseMonsterLegendaryAction = useCallback((cost: number = 1) => {
    const singleToken = selectedTokenIds.length === 1 ? tokens.find(t => t.id === selectedTokenIds[0]) : null;
    if (!singleToken) return;

    setTokens(prev => {
      const next = prev.map(t => {
        if (t.id !== singleToken.id) return t;
        const state = t.monsterState || { rechargeAvailable: {}, spellSlotsUsed: {}, legendaryActionsMax: 3, legendaryActionsUsed: 0 };
        const used = Math.min(state.legendaryActionsMax, (state.legendaryActionsUsed || 0) + cost);
        return {
          ...t,
          monsterState: {
            ...state,
            legendaryActionsUsed: used
          }
        };
      });
      if (mapsDataRef.current[activeMapId]) mapsDataRef.current[activeMapId].tokens = next;
      if (socketRef.current?.connected && (activeMapIdRef.current === liveMapIdRef.current)) socketRef.current.emit('SYNC_TOKENS', next);
      return next;
    });
    toast.info(`${singleToken.name}: Spent ${cost} Legendary Action point${cost > 1 ? 's' : ''}`);
  }, [selectedTokenIds, tokens, activeMapId]);

  const handleResetMonsterLegendaryActions = useCallback(() => {
    const singleToken = selectedTokenIds.length === 1 ? tokens.find(t => t.id === selectedTokenIds[0]) : null;
    if (!singleToken) return;

    setTokens(prev => {
      const next = prev.map(t => {
        if (t.id !== singleToken.id) return t;
        const state = t.monsterState || { rechargeAvailable: {}, spellSlotsUsed: {}, legendaryActionsMax: 3, legendaryActionsUsed: 0 };
        return {
          ...t,
          monsterState: {
            ...state,
            legendaryActionsUsed: 0
          }
        };
      });
      if (mapsDataRef.current[activeMapId]) mapsDataRef.current[activeMapId].tokens = next;
      if (socketRef.current?.connected && (activeMapIdRef.current === liveMapIdRef.current)) socketRef.current.emit('SYNC_TOKENS', next);
      return next;
    });
    toast.success(`${singleToken.name}: Reset all Legendary Action points!`);
  }, [selectedTokenIds, tokens, activeMapId]);

  const handleQuickPlaceAsset = useCallback((asset: Jb2aAssetDefinition) => {
    const dims = getMapDimensions();
    let centerX = dims.width / 2;
    let centerY = dims.height / 2;

    const isAuraOrBuff = Boolean(
      asset.paradigm === 'aura' ||
      asset.shape === 'aura' ||
      asset.targetType === 'aura' ||
      asset.targetType === 'self'
    );
    const anchorToken = (selectedTokenIds.length > 0 ? tokens.find(t => t.id === selectedTokenIds[0]) : null) ||
      (isAuraOrBuff && tokens.length > 0 ? tokens[0] : null);

    if (anchorToken) {
      const tokenRadius = ((anchorToken.size || 1) * gridSize) / 2;
      centerX = anchorToken.x + tokenRadius;
      centerY = anchorToken.y + tokenRadius;
    }

    if (isSpiritualWeaponAsset(asset)) {
      const offsetX = anchorToken ? centerX + ((anchorToken.size || 1) * gridSize) / 2 + gridSize / 2 : centerX;
      spawnDmSpiritualWeapon(asset, { x: offsetX, y: centerY }, anchorToken);
      return;
    }

    if (isPolymorphAsset(asset) && anchorToken) {
      setPolymorphPending({
        targetToken: anchorToken,
        casterToken: anchorToken,
        asset
      });
      return;
    }

    const newEffect: VttEffectInstance = {
      id: `eff_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      name: asset.name,
      label: asset.label,
      assetKey: asset.id,
      videoUrl: asset.webm,
      loopVideoUrl: asset.loopWebm,
      thumbUrl: asset.thumb,
      paradigm: asset.paradigm,
      x: centerX,
      y: centerY,
      sizeFt: asset.defaultSizeFt,
      rotation: 0,
      opacity: 1.0,
      blendMode: asset.blendMode,
      isPersistent: asset.isPersistent,
      loop: asset.isPersistent,
      attachedTokenId: (isAuraOrBuff && anchorToken) ? anchorToken.id : undefined,
      ownerId: anchorToken?.id,
      casterName: anchorToken?.name,
      castTime: Date.now(),
      durationMs: 5000,
      soundKey: asset.soundKey,
      color: asset.color
    };

    setEffects(prev => [...prev, newEffect]);
    if (asset.soundKey) soundCatalog.play(asset.soundKey);
    if (socketRef.current?.connected) {
      socketRef.current.emit('EFFECT_SPAWN', newEffect);
    }
    toast.success(`Cast ${asset.name}!`, {
      description: anchorToken
        ? `${asset.defaultSizeFt}ft ${asset.shape} locked onto ${anchorToken.name}.`
        : `${asset.defaultSizeFt}ft ${asset.shape} placed at map center.`
    });
  }, [getMapDimensions, selectedTokenIds, tokens, gridSize, isSpiritualWeaponAsset, spawnDmSpiritualWeapon]);

  const handleClearEffects = useCallback(() => {
    setEffects([]);
    if (socketRef.current?.connected) {
      socketRef.current.emit('EFFECT_CLEAR_ALL');
    }
    toast.info('Cleared all visual effects from battlemap.');
  }, []);

  const handleDispelEffect = useCallback((effectId: string) => {
    const target = effects.find(e => e.id === effectId);
    setEffects(prev => prev.filter(e => e.id !== effectId));
    if (socketRef.current?.connected) {
      socketRef.current.emit('EFFECT_REMOVE', { id: effectId });
    }
    soundCatalog.play('magic_shatter');
    if (target?.assetKey === 'polymorph' && target.attachedTokenId) {
      revertDmPolymorphById(target.attachedTokenId);
    }
    if (target?.assetKey === 'spiritual_weapon' && target.attachedTokenId) {
      setTokens(prev => {
        const next = prev.filter(t => t.id !== target.attachedTokenId);
        tokensRef.current = next;
        const curSlot = activeMapIdRef.current;
        if (mapsDataRef.current[curSlot]) {
          mapsDataRef.current[curSlot].tokens = next;
        }
        if (socketRef.current?.connected && (curSlot === liveMapIdRef.current)) {
          socketRef.current.emit('SYNC_TOKENS', next);
        }
        return next;
      });
    }
    toast.success(`Dispelled ${target?.name || 'spell animation'}!`, {
      description: 'The visual effect has been removed without clearing other spells.'
    });
  }, [effects]);

  const handleClearTokenAura = useCallback((tokenId: string, auraName?: string) => {
    const targetTok = tokensRef.current.find(t => t.id === tokenId);
    handleUpdateToken(tokenId, {
      auraRadius: undefined,
      auraColor: undefined,
      auraName: undefined,
      auraOpacity: undefined,
      auras: []
    });
    toast.info(`Removed ${auraName || 'aura'} from ${targetTok?.name || 'token'}`);
  }, [handleUpdateToken]);

  const handleRemoveTokenBubble = useCallback((tokenId: string, bubbleId: string) => {
    setTokens(prev => {
      const next = prev.map(t => t.id === tokenId ? { ...t, bubbles: (t.bubbles || []).filter(b => b.id !== bubbleId) } : t);
      tokensRef.current = next;
      const curSlot = activeMapIdRef.current;
      if (mapsDataRef.current[curSlot]) {
        mapsDataRef.current[curSlot].tokens = next;
      }
      if (socketRef.current?.connected && (curSlot === liveMapIdRef.current)) {
        socketRef.current.emit('SYNC_TOKENS', next);
      }
      return next;
    });
  }, []);

  const handleInspectEffect = useCallback((effect: VttEffectInstance) => {
    const lookedUp = lookupDndRuleDetails(effect.name, 'aura', effect.radiusFeet, effect.castAtLevel);
    setInspectedRuleEntry({
      ...lookedUp,
      castAtLevel: effect.castAtLevel ?? lookedUp.castAtLevel,
      baseLevel: effect.baseLevel ?? lookedUp.baseLevel,
      damageFormula: effect.damageFormula ?? lookedUp.damageFormula,
      damageType: effect.damageType ?? lookedUp.damageType,
      saveDc: effect.saveDc ?? lookedUp.saveDc,
      saveAbility: effect.saveAbility ?? lookedUp.saveAbility,
      description: effect.description || lookedUp.description,
      atHigherLevels: effect.atHigherLevels ?? lookedUp.atHigherLevels,
      radiusFeet: effect.radiusFeet ?? lookedUp.radiusFeet
    });
  }, []);

  const handleEffectComplete = useCallback((effectId: string) => {
    setEffects(prev => prev.filter(e => e.id !== effectId));
    if (socketRef.current?.connected) {
      socketRef.current.emit('EFFECT_REMOVE', { id: effectId });
    }
  }, []);

  const handleRestoreUnsavedScene = useCallback(() => {
    if (!unsavedSceneBackup) return;
    const backup = unsavedSceneBackup;

    if (backup.activeMapId) {
      setActiveMapId(backup.activeMapId);
      activeMapIdRef.current = backup.activeMapId;
    }
    if (backup.liveMapId) {
      setLiveMapId(backup.liveMapId);
      liveMapIdRef.current = backup.liveMapId;
    }
    if (backup.mapsData) {
      mapsDataRef.current = backup.mapsData;
    }

    if (backup.mapType) setMapType(backup.mapType);
    if (backup.videoSize) setVideoSize(backup.videoSize);
    if (backup.mapRotation !== undefined) setMapRotation(backup.mapRotation);
    if (backup.stageScale !== undefined) setStageScale(backup.stageScale);
    if (backup.stagePos) setStagePos(backup.stagePos);

    if (Array.isArray(backup.tokens)) setTokens(backup.tokens);
    if (Array.isArray(backup.walls)) setWalls(backup.walls);
    if (Array.isArray(backup.reveals)) setReveals(backup.reveals);
    if (Array.isArray(backup.polygonReveals)) setPolygonReveals(backup.polygonReveals);
    if (backup.isFogVisible !== undefined) setIsFogVisible(backup.isFogVisible);
    if (backup.fogResetKey !== undefined) setFogResetKey(backup.fogResetKey);
    if (backup.visionConfig) setVisionConfig(backup.visionConfig);

    if (backup.gridVisible !== undefined) setGridVisible(backup.gridVisible);
    if (backup.gridOpacity !== undefined) setGridOpacity(backup.gridOpacity);
    if (backup.gridSize !== undefined) setGridSize(backup.gridSize);
    if (backup.gridOffsetX !== undefined) setGridOffsetX(backup.gridOffsetX);
    if (backup.gridOffsetY !== undefined) setGridOffsetY(backup.gridOffsetY);

    if (Array.isArray(backup.roomAnnotations)) setRoomAnnotations(normalizeRoomAnnotations(backup.roomAnnotations));
    if (backup.activeSceneInfo) setActiveSceneInfo(backup.activeSceneInfo);
    if (backup.activeDmNotes !== undefined) setActiveDmNotes(backup.activeDmNotes);


    if (Array.isArray(backup.boardAnimatedFeatures)) setBoardAnimatedFeatures(backup.boardAnimatedFeatures);
    if (backup.boardAnimatedEnabled !== undefined) setBoardAnimatedEnabled(backup.boardAnimatedEnabled);
    if (backup.boardWeatherEffect) setBoardWeatherEffect(backup.boardWeatherEffect);

    if (Array.isArray(backup.combatTrackerCombatants)) setCombatTrackerCombatants(backup.combatTrackerCombatants);
    if (backup.combatTrackerRound !== undefined) setCombatTrackerRound(backup.combatTrackerRound);
    if (backup.combatTrackerTurnIndex !== undefined) setCombatTrackerTurnIndex(backup.combatTrackerTurnIndex);
    if (backup.showCombatTracker !== undefined) setShowCombatTracker(backup.showCombatTracker);

    let targetUrl = backup.imageFile || backup.activeSceneInfo?.mapUrl;

    // Prevent dead/revoked blob URLs from crashing the stage or bouncing to hub
    const isDeadBlob = Boolean(targetUrl && targetUrl.startsWith('blob:'));
    const fallbackGridSvg = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
      '<svg width="1920" height="1080" xmlns="http://www.w3.org/2000/svg"><rect width="100%" height="100%" fill="#12151e"/><defs><pattern id="grid" width="50" height="50" patternUnits="userSpaceOnUse"><path d="M 50 0 L 0 0 0 50" fill="none" stroke="#262b3d" stroke-width="1"/></pattern></defs><rect width="100%" height="100%" fill="url(#grid)"/><text x="50%" y="50%" font-family="monospace" font-size="24" fill="#64748b" text-anchor="middle">' + ((backup.activeSceneInfo?.sceneTitle || 'Restored Tactical Scene') + ' (Click Re-link Map to upload image)') + '</text></svg>'
    );

    if (isDeadBlob) {
      // Immediately set the SVG canvas so the DM transitions to the canvas and never bounces to hub
      setImageFile(fallbackGridSvg);
      // Attempt background IndexedDB recovery for the original high-resolution image
      (async () => {
        try {
          const sceneId = backup.activeSceneInfo?.sceneId;
          if (sceneId) {
            const cachedScene = await getLocalAsset(`scene_${sceneId}`);
            if (cachedScene) {
              console.log('[App] Recovered high-res map from IndexedDB for restored scene:', sceneId);
              setImageFile(cachedScene);
              return;
            }
          }
          if (backup.activeMapId) {
            const cachedSlot = await getLocalAsset(`map_${backup.activeMapId}`);
            if (cachedSlot) {
              console.log('[App] Recovered high-res map from slot in IndexedDB:', backup.activeMapId);
              setImageFile(cachedSlot);
              return;
            }
          }
        } catch (err) {
          console.warn('[App] Error resolving asset for restored backup:', err);
        }
      })();
    } else if (targetUrl && !targetUrl.startsWith('local:')) {
      setImageFile(targetUrl);
    } else {
      // If no valid URL or it's a local: token, set fallback SVG grid immediately
      setImageFile(fallbackGridSvg);
      if (targetUrl?.startsWith('local:')) {
        const assetKey = targetUrl.replace('local:', '');
        getLocalAsset(assetKey).then(cached => {
          if (cached) setImageFile(cached);
        }).catch(() => {});
      }
    }

    try {
      localStorage.removeItem('mistwalker_crash_detected');
    } catch {}

    setUnsavedSceneBackup(null);
    setUnsavedSceneBackupWasCrash(false);
    isSceneSavedRef.current = false;
    toast.success('Successfully restored previous unsaved scene!');
  }, [unsavedSceneBackup]);

  const handleDiscardUnsavedScene = useCallback(() => {
    try {
      localStorage.removeItem('mistwalker_dm_state_backup_v1');
      localStorage.removeItem('mistwalker_crash_detected');
    } catch {}
    setUnsavedSceneBackup(null);
    setUnsavedSceneBackupWasCrash(false);
    toast.info('Discarded previous unsaved scene.');
  }, []);

  useEffect(() => {
    const updateDimensions = () => {
      if (containerRef.current) {
        setDimensions({
          width: containerRef.current.offsetWidth,
          height: containerRef.current.offsetHeight,
        });
      }
    };

    updateDimensions();
    window.addEventListener('resize', updateDimensions);
    return () => window.removeEventListener('resize', updateDimensions);
  }, []);

  // Universal VTT (.dd2vtt) Exporter: exports current map image, grid, walls, doors & lights
  const handleExportUniversalVtt = useCallback(async () => {
    if (!imageFile) {
      toast.error('No map loaded to export');
      return;
    }
    const dims = getMapDimensions();
    if (dims.width <= 0 || dims.height <= 0) {
      toast.error('Map dimensions not ready for export');
      return;
    }

    const toastId = toast.loading('Generating Universal VTT (.dd2vtt) package...');
    try {
      const mapName = activeSceneInfo?.sceneTitle || 'mistwalker_map';
      const blob = await exportUniversalVtt({
        imageSrc: imageFile,
        mapWidth: dims.width,
        mapHeight: dims.height,
        gridSize: gridSize || 50,
        walls: walls,
        animatedFeatures: boardAnimatedFeatures,
        mapName: mapName
      });
      downloadUniversalVttFile(blob, `${mapName.toLowerCase().replace(/[^a-z0-9_-]/g, '_')}.dd2vtt`);
      toast.success('Universal VTT file exported successfully!', { id: toastId });
    } catch (err: any) {
      console.error('[UVTT Export Error]:', err);
      toast.error(`Export failed: ${err.message || 'Unknown error'}`, { id: toastId });
    }
  }, [imageFile, getMapDimensions, gridSize, walls, boardAnimatedFeatures, activeSceneInfo]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Automatic detection and handling of Universal VTT maps (.dd2vtt / .uvtt)
      if (isUniversalVttFile(file)) {
        await handleUniversalVttImport(file);
        return;
      }

      setIsReadingFile(true);
      console.log(`[Upload] Starting persistent upload for: ${file.name} (${(file.size / 1024 / 1024).toFixed(2)} MB)`);
      
      const isVideo = isVideoAsset(file);
      
      // Instant local preview so map displays immediately on canvas
      const localPreviewUrl = URL.createObjectURL(file);
      setUnsavedSceneBackup(null);
      setUnsavedSceneBackupWasCrash(false);
      isSceneSavedRef.current = false;
      setMapType(isVideo ? 'video' : 'image');
      setImageFile(localPreviewUrl);
      setReveals([]); 
      setStageScale(1);
      setStagePos({ x: 0, y: 0 });
      setActiveSceneInfo(null);

      if (isVideo) {
        getVideoNaturalDimensions(file).then(vDims => {
          if (vDims.width > 0 && vDims.height > 0) {
            setVideoSize({ width: vDims.width, height: vDims.height });
          }
        });
      }

      try {
        setUploadError(null);
        // Upload file and persist its metadata to Firebase Firestore
        const asset = await uploadAndRegisterAsset(file, 'map');
        
        if (asset.url && !asset.url.startsWith('local:')) {
          setImageFile(asset.url);
        }
        lastSlotSwitchTimeRef.current = Date.now();
        if (mapsDataRef.current[activeMapId]) {
          mapsDataRef.current[activeMapId].imageFile = asset.url || localPreviewUrl;
        }
        toast.success(`Map "${asset.name}" saved to Firebase (Press "Force Sync" to broadcast to players)`);
      } catch (err: any) {
        console.error("[Upload] Error uploading map to Firebase:", err);
        setUploadError(err.message || 'Failed to upload map.');
        toast.error('Failed to upload map to Firebase');
      } finally {
        setIsReadingFile(false);
        if (mapFileInputRef.current) mapFileInputRef.current.value = '';
      }
    }
  };

  // Re-link or replace battlemap image while strictly preserving all walls, doors, tokens, vision, and fog
  const handleRelinkMapImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsReadingFile(true);
    console.log(`[RelinkMap] Replacing battlemap with: ${file.name}`);
    try {
      const isVideo = isVideoAsset(file);

      const localPreviewUrl = URL.createObjectURL(file);
      setMapType(isVideo ? 'video' : 'image');
      setImageFile(localPreviewUrl);

      // Measure natural dimensions
      const dims = isVideo ? await getVideoNaturalDimensions(file) : await getImageNaturalDimensions(file);
      if (isVideo && dims.width > 0 && dims.height > 0) {
        setVideoSize({ width: dims.width, height: dims.height });
      }

      // Upload file to server/cloud storage
      const asset = await uploadAndRegisterAsset(file, 'map');
      const targetMapUrl = (asset.url && !asset.url.startsWith('blob:') && !asset.url.startsWith('local:'))
        ? asset.url
        : (asset.url || localPreviewUrl);

      setImageFile(targetMapUrl);

      // If in an active scene, automatically update scene's mapUrl and dimensions
      if (activeSceneInfo) {
        setActiveSceneInfo(prev => prev ? ({
          ...prev,
          mapUrl: targetMapUrl,
          mapThumbnailUrl: asset.thumbnailUrl || prev.mapThumbnailUrl,
          mapWidth: dims.width > 0 ? dims.width : prev.mapWidth,
          mapHeight: dims.height > 0 ? dims.height : prev.mapHeight
        }) : null);

        const camp = campaignsList.find(c => c.campaignId === activeSceneInfo.campaignId);
        const chap = camp?.chapters?.find(ch => ch.chapterId === activeSceneInfo.chapterId);
        const existingScene = chap?.scenes?.find(s => s.sceneId === activeSceneInfo.sceneId);

        const updatedScene: Scene = {
          ...(existingScene || {}),
          sceneId: activeSceneInfo.sceneId,
          sceneTitle: activeSceneInfo.sceneTitle,
          mapUrl: targetMapUrl,
          mapThumbnailUrl: asset.thumbnailUrl || existingScene?.mapThumbnailUrl || activeSceneInfo.mapThumbnailUrl,
          mapWidth: dims.width > 0 ? dims.width : (existingScene?.mapWidth || activeSceneInfo.mapWidth || dims.width),
          mapHeight: dims.height > 0 ? dims.height : (existingScene?.mapHeight || activeSceneInfo.mapHeight || dims.height),
          dmNotes: existingScene?.dmNotes || activeDmNotes,
          walls: walls,
          visionConfig: visionConfig,
          roomAnnotations: roomAnnotations,
          tokens: tokens.map((t: any) => ({
            id: t.id,
            name: t.name || 'Token',
            avatarUrl: t.url || t.avatarUrl || '',
            x: Math.round(t.x || 0),
            y: Math.round(t.y || 0),
            size: typeof t.size === 'number' ? t.size : 1,
            hp: t.hp,
            ac: t.ac,
            isCondition: t.isCondition,
            visionRadius: t.visionRadius,
            visionAngle: t.visionAngle,
            visionEnabled: t.visionEnabled,
            isPlayer: t.isPlayer,
            isMonster: t.isMonster,
            category: t.category,
            elevation: t.elevation,
            isFlying: t.isFlying,
            haloActive: (t as any).haloActive,
            torchLit: (t as any).torchLit,
            carriedLight: (t as any).carriedLight,
            lightLevelOverride: (t as any).lightLevelOverride,
            visionRadiusOverride: (t as any).visionRadiusOverride,
            visionCondition: (t as any).visionCondition,
            visionScopeOverride: (t as any).visionScopeOverride
          }))
        };

        await saveSceneToCampaign(activeSceneInfo.campaignId, activeSceneInfo.chapterId, updatedScene);
        if (activeMapIdRef.current === liveMapIdRef.current) {
          await publishActiveSession({
            sessionId: 'current',
            campaignId: activeSceneInfo.campaignId,
            chapterId: activeSceneInfo.chapterId,
            sceneId: updatedScene.sceneId,
            sceneTitle: updatedScene.sceneTitle,
            mapUrl: updatedScene.mapUrl,
            mapThumbnailUrl: updatedScene.mapThumbnailUrl,
            mapWidth: updatedScene.mapWidth,
            mapHeight: updatedScene.mapHeight,
            dmNotes: updatedScene.dmNotes,
            tokens: updatedScene.tokens,
            gridSize: updatedScene.gridSize || gridSize,
            gridOpacity: updatedScene.gridOpacity ?? gridOpacity,
            isFogVisible: updatedScene.isFogVisible ?? isFogVisible,
            walls: updatedScene.walls,
            visionConfig: updatedScene.visionConfig,
            roomAnnotations: updatedScene.roomAnnotations,
            updatedAt: Date.now()
          });
        }
      }

      if (mapsDataRef.current[activeMapId]) {
        mapsDataRef.current[activeMapId].imageFile = targetMapUrl;
      }
      if (socketRef.current?.connected && (activeMapIdRef.current === liveMapIdRef.current)) {
        socketRef.current.emit('SYNC_IMAGE', targetMapUrl);
        socketRef.current.emit('SYNC_STATE', {
          imageFile: targetMapUrl,
          tokens: tokens,
          walls: walls,
          gridSize: gridSize,
          gridOpacity: gridOpacity,
          isFogVisible: isFogVisible,
          visionConfig: visionConfig,
          roomAnnotations: roomAnnotations,
          activeSceneInfo: activeSceneInfo ? {
            ...activeSceneInfo,
            mapUrl: targetMapUrl,
            mapWidth: dims.width > 0 ? dims.width : activeSceneInfo.mapWidth,
            mapHeight: dims.height > 0 ? dims.height : activeSceneInfo.mapHeight,
          } : null
        });
      }

      toast.success(`Map replaced with "${asset.name}"! All walls, tokens, and fog preserved.`);
    } catch (err: any) {
      console.error('[RelinkMap] Error replacing battlemap:', err);
      toast.error('Failed to replace battlemap file');
    } finally {
      setIsReadingFile(false);
      if (relinkMapFileInputRef.current) relinkMapFileInputRef.current.value = '';
    }
  };

  const handleTokenUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setIsUploadingToken(true);
      try {
        // Upload token and persist its metadata to Firebase Firestore
        const asset = await uploadAndRegisterAsset(file, 'token', { tokenSize: selectedUploadSize });
        const newToken = {
          id: asset.assetId,
          name: asset.name,
          url: asset.url,
          size: asset.size || selectedUploadSize
        };
        setCustomTokens(prev => {
          if (prev.some(t => t.id === asset.assetId)) return prev;
          return [...prev, newToken];
        });
        toast.success(`Token "${asset.name}" saved to Firebase`);
      } catch (err: any) {
        console.error("[Token Upload] Error uploading token to Firebase:", err);
        toast.error('Failed to upload token to Firebase');
      } finally {
        setIsUploadingToken(false);
        if (tokenFileInputRef.current) tokenFileInputRef.current.value = '';
      }
    }
  };

  const handleSelectUploadedMap = async (mapAsset: UploadedAsset) => {
    setUnsavedSceneBackup(null);
    setUnsavedSceneBackupWasCrash(false);
    isSceneSavedRef.current = false;
    const isVideo = mapAsset.fileType === 'video' || isVideoAsset(mapAsset.url);
    setMapType(isVideo ? 'video' : 'image');
    let targetUrl = mapAsset.url;

    // 1. Prioritize client IndexedDB for full-resolution original file
    try {
      const filename = mapAsset.url?.split('/').pop()?.split('?')[0];
      const cached = (mapAsset.assetId ? await getLocalAsset(mapAsset.assetId) : null) ||
                     (mapAsset.url ? await getLocalAsset(mapAsset.url) : null) ||
                     (filename ? await getLocalAsset(filename) : null) ||
                     (mapAsset.name ? await getLocalAsset(mapAsset.name) : null);
      if (cached) {
        console.log(`[handleSelectUploadedMap] Restored full-resolution original from IndexedDB for "${mapAsset.name}"`);
        targetUrl = cached;
      } else if (!isVideo) {
        const isAccessible = await testImageAccessible(mapAsset.url);
        if (!isAccessible && mapAsset.thumbnailUrl) {
          targetUrl = mapAsset.thumbnailUrl;
        }
      } else {
        const isAccessible = await testMediaAccessible(mapAsset.url);
        if (!isAccessible && mapAsset.thumbnailUrl) {
          targetUrl = mapAsset.thumbnailUrl;
          setMapType('image');
        }
      }
    } catch (e) {
      console.warn('[handleSelectUploadedMap] IndexedDB check notice:', e);
    }

    setImageFile(targetUrl);
    if (mapAsset.width && mapAsset.height) {
      setActiveSceneInfo(prev => prev ? ({
        ...prev,
        mapWidth: mapAsset.width,
        mapHeight: mapAsset.height
      }) : null);
      if (isVideo) {
        setVideoSize({ width: mapAsset.width, height: mapAsset.height });
      }
    } else if (isVideo) {
      getVideoNaturalDimensions(targetUrl).then(vDims => {
        if (vDims.width > 0 && vDims.height > 0) {
          setVideoSize({ width: vDims.width, height: vDims.height });
        }
      });
    }
    setReveals([]);
    setStageScale(1);
    setStagePos({ x: 0, y: 0 });
    lastSlotSwitchTimeRef.current = Date.now();
    if (mapsDataRef.current[activeMapId]) {
      mapsDataRef.current[activeMapId].imageFile = targetUrl;
    }
    toast.success(`Loaded "${mapAsset.name}" (Press "Force Sync" to broadcast to players)`);
  };

  const handleSelectPresetMap = (preset: PresetBattlemap) => {
    setUnsavedSceneBackup(null);
    setUnsavedSceneBackupWasCrash(false);
    isSceneSavedRef.current = false;
    setMapType('image');
    setImageFile(preset.url);
    setActiveSceneInfo(null);
    setWalls([]);
    setRoomAnnotations([]);
    setCurrentZonePolygonPoints([]);
    setSelectedRoomAnnotation(null);
    setSelectedZoneForSidePanel(null);
    setReveals([]);
    setStageScale(1);
    setStagePos({ x: 0, y: 0 });
    lastSlotSwitchTimeRef.current = Date.now();
    if (mapsDataRef.current[activeMapId]) {
      mapsDataRef.current[activeMapId].imageFile = preset.url;
      mapsDataRef.current[activeMapId].walls = [];
      mapsDataRef.current[activeMapId].roomAnnotations = [];
    }
    toast.success(`Loaded "${preset.name}" battle map (Press "Force Sync" to broadcast to players)`);
  };

  const handleDeleteUploadedAsset = async (assetId: string) => {
    const mapToDelete = uploadedMaps.find(m => m.assetId === assetId);
    // Optimistic removal so UI updates immediately
    setUploadedMaps(prev => prev.filter(m => m.assetId !== assetId));
    try {
      await deleteUploadedAsset(assetId, mapToDelete?.url);
      toast.success(`Deleted "${mapToDelete?.name || 'Map'}" from Firebase`);
    } catch (err) {
      console.error('Failed to delete asset from Firebase:', err);
      // Revert optimistic update
      if (mapToDelete) {
        setUploadedMaps(prev => [mapToDelete, ...prev.filter(m => m.assetId !== assetId)]);
      }
      toast.error('Failed to delete asset from Firebase');
    }
  };

  const handleDeleteCustomToken = async (assetId: string) => {
    const tokenToDelete = customTokens.find(t => t.id === assetId);
    setCustomTokens(prev => prev.filter(t => t.id !== assetId));
    try {
      await deleteUploadedAsset(assetId, tokenToDelete?.url);
      toast.success(`Deleted token "${tokenToDelete?.name || 'Token'}" from Firebase`);
    } catch (err) {
      console.error('Failed to delete token from Firebase:', err);
      if (tokenToDelete) {
        setCustomTokens(prev => [tokenToDelete, ...prev.filter(t => t.id !== assetId)]);
      }
      toast.error('Failed to delete token from Firebase');
    }
  };

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (activeMenu && typeof (e.target as HTMLElement)?.closest === 'function' && !(e.target as HTMLElement).closest('.relative.group')) {
        setActiveMenu(null);
      }
    };
    window.addEventListener('mousedown', handleClickOutside);
    return () => window.removeEventListener('mousedown', handleClickOutside);
  }, [activeMenu]);

  // Map Zone & Interactive Hotspot Handlers
  const handleStartRedrawRoomPolygon = (zoneToRedraw: RoomAnnotation) => {
    setRedrawingRoomZone(zoneToRedraw);
    setCurrentZonePolygonPoints([]);
    setIsZoneEditorOpen(false);
    setEditingZone(null);
    setIsRoomDrawerOpen(false);
    setIsZoneSidePanelOpen(false);
    setTool('polygon_zone');
    toast.info(
      `Redrawing polygon for "${zoneToRedraw.label || zoneToRedraw.roomNumber || 'Room'}": Click on the map to place points, then double-click or click the start point to finish.`,
      { duration: 5000 }
    );
  };

  const handleCompleteZonePolygon = (rawPixelPoints: number[]) => {
    if (rawPixelPoints.length < 6) {
      toast.warning('A zone polygon requires at least 3 points.');
      return;
    }

    const { width: mapW, height: mapH } = getMapDimensions();
    if (mapW <= 0 || mapH <= 0) {
      toast.error('Battlemap dimensions not yet available.');
      return;
    }

    // Convert pixel coordinates to percentage coordinates (0 to 100)
    const pctPolyPoints: number[] = [];
    let minX = 100, maxX = 0, minY = 100, maxY = 0;

    for (let i = 0; i < rawPixelPoints.length; i += 2) {
      const px = rawPixelPoints[i];
      const py = rawPixelPoints[i + 1];
      const pctX = Math.max(0, Math.min(100, (px / mapW) * 100));
      const pctY = Math.max(0, Math.min(100, (py / mapH) * 100));
      pctPolyPoints.push(pctX, pctY);

      if (pctX < minX) minX = pctX;
      if (pctX > maxX) maxX = pctX;
      if (pctY < minY) minY = pctY;
      if (pctY > maxY) maxY = pctY;
    }

    const bounds = {
      x: minX,
      y: minY,
      width: Math.max(2, maxX - minX),
      height: Math.max(2, maxY - minY)
    };

    // If redrawing an existing room zone's polygon, update it directly and reopen the room briefing drawer!
    if (redrawingRoomZone) {
      let sumX = 0;
      let sumY = 0;
      const vCount = pctPolyPoints.length / 2;
      for (let i = 0; i < pctPolyPoints.length; i += 2) {
        sumX += pctPolyPoints[i];
        sumY += pctPolyPoints[i + 1];
      }
      const updatedRoom: RoomAnnotation = {
        ...redrawingRoomZone,
        x: vCount > 0 ? sumX / vCount : bounds.x + bounds.width / 2,
        y: vCount > 0 ? sumY / vCount : bounds.y + bounds.height / 2,
        bounds,
        polygonPoints: pctPolyPoints
      };

      setCurrentZonePolygonPoints([]);
      setRedrawingRoomZone(null);
      setTool('select');
      handleSaveZone(updatedRoom);
      setSelectedRoomAnnotation(updatedRoom);
      setSelectedZoneForSidePanel(updatedRoom);
      setDrawerInitialTab('room');
      setIsRoomDrawerOpen(true);
      toast.success(`Updated polygon boundary for "${updatedRoom.label || updatedRoom.roomNumber || 'Room'}"!`);
      return;
    }

    // Stage pending polygon and open the room number assignment modal immediately
    setPendingZonePolygonData({ pctPolyPoints, bounds });
    setCurrentZonePolygonPoints([]);
    setIsAssignRoomModalOpen(true);
  };

  const handleConfirmAssignPolygonRoom = (roomData: {
    roomNumber: string;
    roomName: string;
    boxedText: string;
    dmNotes: string;
    monsters: string[];
    pdfSection?: string;
    isHazard?: boolean;
    hazardType?: any;
    hazardSeverity?: any;
    damageFormula?: string;
    fallDepthFt?: number;
    saveDc?: number;
    saveAbility?: any;
    hazardCondition?: string;
    color?: string;
  }) => {
    if (!pendingZonePolygonData) {
      setIsAssignRoomModalOpen(false);
      return;
    }

    const newZone: RoomAnnotation = {
      id: `zone_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      label: roomData.roomNumber ? `${roomData.roomNumber}: ${roomData.roomName}` : roomData.roomName,
      roomNumber: roomData.roomNumber,
      roomName: roomData.roomName,
      bounds: pendingZonePolygonData.bounds,
      polygonPoints: pendingZonePolygonData.pctPolyPoints,
      boxedText: roomData.boxedText,
      dmNotes: roomData.dmNotes,
      color: roomData.color || (roomData.isHazard ? '#ef4444' : '#f59e0b'),
      pdfSection: roomData.pdfSection || (activeSceneInfo?.sceneTitle ? `${activeSceneInfo.sceneTitle} - Room ${roomData.roomNumber}` : ''),
      pdfPage: undefined,
      monsters: roomData.monsters,
      campaignId: activeSceneInfo?.campaignId,
      sceneId: activeSceneInfo?.sceneId,
      isHazard: roomData.isHazard,
      type: roomData.isHazard ? 'hazard' : 'room',
      hazardType: roomData.hazardType,
      hazardSeverity: roomData.hazardSeverity,
      damageFormula: roomData.damageFormula,
      fallDepthFt: roomData.fallDepthFt,
      saveDc: roomData.saveDc,
      saveAbility: roomData.saveAbility,
      hazardCondition: roomData.hazardCondition,
      visibleToPlayers: roomData.isHazard ? true : false
    };

    setIsAssignRoomModalOpen(false);
    setPendingZonePolygonData(null);

    // Save zone to scene
    handleSaveZone(newZone);
    setSelectedZoneForSidePanel(newZone);
    setSelectedRoomAnnotation(newZone);
    setIsZoneSidePanelOpen(true);

    toast.success(`Room ${roomData.roomNumber} (${roomData.roomName}) saved! Tool is ready for next room.`);
  };

  const handleCancelAssignPolygonRoom = useCallback(() => {
    setIsAssignRoomModalOpen(false);
    setPendingZonePolygonData(null);
    setCurrentZonePolygonPoints([]);
    toast.info('Room polygon assignment cancelled.');
  }, []);

  const handleSaveZone = async (updatedZone: RoomAnnotation) => {
    // Resolve target scene (activeSceneInfo or match from campaignsList)
    let currentActiveScene = activeSceneInfo;
    if (!currentActiveScene && campaignsList.length > 0) {
      if (imageFile) {
        for (const camp of campaignsList) {
          for (const chap of camp.chapters) {
            const sc = chap.scenes.find(s => s.mapUrl === imageFile || s.mapThumbnailUrl === imageFile);
            if (sc) {
              currentActiveScene = {
                campaignId: camp.campaignId,
                chapterId: chap.chapterId,
                sceneId: sc.sceneId,
                sceneTitle: sc.sceneTitle,
                mapUrl: sc.mapUrl,
                mapThumbnailUrl: sc.mapThumbnailUrl,
                mapWidth: sc.mapWidth,
                mapHeight: sc.mapHeight
              };
              setActiveSceneInfo(currentActiveScene);
              break;
            }
          }
          if (currentActiveScene) break;
        }
      }
      if (!currentActiveScene && campaignsList[0]?.chapters[0]?.scenes[0]) {
        const firstCamp = campaignsList[0];
        const firstChap = firstCamp.chapters[0];
        const firstScn = firstChap.scenes[0];
        currentActiveScene = {
          campaignId: firstCamp.campaignId,
          chapterId: firstChap.chapterId,
          sceneId: firstScn.sceneId,
          sceneTitle: firstScn.sceneTitle,
          mapUrl: firstScn.mapUrl,
          mapThumbnailUrl: firstScn.mapThumbnailUrl,
          mapWidth: firstScn.mapWidth,
          mapHeight: firstScn.mapHeight
        };
        setActiveSceneInfo(currentActiveScene);
      }
    }

    const campId = currentActiveScene?.campaignId || 'default';
    const scnId = currentActiveScene?.sceneId || 'default';

    const zoneWithScene: RoomAnnotation = normalizeRoomAnnotation(
      {
        ...updatedZone,
        campaignId: campId,
        sceneId: scnId
      },
      roomAnnotations.length,
      scnId,
      campId
    );

    try {
      // 1. Update local state immediately
      const currentAnnos = roomAnnotationsRef.current || roomAnnotations;
      const nextAnnotations = normalizeRoomAnnotations(
        currentAnnos.some(z => z.id === zoneWithScene.id)
          ? currentAnnos.map(z => z.id === zoneWithScene.id ? zoneWithScene : z)
          : [...currentAnnos, zoneWithScene],
        scnId,
        campId
      );
      roomAnnotationsRef.current = nextAnnotations;
      setRoomAnnotations(nextAnnotations);

      if (mapsDataRef.current[activeMapId]) {
        mapsDataRef.current[activeMapId].roomAnnotations = nextAnnotations;
      }

      if (selectedZoneForSidePanel?.id === zoneWithScene.id) {
        setSelectedZoneForSidePanel(zoneWithScene);
      }
      if (selectedRoomAnnotation?.id === zoneWithScene.id) {
        setSelectedRoomAnnotation(zoneWithScene);
      }

      // 2. Directly tie to active scene in Firestore (just like walls and doors)
      if (currentActiveScene) {
        try {
          const currentDims = getMapDimensions();
          const targetMapUrl = (imageFile && !imageFile.startsWith('blob:'))
            ? imageFile
            : (currentActiveScene.mapUrl || imageFile || '');

          const camp = campaignsList.find(c => c.campaignId === currentActiveScene.campaignId);
          const chap = camp?.chapters?.find(ch => ch.chapterId === currentActiveScene.chapterId);
          const existingScene = chap?.scenes?.find(s => s.sceneId === currentActiveScene.sceneId);

          const updatedScene: Scene = {
            ...(existingScene || {}),
            sceneId: currentActiveScene.sceneId,
            sceneTitle: currentActiveScene.sceneTitle,
            mapUrl: targetMapUrl,
            mapThumbnailUrl: currentActiveScene.mapThumbnailUrl || existingScene?.mapThumbnailUrl,
            mapWidth: currentActiveScene.mapWidth || currentDims.width,
            mapHeight: currentActiveScene.mapHeight || currentDims.height,
            dmNotes: activeDmNotes,
            tokens: (tokensRef.current || tokens).map(t => serializeTokenForScene(t)),
            gridSize: gridSize ?? existingScene?.gridSize ?? 50,
            gridOpacity: gridOpacity ?? existingScene?.gridOpacity ?? 0.25,
            gridVisible: gridVisible !== undefined ? gridVisible : (existingScene?.gridVisible ?? true),
            gridOffsetX: gridOffsetX ?? existingScene?.gridOffsetX ?? 0,
            gridOffsetY: gridOffsetY ?? existingScene?.gridOffsetY ?? 0,
            isFogVisible: isFogVisible ?? existingScene?.isFogVisible ?? true,
            reveals: (reveals && reveals.length > 0) ? reveals : (existingScene?.reveals || []),
            polygonReveals: (polygonReveals && polygonReveals.length > 0) ? polygonReveals : (existingScene?.polygonReveals || []),
            fogResetKey: fogResetKey || existingScene?.fogResetKey,
            mapType: mapType || existingScene?.mapType || 'image',
            mapRotation: mapRotation || existingScene?.mapRotation || 0,
            walls,
            visionConfig,
            roomAnnotations: nextAnnotations,
            boardAnimatedFeatures: boardAnimatedFeatures,
            boardAnimatedEnabled: boardAnimatedEnabled,
            boardWeatherEffect: boardWeatherEffect,
            pdfUrl: existingScene?.pdfUrl,
            pdfFilename: existingScene?.pdfFilename,
            pdfSection: existingScene?.pdfSection,
            pdfPage: existingScene?.pdfPage,
            updatedAt: Date.now()
          };

          // Optimistically update in-memory campaigns list
          setCampaignsList(prev => prev.map(c => {
            if (c.campaignId === currentActiveScene!.campaignId) {
              return {
                ...c,
                chapters: c.chapters.map(ch => {
                  if (ch.chapterId === currentActiveScene!.chapterId) {
                    return {
                      ...ch,
                      scenes: ch.scenes.map(sc => sc.sceneId === currentActiveScene!.sceneId ? updatedScene : sc)
                    };
                  }
                  return ch;
                })
              };
            }
            return c;
          }));

          await saveSceneToCampaign(currentActiveScene.campaignId, currentActiveScene.chapterId, updatedScene);
          if (activeMapIdRef.current === liveMapIdRef.current) {
            await publishActiveSession({
              sessionId: 'current',
              campaignId: currentActiveScene.campaignId,
              chapterId: currentActiveScene.chapterId,
              sceneId: updatedScene.sceneId,
              sceneTitle: updatedScene.sceneTitle,
              mapUrl: updatedScene.mapUrl,
              mapThumbnailUrl: updatedScene.mapThumbnailUrl,
              mapWidth: updatedScene.mapWidth,
              mapHeight: updatedScene.mapHeight,
              dmNotes: updatedScene.dmNotes,
              tokens: updatedScene.tokens,
              gridSize: updatedScene.gridSize,
              gridOpacity: updatedScene.gridOpacity,
              isFogVisible: updatedScene.isFogVisible,
              walls: updatedScene.walls,
              visionConfig: updatedScene.visionConfig,
              roomAnnotations: nextAnnotations,
              boardAnimatedFeatures: updatedScene.boardAnimatedFeatures,
              boardAnimatedEnabled: updatedScene.boardAnimatedEnabled,
              boardWeatherEffect: updatedScene.boardWeatherEffect,
              updatedAt: Date.now()
            });
            if (socketRef.current?.connected) {
              socketRef.current.emit('SYNC_STATE', {
                roomAnnotations: nextAnnotations
              });
            }
          }
        } catch (campErr) {
          console.warn('[handleSaveZone] Campaign scene sync note:', campErr);
        }
      }

      // Also persist to mapZones document
      saveMapZone(campId, scnId, zoneWithScene).catch(console.warn);

      if (isDescriptiveBadge(zoneWithScene)) {
        toast.success(`Label "${zoneWithScene.label}" saved to scene bundle!`, {
          icon: '🏷️'
        });
      } else {
        toast.success(`Room "${zoneWithScene.roomNumber || ''} ${zoneWithScene.roomName || ''}" tied to scene!`, {
          icon: '📍'
        });
      }
      setIsZoneEditorOpen(false);
      setEditingZone(null);
    } catch (error: any) {
      console.error('Failed to save room zone:', error);
      toast.error(`Error saving room: ${error?.message || 'Write failed'}`);
    }
  };

  const handleDeleteZone = async (zoneId: string) => {
    const campId = activeSceneInfo?.campaignId || 'default';
    const currentAnnos = roomAnnotationsRef.current || roomAnnotations;
    const nextAnnotations = currentAnnos.filter(z => z.id !== zoneId);
    roomAnnotationsRef.current = nextAnnotations;
    setRoomAnnotations(nextAnnotations);

    if (mapsDataRef.current[activeMapId]) {
      mapsDataRef.current[activeMapId].roomAnnotations = nextAnnotations;
    }

    if (selectedZoneForSidePanel?.id === zoneId) {
      setIsZoneSidePanelOpen(false);
      setSelectedZoneForSidePanel(null);
    }
    if (selectedRoomAnnotation?.id === zoneId) {
      setSelectedRoomAnnotation(null);
      setIsRoomDrawerOpen(false);
    }
    setIsZoneEditorOpen(false);
    setEditingZone(null);

    // Directly update active scene in Firestore (removing the zone from the scene doc)
    if (activeSceneInfo) {
      try {
        const currentDims = getMapDimensions();
        const targetMapUrl = (imageFile && !imageFile.startsWith('blob:'))
          ? imageFile
          : (activeSceneInfo.mapUrl || imageFile || '');

        const camp = campaignsList.find(c => c.campaignId === activeSceneInfo.campaignId);
        const chap = camp?.chapters?.find(ch => ch.chapterId === activeSceneInfo.chapterId);
        const existingScene = chap?.scenes?.find(s => s.sceneId === activeSceneInfo.sceneId);

        const updatedScene: Scene = {
          ...(existingScene || {}),
          sceneId: activeSceneInfo.sceneId,
          sceneTitle: activeSceneInfo.sceneTitle,
          mapUrl: targetMapUrl,
          mapThumbnailUrl: activeSceneInfo.mapThumbnailUrl || existingScene?.mapThumbnailUrl,
          mapWidth: activeSceneInfo.mapWidth || currentDims.width,
          mapHeight: activeSceneInfo.mapHeight || currentDims.height,
          dmNotes: activeDmNotes,
          tokens: (tokensRef.current || tokens).map(t => serializeTokenForScene(t)),
          gridSize: gridSize ?? existingScene?.gridSize ?? 50,
          gridOpacity: gridOpacity ?? existingScene?.gridOpacity ?? 0.25,
          gridVisible: gridVisible !== undefined ? gridVisible : (existingScene?.gridVisible ?? true),
          gridOffsetX: gridOffsetX ?? existingScene?.gridOffsetX ?? 0,
          gridOffsetY: gridOffsetY ?? existingScene?.gridOffsetY ?? 0,
          isFogVisible: isFogVisible ?? existingScene?.isFogVisible ?? true,
          reveals: (reveals && reveals.length > 0) ? reveals : (existingScene?.reveals || []),
          polygonReveals: (polygonReveals && polygonReveals.length > 0) ? polygonReveals : (existingScene?.polygonReveals || []),
          fogResetKey: fogResetKey || existingScene?.fogResetKey,
          mapType: mapType || existingScene?.mapType || 'image',
          mapRotation: mapRotation || existingScene?.mapRotation || 0,
          walls,
          visionConfig,
          roomAnnotations: nextAnnotations,
          boardAnimatedFeatures: boardAnimatedFeatures,
          boardAnimatedEnabled: boardAnimatedEnabled,
          boardWeatherEffect: boardWeatherEffect,
          pdfUrl: existingScene?.pdfUrl,
          pdfFilename: existingScene?.pdfFilename,
          pdfSection: existingScene?.pdfSection,
          pdfPage: existingScene?.pdfPage,
          updatedAt: Date.now()
        };

        // Optimistically update in-memory campaigns list
        setCampaignsList(prev => prev.map(c => {
          if (c.campaignId === activeSceneInfo.campaignId) {
            return {
              ...c,
              chapters: c.chapters.map(ch => {
                if (ch.chapterId === activeSceneInfo.chapterId) {
                  return {
                    ...ch,
                    scenes: ch.scenes.map(sc => sc.sceneId === activeSceneInfo.sceneId ? updatedScene : sc)
                  };
                }
                return ch;
              })
            };
          }
          return c;
        }));

        await saveSceneToCampaign(activeSceneInfo.campaignId, activeSceneInfo.chapterId, updatedScene);
        if (activeMapIdRef.current === liveMapIdRef.current) {
          await publishActiveSession({
            sessionId: 'current',
            campaignId: activeSceneInfo.campaignId,
            chapterId: activeSceneInfo.chapterId,
            sceneId: updatedScene.sceneId,
            sceneTitle: updatedScene.sceneTitle,
            mapUrl: updatedScene.mapUrl,
            mapThumbnailUrl: updatedScene.mapThumbnailUrl,
            mapWidth: updatedScene.mapWidth,
            mapHeight: updatedScene.mapHeight,
            dmNotes: updatedScene.dmNotes,
            tokens: updatedScene.tokens,
            gridSize: updatedScene.gridSize,
            gridOpacity: updatedScene.gridOpacity,
            isFogVisible: updatedScene.isFogVisible,
            walls: updatedScene.walls,
            visionConfig: updatedScene.visionConfig,
            roomAnnotations: nextAnnotations,
            boardAnimatedFeatures: updatedScene.boardAnimatedFeatures,
            boardAnimatedEnabled: updatedScene.boardAnimatedEnabled,
            boardWeatherEffect: updatedScene.boardWeatherEffect,
            updatedAt: Date.now()
          });
          if (socketRef.current?.connected) {
            socketRef.current.emit('SYNC_STATE', {
              roomAnnotations: nextAnnotations
            });
          }
        }
      } catch (err) {
        console.warn('[handleDeleteZone] Scene update notice:', err);
      }
    }

    try {
      await deleteMapZone(zoneId, campId);
    } catch (e) {
      console.warn('[handleDeleteZone] Standalone zone delete notice:', e);
    }
    toast.success('Removed from scene bundle');
  };

  const handleSendBriefingToChat = (text: string, title: string) => {
    if (socketRef.current?.connected) {
      socketRef.current.emit('SYNC_CHAT', {
        sender: 'Dungeon Master',
        title,
        message: text,
        timestamp: Date.now()
      });
    }
    toast.success(`Broadcasted "${title}" read-aloud text to players`);
  };

  const handleBroadcastRoomReadAloud = async (text: string, title: string, voiceId?: string) => {
    if (!text || !text.trim()) return;

    const voice = getNarrationVoice(voiceId || selectedAIVoice);
    const cleanText = text
      .replace(/[*#_`>~]/g, '')
      .replace(/\[(.*?)\]\(.*?\)/g, '$1')
      .trim();

    let audioBase64: string | undefined;
    try {
      audioBase64 = await generateTTS(cleanText, voice.geminiVoice, voice.elevenLabsVoiceId);
    } catch (ttsErr: any) {
      console.warn('[App] TTS generation failed for broadcast, falling back to text only:', ttsErr);
    }

    if (socketRef.current?.connected) {
      socketRef.current.emit('BROADCAST_ROOM_TEXT', {
        title,
        message: text,
        boxedText: text,
        audioBase64,
        voiceId: voice.id,
        voiceName: voice.name,
        timestamp: Date.now()
      });
      socketRef.current.emit('SYNC_CHAT', {
        sender: 'Dungeon Master',
        title,
        message: text,
        timestamp: Date.now()
      });
    }

    if (audioBase64) {
      toast.success(`Broadcasted "${title}" read-aloud with ${voice.name} voice to Player View!`);
    } else {
      toast.success(`Broadcasted "${title}" read-aloud to players`);
    }
  };

  // --- Staged Room Zone Tray Handlers (Exact-Coordinate Deploy / Recall / Stash) ---
  const handleDeployStagedToken = (zone: RoomAnnotation, stagedTok: SceneToken) => {
    const currentTokens = tokensRef.current || tokens;
    const alreadyExists = currentTokens.some((t) => t.id === stagedTok.id);
    if (alreadyExists) {
      toast.info(`${stagedTok.name} is already on the map.`);
      return;
    }
    const deployed: any = {
      ...stagedTok,
      url: stagedTok.url || stagedTok.avatarUrl || '',
      avatarUrl: stagedTok.avatarUrl || stagedTok.url || '',
      x: Math.round(stagedTok.x || 0),
      y: Math.round(stagedTok.y || 0),
      size: typeof stagedTok.size === 'number' ? stagedTok.size : 1,
    };
    const nextTokens = [...currentTokens, deployed];
    tokensRef.current = nextTokens;
    setTokens(nextTokens);
    if (mapsDataRef.current[activeMapId]) {
      mapsDataRef.current[activeMapId].tokens = nextTokens;
    }
    toast.success(`Deployed ${stagedTok.name} into ${zone.roomNumber || zone.label}`);
  };

  const handleRecallStagedToken = (zone: RoomAnnotation, tokenId: string) => {
    const currentTokens = tokensRef.current || tokens;
    const liveTok = currentTokens.find((t) => t.id === tokenId);
    const nextTokens = currentTokens.filter((t) => t.id !== tokenId);
    tokensRef.current = nextTokens;
    setTokens(nextTokens);
    if (mapsDataRef.current[activeMapId]) {
      mapsDataRef.current[activeMapId].tokens = nextTokens;
    }

    // Save the token's live (x, y), hp, ac, hidden back into the zone's stagedTokens!
    const existingStaged = Array.isArray(zone.stagedTokens) ? zone.stagedTokens : [];
    const serializedLive = liveTok ? serializeTokenForScene(liveTok) : null;
    if (serializedLive) {
      const updatedStaged = existingStaged.some((st) => st.id === tokenId)
        ? existingStaged.map((st) => (st.id === tokenId ? { ...st, ...serializedLive } : st))
        : [...existingStaged, serializedLive];
      handleUpdateRoomAnnotation({ ...zone, stagedTokens: updatedStaged, updatedAt: Date.now() });
      toast.success(`Recalled ${serializedLive.name} to ${zone.roomNumber || zone.label} tray (position saved)`);
    }
  };

  const handleDeployStagedEffect = (zone: RoomAnnotation, effect: AnimatedFeature) => {
    setBoardAnimatedEnabled(true);
    setBoardAnimatedFeatures((prev) => {
      if (prev.some((f) => f.id === effect.id)) return prev;
      return [...prev, { ...effect }];
    });
    toast.success(`Deployed FX "${effect.label || effect.type}" in ${zone.roomNumber || zone.label}`);
  };

  const handleRecallStagedEffect = (zone: RoomAnnotation, effectId: string) => {
    setBoardAnimatedFeatures((prev) => prev.filter((f) => f.id !== effectId));
    toast.info(`Hid FX back into ${zone.roomNumber || zone.label} tray`);
  };

  const handleDeployAllInRoom = (zone: RoomAnnotation) => {
    const stagedToks = Array.isArray(zone.stagedTokens) ? zone.stagedTokens : [];
    const stagedFxs = Array.isArray(zone.stagedEffects) ? zone.stagedEffects : [];
    let addedTokCount = 0;
    if (stagedToks.length > 0) {
      const currentTokens = tokensRef.current || tokens;
      const existingIds = new Set(currentTokens.map((t) => t.id));
      const toAdd = stagedToks
        .filter((st) => !existingIds.has(st.id))
        .map((st) => ({
          ...st,
          url: st.url || st.avatarUrl || '',
          avatarUrl: st.avatarUrl || st.url || '',
          x: Math.round(st.x || 0),
          y: Math.round(st.y || 0),
          size: typeof st.size === 'number' ? st.size : 1,
        }));
      addedTokCount = toAdd.length;
      if (toAdd.length > 0) {
        const nextTokens = [...currentTokens, ...toAdd];
        tokensRef.current = nextTokens;
        setTokens(nextTokens);
        if (mapsDataRef.current[activeMapId]) {
          mapsDataRef.current[activeMapId].tokens = nextTokens;
        }
      }
    }
    if (stagedFxs.length > 0) {
      setBoardAnimatedEnabled(true);
      setBoardAnimatedFeatures((prev) => {
        const existingFxIds = new Set(prev.map((f) => f.id));
        const fxToAdd = stagedFxs.filter((fx) => !existingFxIds.has(fx.id));
        return fxToAdd.length > 0 ? [...prev, ...fxToAdd] : prev;
      });
    }
    toast.success(`Deployed ${zone.roomNumber || zone.label} (${addedTokCount} tokens, ${stagedFxs.length} FX)`);
  };

  const handleRecallAllInRoom = (zone: RoomAnnotation) => {
    const stagedToks = Array.isArray(zone.stagedTokens) ? zone.stagedTokens : [];
    const stagedFxs = Array.isArray(zone.stagedEffects) ? zone.stagedEffects : [];
    const currentTokens = tokensRef.current || tokens;
    const stagedIds = new Set(stagedToks.map((t) => t.id));

    // Capture live positions for any deployed staged tokens
    const updatedStagedTokens = stagedToks.map((st) => {
      const live = currentTokens.find((t) => t.id === st.id);
      return live ? { ...st, ...serializeTokenForScene(live) } : st;
    });

    const nextTokens = currentTokens.filter((t) => !stagedIds.has(t.id));
    tokensRef.current = nextTokens;
    setTokens(nextTokens);
    if (mapsDataRef.current[activeMapId]) {
      mapsDataRef.current[activeMapId].tokens = nextTokens;
    }

    if (stagedFxs.length > 0) {
      const fxIds = new Set(stagedFxs.map((f) => f.id));
      setBoardAnimatedFeatures((prev) => prev.filter((f) => !fxIds.has(f.id)));
    }

    handleUpdateRoomAnnotation({ ...zone, stagedTokens: updatedStagedTokens, updatedAt: Date.now() });
    toast.success(`Recalled all items in ${zone.roomNumber || zone.label} to tray (positions saved)`);
  };

  const handleStashSelectedToken = (zone: RoomAnnotation) => {
    const primarySelectedId = selectedTokenIds[0] || null;
    if (!primarySelectedId) return;
    const currentTokens = tokensRef.current || tokens;
    const live = currentTokens.find((t) => t.id === primarySelectedId);
    if (!live) return;
    const serialized = serializeTokenForScene(live);
    const nextTokens = currentTokens.filter((t) => t.id !== primarySelectedId);
    tokensRef.current = nextTokens;
    setTokens(nextTokens);
    setSelectedTokenIds([]);
    if (mapsDataRef.current[activeMapId]) {
      mapsDataRef.current[activeMapId].tokens = nextTokens;
    }
    const existingStaged = Array.isArray(zone.stagedTokens) ? zone.stagedTokens : [];
    const updatedStaged = existingStaged.some((st) => st.id === serialized.id)
      ? existingStaged.map((st) => (st.id === serialized.id ? serialized : st))
      : [...existingStaged, serialized];
    handleUpdateRoomAnnotation({ ...zone, stagedTokens: updatedStaged, updatedAt: Date.now() });
    toast.success(`Stashed "${serialized.name}" into ${zone.roomNumber || zone.label} tray`);
  };

  const handleUpdateRoomAnnotation = (updatedRoom: RoomAnnotation) => {
    const currentAnnos = roomAnnotationsRef.current || roomAnnotations;
    const exists = currentAnnos.some((a) => a.id === updatedRoom.id);
    const nextAnnotations = exists
      ? currentAnnos.map((a) => (a.id === updatedRoom.id ? updatedRoom : a))
      : [...currentAnnos, updatedRoom];
    roomAnnotationsRef.current = nextAnnotations;
    setRoomAnnotations(nextAnnotations);
    setSelectedRoomAnnotation(updatedRoom);
    setSelectedZoneForSidePanel(updatedRoom);

    // Also update mapsDataRef for the active slot so switching slots keeps the updated annotation
    if (mapsDataRef.current[activeMapId]) {
      mapsDataRef.current[activeMapId].roomAnnotations = nextAnnotations;
    }

    // Persist directly to the scene doc in Firestore (just like walls)
    if (activeSceneInfo) {
      const currentDims = getMapDimensions();
      const targetMapUrl = (imageFile && !imageFile.startsWith('blob:'))
        ? imageFile
        : (activeSceneInfo.mapUrl || imageFile || '');

      const sceneTokensToSave: SceneToken[] = (tokensRef.current || tokens).map(t => serializeTokenForScene(t));

      const camp = campaignsList.find(c => c.campaignId === activeSceneInfo.campaignId);
      const chap = camp?.chapters?.find(ch => ch.chapterId === activeSceneInfo.chapterId);
      const existingScene = chap?.scenes?.find(s => s.sceneId === activeSceneInfo.sceneId);

      const updatedScene: Scene = {
        ...(existingScene || {}),
        sceneId: activeSceneInfo.sceneId,
        sceneTitle: activeSceneInfo.sceneTitle,
        mapUrl: targetMapUrl,
        mapThumbnailUrl: activeSceneInfo.mapThumbnailUrl || existingScene?.mapThumbnailUrl,
        mapWidth: activeSceneInfo.mapWidth || currentDims.width,
        mapHeight: activeSceneInfo.mapHeight || currentDims.height,
        dmNotes: activeDmNotes,
        tokens: sceneTokensToSave,
        gridSize: gridSize ?? existingScene?.gridSize ?? 50,
        gridOpacity: gridOpacity ?? existingScene?.gridOpacity ?? 0.25,
        gridVisible: gridVisible !== undefined ? gridVisible : (existingScene?.gridVisible ?? true),
        gridOffsetX: gridOffsetX ?? existingScene?.gridOffsetX ?? 0,
        gridOffsetY: gridOffsetY ?? existingScene?.gridOffsetY ?? 0,
        isFogVisible: isFogVisible ?? existingScene?.isFogVisible ?? true,
        reveals: (reveals && reveals.length > 0) ? reveals : (existingScene?.reveals || []),
        polygonReveals: (polygonReveals && polygonReveals.length > 0) ? polygonReveals : (existingScene?.polygonReveals || []),
        fogResetKey: fogResetKey || existingScene?.fogResetKey,
        mapType: mapType || existingScene?.mapType || 'image',
        mapRotation: mapRotation || existingScene?.mapRotation || 0,
        walls,
        visionConfig,
        roomAnnotations: nextAnnotations,
        boardAnimatedFeatures,
        boardAnimatedEnabled,
        boardWeatherEffect,
        pdfUrl: existingScene?.pdfUrl,
        pdfFilename: existingScene?.pdfFilename,
        pdfSection: existingScene?.pdfSection,
        pdfPage: existingScene?.pdfPage,
        updatedAt: Date.now()
      };

      // Optimistically update in-memory campaigns list
      setCampaignsList(prev => prev.map(c => {
        if (c.campaignId === activeSceneInfo.campaignId) {
          return {
            ...c,
            chapters: c.chapters.map(ch => {
              if (ch.chapterId === activeSceneInfo.chapterId) {
                return {
                  ...ch,
                  scenes: ch.scenes.map(sc => sc.sceneId === activeSceneInfo.sceneId ? updatedScene : sc)
                };
              }
              return ch;
            })
          };
        }
        return c;
      }));

      try {
        const safeMapUrl = (updatedScene.mapUrl && updatedScene.mapUrl.startsWith('blob:'))
          ? `local:scene_${updatedScene.sceneId}`
          : updatedScene.mapUrl;
        const activeMeta = {
          campaignId: activeSceneInfo.campaignId,
          chapterId: activeSceneInfo.chapterId,
          campaignTitle: camp?.campaignTitle || (activeSceneInfo.campaignId === '__arena__' ? 'Battle Arena' : 'Campaign'),
          chapterTitle: chap?.chapterTitle || 'Chapter',
          sceneId: updatedScene.sceneId,
          sceneTitle: updatedScene.sceneTitle,
          mapUrl: safeMapUrl,
          mapThumbnailUrl: updatedScene.mapThumbnailUrl || (safeMapUrl && !safeMapUrl.startsWith('local:') ? safeMapUrl : undefined),
          mapWidth: updatedScene.mapWidth,
          mapHeight: updatedScene.mapHeight,
          tokensCount: sceneTokensToSave.length,
          wallsCount: (walls || []).length,
          tokens: sceneTokensToSave,
          walls: walls || [],
          roomAnnotations: nextAnnotations,
          gridSize: gridSize || 50,
          reveals: reveals || [],
          polygonReveals: polygonReveals || [],
          timestamp: Date.now()
        };
        localStorage.setItem('mistwalker_last_active_scene', JSON.stringify(activeMeta));
        localStorage.setItem('mistwalker_last_active_scene_meta', JSON.stringify(activeMeta));
      } catch {}

      saveSceneToCampaign(activeSceneInfo.campaignId, activeSceneInfo.chapterId, updatedScene).catch(console.warn);
      if (activeMapIdRef.current === liveMapIdRef.current) {
        publishActiveSession({
          sessionId: 'current',
          campaignId: activeSceneInfo.campaignId,
          chapterId: activeSceneInfo.chapterId,
          sceneId: updatedScene.sceneId,
          sceneTitle: updatedScene.sceneTitle,
          mapUrl: updatedScene.mapUrl,
          mapThumbnailUrl: updatedScene.mapThumbnailUrl,
          mapWidth: updatedScene.mapWidth,
          mapHeight: updatedScene.mapHeight,
          dmNotes: updatedScene.dmNotes,
          tokens: updatedScene.tokens,
          gridSize: updatedScene.gridSize,
          gridOpacity: updatedScene.gridOpacity,
          isFogVisible: updatedScene.isFogVisible,
          walls: updatedScene.walls,
          visionConfig: updatedScene.visionConfig,
          roomAnnotations: nextAnnotations,
          boardAnimatedFeatures: updatedScene.boardAnimatedFeatures,
          boardAnimatedEnabled: updatedScene.boardAnimatedEnabled,
          boardWeatherEffect: updatedScene.boardWeatherEffect,
          updatedAt: Date.now()
        }).catch(console.warn);
      }
    }
  };

  const handleStageDblClick = (e: any) => {
    if ((tool === 'hotspot' || tool === 'zone' || tool === 'polygon_zone') && currentZonePolygonPoints.length >= 6) {
      handleCompleteZonePolygon(currentZonePolygonPoints);
    }
  };

  const lastDmTouchTimeRef = useRef<number>(0);
  const dmSpellTouchRef = useRef<{
    active: boolean;
    hadOriginOnStart: boolean;
    startPoint: { x: number; y: number } | null;
    lastPoint: { x: number; y: number } | null;
  }>({
    active: false,
    hadOriginOnStart: false,
    startPoint: null,
    lastPoint: null
  });

  const getDmTouchWorldPoint = (stage: any, clientX: number, clientY: number) => {
    const container = stage?.container?.() as HTMLElement | undefined;
    const rect = container ? container.getBoundingClientRect() : { left: 0, top: 0 };
    const px = clientX - rect.left;
    const py = clientY - rect.top;
    const scale = stageScaleRef.current || stage.scaleX() || 1;
    const sx = stagePosRef.current?.x ?? stage.x();
    const sy = stagePosRef.current?.y ?? stage.y();
    return {
      x: (px - sx) / scale,
      y: (py - sy) / scale
    };
  };

  const snapDmPointToTokenCenter = (rawPoint: { x: number; y: number }, targetNode: any, stage: any) => {
    let node = targetNode;
    while (node && node !== stage) {
      if (typeof node.name === 'function' && node.name() === 'token') {
        const tokenId = node.id?.() || (node as any).attrs?.id;
        const foundToken = tokens.find(t => t.id === tokenId);
        if (foundToken) {
          const tokenRadius = ((foundToken.size || 1) * gridSize) / 2;
          return { x: foundToken.x + tokenRadius, y: foundToken.y + tokenRadius };
        }
        break;
      }
      node = node.getParent?.();
    }
    const scale = stageScaleRef.current || stage?.scaleX?.() || 1;
    const snapPad = Math.max(15, 22 / scale);
    const nearToken = tokens.find(t => {
      if (t.isCondition) return false;
      const tRad = ((t.size || 1) * gridSize) / 2;
      const tcX = (t.x ?? 0) + tRad;
      const tcY = (t.y ?? 0) + tRad;
      return Math.hypot(rawPoint.x - tcX, rawPoint.y - tcY) <= tRad + snapPad;
    });
    if (nearToken) {
      const tRad = ((nearToken.size || 1) * gridSize) / 2;
      return { x: nearToken.x + tRad, y: nearToken.y + tRad };
    }
    return rawPoint;
  };

  const handleStageMouseDown = (e: any) => {
    setActiveMenu(null);
    if (isSpacePressed || isShiftPanActive) {
      if (stageRef.current) {
        stageRef.current.container().style.cursor = 'grabbing';
      }
      return;
    }
    if ((!image && !videoElement) && tool !== 'draw' && tool !== 'erase') return;

    const stage = e.target.getStage();
    const pointer = stage.getPointerPosition();
    if (!pointer && e.evt?.clientX === undefined) return;
    const scale = stage.scaleX();
    const point = e.evt?.isTouchSynthetic && e.evt?.clientX !== undefined
      ? getDmTouchWorldPoint(stage, e.evt.clientX, e.evt.clientY)
      : {
          x: ((pointer?.x ?? 0) - stage.x()) / scale,
          y: ((pointer?.y ?? 0) - stage.y()) / scale
        };

    // One-shot click-to-place for Map Animation Studio zone positioning
    if (pickingShaderFeatureId) {
      const dims = getMapDimensions();
      if (dims.width > 0 && dims.height > 0) {
        const pctX = Math.max(0, Math.min(100, Math.round((point.x / dims.width) * 1000) / 10));
        const pctY = Math.max(0, Math.min(100, Math.round((point.y / dims.height) * 1000) / 10));
        const base = activeMapShaderPreset
          ? { ...activeMapShaderPreset, features: activeMapShaderPreset.features.map(f => ({ ...f })) }
          : null;
        if (base) {
          setCustomMapShaderConfig({
            ...base,
            features: base.features.map(f =>
              f.id === pickingShaderFeatureId ? { ...f, x: pctX, y: pctY } : f
            ),
          });
          setMapShaderEnabled(true);
        }
      }
      setPickingShaderFeatureId(null);
      return;
    }

    // Check if the click occurred on an anchor handle, room hotspot badge/label, or token before starting hold-ping or stage drag
    if (isInteractingWithAnchorRef.current) {
      return;
    }
    let clickedNode = e.target;
    let isHotspotClick = false;
    let isTokenClick = false;
    let isAnchorClick = false;
    while (clickedNode && clickedNode !== stage) {
      const nodeName = typeof clickedNode.name === 'function' ? clickedNode.name() : '';
      const nodeId = typeof clickedNode.id === 'function' ? clickedNode.id() : '';
      if (nodeName === 'anchor-point-handle' || nodeName === 'anchor-point-ghost') {
        isAnchorClick = true;
        break;
      }
      if (
        nodeName === 'room-hotspot' ||
        nodeId === 'room-hotspots-group' ||
        nodeId.startsWith('hotspot-') ||
        nodeId.startsWith('label-')
      ) {
        isHotspotClick = true;
        break;
      }
      if (nodeName === 'token') {
        isTokenClick = true;
      }
      clickedNode = clickedNode.getParent?.();
    }

    if (isAnchorClick) {
      return;
    }

    if (isHotspotClick && tool !== 'hotspot' && tool !== 'zone' && tool !== 'polygon_zone') {
      cancelHoldPing();
      if (stage && typeof stage.stopDrag === 'function') {
        stage.stopDrag();
        const sx = stage.x();
        const sy = stage.y();
        stagePosRef.current = { x: sx, y: sy };
        setStagePos(prev => (prev.x === sx && prev.y === sy) ? prev : { x: sx, y: sy });
      }
      return;
    }

    // Left-click hold map ping (Hold left-click for ~0.38s without dragging to ping; Alt+Hold pulls players' camera)
    if (e.evt?.button === 0 && !isTokenClick && !hoveredZoneId && !isRoomDrawerOpen && (tool === 'select' || tool === 'pan')) {
      startHoldPing(
        point.x,
        point.y,
        e.evt.clientX ?? pointer.x,
        e.evt.clientY ?? pointer.y,
        Boolean(e.evt.altKey)
      );
    }

    // Right click handling
    if (e.evt.button === 2) {
      if (tool === 'spell_aim' || activeDmMonsterAction) {
        dmMultiattackQueueRef.current = null;
        setDmMultiattackQueue(null);
        setActiveDmMonsterAction(null);
        setActiveEquippedAsset(null);
        setAimOrigin(null);
        setAimCurrent(null);
        setTool('pan');
        toast.info('Aiming cancelled');
        return;
      }
      if (wallEraseDragStart) {
        setWallEraseDragStart(null);
        setWallEraseDragCurrent(null);
        toast.info('Wall erase cancelled');
        return;
      }
      if (tool === 'hotspot' || tool === 'zone' || tool === 'polygon_zone') {
        if (currentZonePolygonPoints.length > 0) {
          setCurrentZonePolygonPoints([]);
          toast.info('Zone polygon drawing cancelled');
        } else if (redrawingRoomZone) {
          setRedrawingRoomZone(null);
          setTool('select');
          toast.info('Room polygon redraw cancelled');
        }
        return;
      }
      if (tool === 'polygon_reveal') {
        setCurrentPolygonPoints([]);
        return;
      }
      if (tool === 'wall' || wallDrawStart) {
        setWallDrawStart(null);
        toast.info('Wall drawing segment cancelled');
        return;
      }
      if (selectedWallId) {
        setSelectedWallId(null);
        return;
      }
    }

    // MistWalker 4.0 Spell & Projectile Aiming (Check before isInteractive so clicking tokens to aim works)
    if (tool === 'spell_aim' && activeEquippedAsset) {
      const originPoint = snapDmPointToTokenCenter(point, e.target, stage);
      const singleSelectedToken = selectedTokenIds.length === 1 ? tokens.find(t => t.id === selectedTokenIds[0]) : null;

      // When DM is aiming a monster action, route targeting reliably:
      if (activeDmMonsterAction) {
        const targetToken = findTargetTokenFromPoint(originPoint, e.target, stage, singleSelectedToken?.id);
        if (targetToken) {
          if (handleDmTargetTokenRef.current) {
            handleDmTargetTokenRef.current(targetToken, activeDmMonsterAction);
          }
          return;
        }

        // If no target token, play spell/action animation at originPoint or from aimOrigin without requiring a target
        if (aimOrigin && Math.hypot(originPoint.x - aimOrigin.x, originPoint.y - aimOrigin.y) > 20) {
          castSpellAt(aimOrigin, originPoint);
          return;
        }
      }

      // Point AoE spells (Fireball, Fog Cloud, Web, Darkness, etc.) drop immediately on click!
      if (activeEquippedAsset.paradigm === 'point' || activeEquippedAsset.shape === 'circle' || activeEquippedAsset.paradigm === 'aura') {
        castSpellAt(originPoint, originPoint);
        return;
      }

      // If we already have an aimOrigin set, clicking casts towards this target!
      if (aimOrigin) {
        const dx = originPoint.x - aimOrigin.x;
        const dy = originPoint.y - aimOrigin.y;
        if (Math.hypot(dx, dy) > 20) {
          castSpellAt(aimOrigin, originPoint);
          return;
        }
      }

      // Otherwise, set this click as the spell's starting origin (caster)
      setAimOrigin(originPoint);
      setAimCurrent(originPoint);
      return;
    }

    // Check if we clicked on an existing token, wall action handle, or their children
    let target = e.target;
    let isInteractive = false;
    while (target && target !== stage) {
      if (target.name() === 'token' || target.name() === 'wall-action-handle') {
        isInteractive = true;
        break;
      }
      target = target.getParent();
    }

    if (isInteractive) {
      return;
    }

    // Wall eraser tool (remove individual sections or start drag cut)
    if (tool === 'erase_wall') {
      const hit = findNearestWall(point.x, point.y, walls, 24 / stageScale);
      if (hit) {
        handleDeleteWall(hit.wall.id);
        return;
      }
      setWallEraseDragStart(point);
      setWallEraseDragCurrent(point);
      return;
    }

    // Wall split tool (split section into two at click point)
    if (tool === 'split_wall') {
      const hit = findNearestWall(point.x, point.y, walls, 25 / stageScale);
      if (hit) {
        const p1 = hit.wall.p1;
        const p2 = hit.wall.p2;
        const l2 = (p2.x - p1.x) ** 2 + (p2.y - p1.y) ** 2;
        let t = 0.5;
        if (l2 > 0) {
          t = ((point.x - p1.x) * (p2.x - p1.x) + (point.y - p1.y) * (p2.y - p1.y)) / l2;
          t = Math.max(0.1, Math.min(0.9, t));
        }
        const splitPt = snapToGridWalls
          ? snapPointToGrid(p1.x + t * (p2.x - p1.x), p1.y + t * (p2.y - p1.y), gridSize, gridOffsetX, gridOffsetY)
          : { x: p1.x + t * (p2.x - p1.x), y: p1.y + t * (p2.y - p1.y) };
        handleSplitWall(hit.wall.id, splitPt);
        return;
      }
      toast.info('Click directly on a wall line to split it');
      return;
    }

    // Wall drawing tool
    if (tool === 'wall') {
      const snappedPt = snapToGridWalls
        ? snapPointToGrid(point.x, point.y, gridSize, gridOffsetX, gridOffsetY)
        : { x: point.x, y: point.y };

      if (!wallDrawStart) {
        setWallDrawStart(snappedPt);
      } else {
        const dx = snappedPt.x - wallDrawStart.x;
        const dy = snappedPt.y - wallDrawStart.y;
        if (Math.hypot(dx, dy) >= 10) {
          const newWall: WallSegment = {
            id: 'wall_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
            p1: { ...wallDrawStart },
            p2: snappedPt,
            wallType: activeWallType,
            doorState: (activeWallType === 'door' || activeWallType === 'secret_door') ? activeDoorState : undefined
          };
          setWalls(prev => [...prev, newWall]);
          if (e.evt.ctrlKey || e.evt.metaKey) {
            setWallDrawStart(null);
          } else {
            setWallDrawStart(snappedPt); // Continuous chaining
          }
          toast.success(
            activeWallType === 'door'
              ? 'Door placed'
              : activeWallType === 'secret_door'
              ? 'Secret Door placed (hidden from players)'
              : activeWallType === 'window'
              ? 'Window placed'
              : 'Wall segment placed'
          );
        }
      }
      return;
    }

    // Interactive Room / Navigation Label Tool ("stairs up to...", "ladder down", "portal", etc.)
    if (tool === 'label') {
      const { width: mapW, height: mapH } = getMapDimensions();
      if (mapW > 0 && mapH > 0) {
        const pctX = Math.max(0, Math.min(100, (point.x / mapW) * 100));
        const pctY = Math.max(0, Math.min(100, (point.y / mapH) * 100));
        setPendingLabelPosition({ x: pctX, y: pctY });
        setEditingLabelAnnotation(null);
        setIsLabelEditorOpen(true);
      } else {
        toast.info('Please load a map before placing labels');
      }
      return;
    }

    // Interactive Polygon Drawing for Rooms & Zones
    if (tool === 'hotspot' || tool === 'zone' || tool === 'polygon_zone') {
      // 1. Check if connecting back to starting vertex to complete polygon (>= 3 vertices / 6 points)
      if (currentZonePolygonPoints.length >= 6) {
        const startX = currentZonePolygonPoints[0];
        const startY = currentZonePolygonPoints[1];
        const dist = Math.hypot(point.x - startX, point.y - startY);
        if (dist < 24 / stageScale) {
          handleCompleteZonePolygon(currentZonePolygonPoints);
          return;
        }
      }

      // 2. Prevent duplicate clicks on the exact same vertex
      if (currentZonePolygonPoints.length >= 2) {
        const lastX = currentZonePolygonPoints[currentZonePolygonPoints.length - 2];
        const lastY = currentZonePolygonPoints[currentZonePolygonPoints.length - 1];
        if (Math.hypot(point.x - lastX, point.y - lastY) < 6 / stageScale) {
          return;
        }
      }

      // 3. Drop vertex into current zone polygon
      setCurrentZonePolygonPoints(prev => [...prev, point.x, point.y]);
      return;
    }

    // In Run Campaign Mode, clicking directly on or near any door toggles it open/closed!
    if (campaignMode === 'run') {
      const nearestDoor = findNearestWall(point.x, point.y, walls.filter(w => w.wallType === 'door' || w.wallType === 'secret_door'), 24 / stageScale);
      if (nearestDoor) {
        handleToggleDoor(nearestDoor.wall.id);
        return;
      }
    }

    // In Creator Mode, check if clicking directly on a wall or door to select or toggle
    if (campaignMode === 'creator') {
      const nearest = findNearestWall(point.x, point.y, walls, 16 / stageScale);
      if (nearest) {
        setSelectedWallId(nearest.wall.id);
        if (nearest.wall.wallType === 'door' || nearest.wall.wallType === 'secret_door') {
          handleToggleDoor(nearest.wall.id);
        } else {
          toast.info(`Selected ${nearest.wall.wallType} wall`);
        }
        return;
      }
      setSelectedWallId(null);
    }

    if (!isCanvasDrawingTool) {
      if (e.evt?.button === 0 && (tool === 'select' || e.evt?.shiftKey)) {
        // Select tool drag (or Shift+Drag in Pan tool) creates marquee selection box
        if (!e.evt?.shiftKey) {
          setSelectedTokenIds([]);
        }
        setActiveTokenMenu(null);
        if (stage && typeof stage.stopDrag === 'function') {
          stage.stopDrag();
        }
        const nextBox = {
          startX: point.x,
          startY: point.y,
          currentX: point.x,
          currentY: point.y,
          active: true,
        };
        selectionBoxRef.current = nextBox;
        setSelectionBox(nextBox);
      } else {
        // Normal click on empty ground deselects tokens and dismisses menus (Player View parity)
        setSelectedTokenIds([]);
        setActiveTokenMenu(null);
      }
      return;
    }

    if (tool === 'reveal') {
      setReveals([...reveals, { x: point.x, y: point.y, radius: brushSize }]);
    } else if (tool === 'polygon_reveal') {
      if (currentPolygonPoints.length >= 6) {
        // Check if clicked near the first point to close
        const startX = currentPolygonPoints[0];
        const startY = currentPolygonPoints[1];
        const dist = Math.sqrt((point.x - startX) ** 2 + (point.y - startY) ** 2);
        if (dist < 20 / stageScale) {
          setPolygonReveals([...polygonReveals, currentPolygonPoints]);
          setCurrentPolygonPoints([]);
          return;
        }
      }
      setCurrentPolygonPoints([...currentPolygonPoints, point.x, point.y]);
    } else if (tool === 'ai-describe') {
      setIsAiDescribing(true);
      setAiDescribeRect({ x: point.x, y: point.y, w: 0, h: 0 });
    } else if (tool === 'grid_calibrate') {
      startGridCalibration(point);
    } else if (tool === 'measure') {
      setIsMeasuring(true);
      setMeasureStart(point);
      setMeasureEnd(point);
    } else if (tool === 'token' && selectedToken) {
      const snappedX = Math.floor((point.x - gridOffsetX) / gridSize) * gridSize + gridOffsetX;
      const snappedY = Math.floor((point.y - gridOffsetY) / gridSize) * gridSize + gridOffsetY;
      
      const isMonster = selectedToken.category === 'monster' || selectedToken.isMonster === true || isMonsterToken(selectedToken);
      const newToken: Token = {
        id: Math.random().toString(36).substr(2, 9),
        name: selectedToken.name,
        url: selectedToken.url,
        x: snappedX,
        y: snappedY,
        size: selectedToken.size || 1,
        isCondition: CONDITIONS.some(c => c.name === selectedToken.name),
        isPlayer: !isMonster,
        isMonster: isMonster,
        category: isMonster ? 'monster' : (selectedToken.category || 'character'),
        visionEnabled: !isMonster,
        visionRadius: isMonster ? 0 : 60
      };
      setTokens(prev => [...prev, newToken]);
    }
  };

  const handleMouseMove = (e: any) => {
    if (isSpacePressed || isShiftPanActive) return;
    const stage = e.target.getStage();
    if (stage?.isDragging?.()) return;
    if ((!image && !videoElement) && tool !== 'draw' && tool !== 'erase') return;

    // Throttle high-frequency pointermove updates (~30fps) so 120-240Hz mice don't saturate React renders
    const now = performance.now();
    if (now - lastMouseMoveTsRef.current < 30) return;
    lastMouseMoveTsRef.current = now;
    
    const pointer = stage.getPointerPosition();
    if (!pointer) return;
    const scale = stage.scaleX();
    const point = {
      x: (pointer.x - stage.x()) / scale,
      y: (pointer.y - stage.y()) / scale
    };

    if (tool === 'spell_aim' && activeEquippedAsset) {
      setAimCurrent(point);
      return;
    }



    // Only update React mousePos state if an active drawing tool actually requires cursor tracking
    const isDrawingTool = (
      (tool === 'wall' && wallDrawStart !== null) ||
      (tool === 'polygon_reveal' && currentPolygonPoints.length > 0) ||
      ((tool === 'hotspot' || tool === 'zone' || tool === 'polygon_zone') && currentZonePolygonPoints.length > 0)
    );

    if (isDrawingTool) {
      setMousePos(point);
    }

    if (selectionBox?.active) {
      if (Math.hypot(point.x - selectionBox.startX, point.y - selectionBox.startY) > 4) {
        cancelHoldPing();
      }
      setSelectionBox(prev => prev ? { ...prev, currentX: point.x, currentY: point.y } : null);
      return;
    }

    if (tool === 'erase_wall' && wallEraseDragStart) {
      setWallEraseDragCurrent(point);
      return;
    }

    if (tool === 'reveal' && e.evt.buttons === 1) {
      // Distance-throttle reveal points to prevent creating thousands of redundant Konva circles
      setReveals(prev => {
        if (prev.length > 0) {
          const last = prev[prev.length - 1];
          const dist = Math.hypot(point.x - last.x, point.y - last.y);
          if (dist < Math.max(8, brushSize * 0.25)) {
            return prev;
          }
        }
        return [...prev, { x: point.x, y: point.y, radius: brushSize }];
      });
    } else if (tool === 'polygon_reveal' && currentPolygonPoints.length > 0) {
      setMousePos(point);
    } else if (tool === 'ai-describe' && isAiDescribing && aiDescribeRect) {
      setAiDescribeRect({
        ...aiDescribeRect,
        w: point.x - aiDescribeRect.x,
        h: point.y - aiDescribeRect.y
      });
    } else if (tool === 'grid_calibrate' && isCalibratingGrid && gridCalibrateRect) {
      updateGridCalibration(point, Boolean(e?.evt?.shiftKey));
    } else if (tool === 'measure' && isMeasuring) {
      setMeasureEnd(point);
    }
  };

  const triggerAiDescribe = async (rect: {x: number, y: number, w: number, h: number}) => {
    if (!stageRef.current) return;
    
    // Normalize rect width/height to positive values based on drag direction
    const normX = rect.w < 0 ? rect.x + rect.w : rect.x;
    const normY = rect.h < 0 ? rect.y + rect.h : rect.y;
    const normW = Math.abs(rect.w);
    const normH = Math.abs(rect.h);

    if (normW < 10 || normH < 10) {
      setIsAiDescribing(false);
      setAiDescribeRect(null); // Too small
      return; 
    }

    try {
      setIsAiDescribingLoading(true);
      setAiDescribeError(null);
      setAiDescribeResult(null);

      const hasKey = await (window as any).aistudio?.hasSelectedApiKey?.();
      if (!hasKey && (window as any).aistudio?.openSelectKey) {
        await (window as any).aistudio.openSelectKey();
      }

      // Convert stage coords to pixel coords depending on scale
      // The stage might be zoomed or scaled, so toDataURL uses the pixel bounding box of the viewer.
      // Wait, Konva's toDataURL with x/y/width/height expects absolute stage container positions when capturing stage,
      // but if we want to capture the logical area *within* the stage, we must compute it.
      // Easiest is to capture the layer, but we want the effects too? We just capture the stage.
      const pixelX = normX * stageScale + stagePos.x;
      const pixelY = normY * stageScale + stagePos.y;
      const pixelW = normW * stageScale;
      const pixelH = normH * stageScale;

      const base64Image = stageRef.current.toDataURL({
        x: pixelX,
        y: pixelY,
        width: pixelW,
        height: pixelH,
        pixelRatio: 1.5 // boost res slightly
      });

      const description = await generateDescription(base64Image);
      setAiDescribeResult(description);
      
      // Keep original rect state so the box stays on screen until dismissed,
      // but let's clear the interaction state so user doesn't keep dragging unintentionally
      setIsAiDescribing(false);
    } catch (err: any) {
      console.error(err);
      if (err?.message?.includes("Requested entity was not found") || err?.message?.includes("API key not valid") || err?.status === 401 || err?.status === 403) {
         setAiDescribeError("Gemini API Key missing or invalid. Please connect your key using the 'API' button.");
         await (window as any).aistudio?.openSelectKey?.();
      } else {
         setAiDescribeError(err.message || 'Failed to describe area.');
      }
      setIsAiDescribing(false);
    } finally {
      setIsAiDescribingLoading(false);
    }
  };

  const finishSelectionBox = useCallback((additive: boolean) => {
    const box = selectionBoxRef.current;
    if (!box?.active) return;
    selectionBoxRef.current = null;
    setSelectionBox(null);

    const minX = Math.min(box.startX, box.currentX);
    const maxX = Math.max(box.startX, box.currentX);
    const minY = Math.min(box.startY, box.currentY);
    const maxY = Math.max(box.startY, box.currentY);
    const width = maxX - minX;
    const height = maxY - minY;

    if (width > 6 || height > 6) {
      const hitTokenIds = tokensRef.current.filter(t => {
        const tWidth = gridSize * t.size;
        const tHeight = gridSize * t.size;
        const tCenterX = t.x + tWidth / 2;
        const tCenterY = t.y + tHeight / 2;
        return tCenterX >= minX && tCenterX <= maxX && tCenterY >= minY && tCenterY <= maxY;
      }).map(t => t.id);

      if (hitTokenIds.length > 0) {
        setSelectedTokenIds(prev => additive ? Array.from(new Set([...prev, ...hitTokenIds])) : hitTokenIds);
        toast.info(`Selected ${hitTokenIds.length} item(s)`);
      }
    }
  }, [gridSize]);

  useEffect(() => {
    if (!selectionBox?.active) return;
    const handleWindowMouseUp = (ev: MouseEvent) => {
      finishSelectionBox(Boolean(ev.shiftKey));
    };
    window.addEventListener('mouseup', handleWindowMouseUp);
    return () => window.removeEventListener('mouseup', handleWindowMouseUp);
  }, [selectionBox?.active, finishSelectionBox]);

  const handleMouseUp = (e?: any) => {
    if (isSpacePressed || isShiftPanActive) {
      if (stageRef.current) {
        stageRef.current.container().style.cursor = 'grab';
      }
      return;
    }

    if (tool === 'spell_aim' && activeEquippedAsset && aimOrigin && aimCurrent) {
      const dx = aimCurrent.x - aimOrigin.x;
      const dy = aimCurrent.y - aimOrigin.y;
      const dist = Math.hypot(dx, dy);

      // Only trigger drag-cast if the user dragged significantly (> 25px)
      if (dist > 25) {
        if (activeDmMonsterAction) {
          const singleSelectedToken = selectedTokenIds.length === 1 ? tokens.find(t => t.id === selectedTokenIds[0]) : null;
          const targetToken = findTargetTokenFromPoint(aimCurrent, e?.target, stageRef.current, singleSelectedToken?.id);
          if (targetToken) {
            if (handleDmTargetTokenRef.current) {
              handleDmTargetTokenRef.current(targetToken, activeDmMonsterAction);
            }
            return;
          }
        }
        castSpellAt(aimOrigin, aimCurrent);
        return;
      }
    }

    if (tool === 'erase_wall' && wallEraseDragStart) {
      const stage = stageRef.current;
      const pointer = stage?.getPointerPosition();
      let currentPt = wallEraseDragCurrent;
      if (!currentPt && stage && pointer) {
        const scale = stage.scaleX();
        currentPt = {
          x: (pointer.x - stage.x()) / scale,
          y: (pointer.y - stage.y()) / scale
        };
      }
      if (currentPt) {
        const dist = Math.hypot(currentPt.x - wallEraseDragStart.x, currentPt.y - wallEraseDragStart.y);
        if (dist >= 10 / stageScale) {
          const toErase = walls.filter(w =>
            segmentsIntersect(wallEraseDragStart, currentPt!, w.p1, w.p2)
          );
          if (toErase.length > 0) {
            const ids = toErase.map(w => w.id);
            setWalls(prev => prev.filter(w => !ids.includes(w.id)));
            if (selectedWallId && ids.includes(selectedWallId)) setSelectedWallId(null);
            toast.success(`Removed ${ids.length} wall section${ids.length > 1 ? 's' : ''}`);
          }
        }
      }
      setWallEraseDragStart(null);
      setWallEraseDragCurrent(null);
      return;
    }
    if (selectionBoxRef.current?.active) {
      finishSelectionBox(Boolean(e?.evt?.shiftKey));
    }
    if (tool === 'ai-describe' && isAiDescribing && aiDescribeRect) {
      triggerAiDescribe(aiDescribeRect);
      return; // Handled async
    }
    if (tool === 'grid_calibrate' && isCalibratingGrid && gridCalibrateRect) {
      const res = finishGridCalibration();
      if (res) {
        setTool('pan');
        toast.success(
          `Grid snapped to measured box: ${res.measuredSize}px (Offset: ${res.newOffsetX}, ${res.newOffsetY})`,
          { icon: '📐' }
        );
      } else {
        toast.info('Box too small to calibrate grid (drag across a square)');
      }
      return;
    }
    if (tool === 'measure') {
      setIsMeasuring(false);
    }
  };

  // Multi-touch pinch-to-zoom and two-finger pan for DM mobile/tablet touchscreens
  const dmTouchStateRef = useRef<{
    active: boolean;
    wasPinching: boolean;
    isSingleFingerPanning: boolean;
    singlePanStartClient: { x: number; y: number };
    singlePanStartStage: { x: number; y: number };
    startDist: number;
    startScale: number;
    startWorldPoint: { x: number; y: number };
  }>({
    active: false,
    wasPinching: false,
    isSingleFingerPanning: false,
    singlePanStartClient: { x: 0, y: 0 },
    singlePanStartStage: { x: 0, y: 0 },
    startDist: 0,
    startScale: 1,
    startWorldPoint: { x: 0, y: 0 }
  });

  // Native capture-phase multi-touch listener on Konva Stage container so Konva's 1-finger drag never fights 2-finger pinch
  useEffect(() => {
    const stage = stageRef.current;
    const container = stage?.container?.() as HTMLElement | undefined;
    if (!stage || !container) return;

    const abortAnyActiveKonvaDrag = () => {
      cancelHoldPing();
      try {
        const dd = (Konva as any)?.DD;
        if (dd?._dragElements?.size > 0) {
          dd._dragElements.forEach((elem: any) => elem?.node?.stopDrag?.());
          dd._dragElements.clear?.();
        }
      } catch {}
      if (stage.isDragging()) {
        stage.stopDrag();
      }
      if (isDraggingTokenRef.current) {
        isDraggingTokenRef.current = false;
        setIsDraggingToken(false);
        // Restore any token that just started moving on the first finger before the 2nd finger landed
        const savedPositions = dragStartPositionsRef.current;
        if (savedPositions && Object.keys(savedPositions).length > 0) {
          setTokens(prev => prev.map(t => savedPositions[t.id] ? { ...t, x: savedPositions[t.id].x, y: savedPositions[t.id].y } : t));
          dragStartPositionsRef.current = {};
        }
      }
      setSelectionBox(null);
    };

    const lockPinchAnchor = (t1: Touch, t2: Touch) => {
      const rect = container.getBoundingClientRect();
      const dist = Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY);
      const center = {
        x: (t1.clientX + t2.clientX) / 2 - rect.left,
        y: (t1.clientY + t2.clientY) / 2 - rect.top
      };
      const curScale = stageScaleRef.current || stage.scaleX() || 1;
      const curPos = {
        x: stagePosRef.current?.x ?? stage.x(),
        y: stagePosRef.current?.y ?? stage.y()
      };
      dmTouchStateRef.current.active = true;
      dmTouchStateRef.current.wasPinching = true;
      dmTouchStateRef.current.isSingleFingerPanning = false;
      dmTouchStateRef.current.startDist = Math.max(10, dist);
      dmTouchStateRef.current.startScale = curScale;
      dmTouchStateRef.current.startWorldPoint = {
        x: (center.x - curPos.x) / curScale,
        y: (center.y - curPos.y) / curScale
      };
    };

    const onTouchStartCapture = (e: TouchEvent) => {
      if (e.touches.length >= 2) {
        e.preventDefault();
        e.stopPropagation();
        abortAnyActiveKonvaDrag();
        lockPinchAnchor(e.touches[0], e.touches[1]);
      }
    };

    const onTouchMoveCapture = (e: TouchEvent) => {
      if (e.touches.length >= 2) {
        e.preventDefault();
        e.stopPropagation();
        if (!dmTouchStateRef.current.active) {
          abortAnyActiveKonvaDrag();
          lockPinchAnchor(e.touches[0], e.touches[1]);
        }

        const rect = container.getBoundingClientRect();
        const t1 = e.touches[0];
        const t2 = e.touches[1];
        const dist = Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY);
        const center = {
          x: (t1.clientX + t2.clientX) / 2 - rect.left,
          y: (t1.clientY + t2.clientY) / 2 - rect.top
        };

        const { startDist, startScale, startWorldPoint } = dmTouchStateRef.current;
        if (startDist > 5 && dist > 5) {
          const newScale = Math.max(0.1, Math.min(startScale * (dist / startDist), 5));
          const newPos = {
            x: center.x - startWorldPoint.x * newScale,
            y: center.y - startWorldPoint.y * newScale
          };

          if (Number.isFinite(newScale) && Number.isFinite(newPos.x) && Number.isFinite(newPos.y)) {
            stageScaleRef.current = newScale;
            stagePosRef.current = newPos;
            stage.scale({ x: newScale, y: newScale });
            stage.position(newPos);
            stage.batchDraw();

            const fx = document.getElementById('main-animated-fx-overlay');
            if (fx) {
              fx.style.left = `${newPos.x}px`;
              fx.style.top = `${newPos.y}px`;
              fx.style.transform = `scale(${newScale})`;
            }
            const fxWorld = document.getElementById('mistwalker-dom-effects-overlay-world');
            if (fxWorld) {
              fxWorld.style.transform = `translate3d(${newPos.x}px, ${newPos.y}px, 0) scale(${newScale})`;
            }
          }
        }
        return;
      }

      // Swallow trailing 1-finger move while lifting fingers after a 2-finger pinch so the map never jumps
      if (dmTouchStateRef.current.wasPinching) {
        e.preventDefault();
        e.stopPropagation();
      }
    };

    const onTouchEndCapture = (e: TouchEvent) => {
      if (dmTouchStateRef.current.wasPinching) {
        e.preventDefault();
        e.stopPropagation();
        dmTouchStateRef.current.active = false;
        if (e.touches.length === 0) {
          dmTouchStateRef.current.wasPinching = false;
          setStageScale(stageScaleRef.current);
          setStagePos({ ...stagePosRef.current });
        }
      }
    };

    container.addEventListener('touchstart', onTouchStartCapture, { capture: true, passive: false });
    container.addEventListener('touchmove', onTouchMoveCapture, { capture: true, passive: false });
    container.addEventListener('touchend', onTouchEndCapture, { capture: true, passive: false });
    container.addEventListener('touchcancel', onTouchEndCapture, { capture: true, passive: false });

    return () => {
      container.removeEventListener('touchstart', onTouchStartCapture, { capture: true } as any);
      container.removeEventListener('touchmove', onTouchMoveCapture, { capture: true } as any);
      container.removeEventListener('touchend', onTouchEndCapture, { capture: true } as any);
      container.removeEventListener('touchcancel', onTouchEndCapture, { capture: true } as any);
    };
  }, [Boolean(imageFile)]);

  const handleStageTouchStart = (e: any) => {
    lastDmTouchTimeRef.current = Date.now();
    const touches = e.evt?.touches;
    if (!touches || touches.length !== 1 || dmTouchStateRef.current.wasPinching) {
      dmSpellTouchRef.current.active = false;
      return;
    }

    const stage = e.target.getStage();
    if (!stage) return;

    // Mobile Touch Spell Aiming: show live AimReticle on touchstart/touchmove and cast on touchend!
    if (tool === 'spell_aim' && activeEquippedAsset) {
      setActiveMenu(null);
      const rawPoint = getDmTouchWorldPoint(stage, touches[0].clientX, touches[0].clientY);
      const snappedPoint = snapDmPointToTokenCenter(rawPoint, e.target, stage);
      dmSpellTouchRef.current = {
        active: true,
        hadOriginOnStart: Boolean(aimOrigin),
        startPoint: snappedPoint,
        lastPoint: snappedPoint
      };
      if (!aimOrigin) {
        setAimOrigin(snappedPoint);
      }
      setAimCurrent(snappedPoint);
      return;
    }

    // Check if touch landed on a token or hotspot
    let clickedNode = e.target;
    let isInteractiveNode = false;
    while (clickedNode && clickedNode !== stage) {
      const nodeName = typeof clickedNode.name === 'function' ? clickedNode.name() : '';
      const nodeId = typeof clickedNode.id === 'function' ? clickedNode.id() : '';
      if (
        nodeName === 'token' ||
        nodeName === 'room-hotspot' ||
        nodeId === 'room-hotspots-group' ||
        nodeId.startsWith('hotspot-') ||
        nodeId.startsWith('label-')
      ) {
        isInteractiveNode = true;
        break;
      }
      clickedNode = clickedNode.getParent?.();
    }

    // In normal navigation mode, Konva's native stage drag handles 1-finger panning directly (Player View parity).
    // We only arm hold-ping if holding without moving.
    if (!isInteractiveNode && !isCanvasDrawingTool) {
      setActiveMenu(null);
      if (!hoveredZoneId && !isRoomDrawerOpen) {
        const worldPt = getDmTouchWorldPoint(stage, touches[0].clientX, touches[0].clientY);
        startHoldPing(
          worldPt.x,
          worldPt.y,
          touches[0].clientX,
          touches[0].clientY,
          false
        );
      }
      return;
    }

    // Forward 1-finger touch to handleStageMouseDown for active drawing/reveal/door tools
    const syntheticEvt = {
      ...e,
      evt: {
        ...(e.evt || {}),
        isTouchSynthetic: true,
        button: 0,
        buttons: 1,
        clientX: touches[0].clientX,
        clientY: touches[0].clientY,
        shiftKey: false,
        ctrlKey: false,
        metaKey: false,
        altKey: false
      }
    };
    handleStageMouseDown(syntheticEvt);
  };

  const handleStageTouchMove = (e: any) => {
    lastDmTouchTimeRef.current = Date.now();
    const touches = e.evt?.touches;
    if (!touches || touches.length !== 1 || dmTouchStateRef.current.wasPinching) {
      dmSpellTouchRef.current.active = false;
      return;
    }

    if (dmSpellTouchRef.current.active && tool === 'spell_aim' && activeEquippedAsset) {
      const stage = stageRef.current || e.target?.getStage?.();
      if (!stage) return;
      const rawPoint = getDmTouchWorldPoint(stage, touches[0].clientX, touches[0].clientY);
      dmSpellTouchRef.current.lastPoint = rawPoint;
      setAimCurrent(rawPoint);
      return;
    }

    // In normal navigation mode, cancel hold ping if moving finger (Konva natively moves stage)
    if (!isCanvasDrawingTool) {
      cancelHoldPing();
      return;
    }

    const syntheticEvt = {
      ...e,
      evt: {
        ...(e.evt || {}),
        isTouchSynthetic: true,
        button: 0,
        buttons: 1,
        clientX: touches[0].clientX,
        clientY: touches[0].clientY
      }
    };
    handleMouseMove(syntheticEvt);
  };

  const handleStageTouchEnd = (e: any) => {
    lastDmTouchTimeRef.current = Date.now();
    cancelHoldPing();
    if (dmTouchStateRef.current.wasPinching) {
      dmSpellTouchRef.current.active = false;
      return;
    }
    if (dmSpellTouchRef.current.active && tool === 'spell_aim' && activeEquippedAsset && (!e.evt?.touches || e.evt.touches.length === 0)) {
      const aimState = { ...dmSpellTouchRef.current };
      dmSpellTouchRef.current.active = false;
      const stage = stageRef.current || e.target?.getStage?.();
      const endTouch = e.evt?.changedTouches?.[0];
      const rawEnd = (stage && endTouch)
        ? getDmTouchWorldPoint(stage, endTouch.clientX, endTouch.clientY)
        : (aimState.lastPoint || aimState.startPoint);
      if (!rawEnd) return;
      const endPoint = stage ? snapDmPointToTokenCenter(rawEnd, e.target, stage) : rawEnd;

      if (activeDmMonsterAction) {
        const singleSelectedToken = selectedTokenIds.length === 1 ? tokens.find(t => t.id === selectedTokenIds[0]) : null;
        const targetToken = findTargetTokenFromPoint(endPoint, e.target, stage, singleSelectedToken?.id);
        if (targetToken) {
          if (handleDmTargetTokenRef.current) {
            handleDmTargetTokenRef.current(targetToken, activeDmMonsterAction);
          }
          return;
        }

        const origin = aimOrigin || aimState.startPoint;
        if (origin && Math.hypot(endPoint.x - origin.x, endPoint.y - origin.y) > 20) {
          castSpellAt(origin, endPoint);
          return;
        }
      }

      if (activeEquippedAsset.paradigm === 'point' || activeEquippedAsset.shape === 'circle' || activeEquippedAsset.paradigm === 'aura') {
        castSpellAt(endPoint, endPoint);
        return;
      }

      const origin = aimOrigin || aimState.startPoint;
      if (origin && Math.hypot(endPoint.x - origin.x, endPoint.y - origin.y) > 20) {
        castSpellAt(origin, endPoint);
        return;
      }

      if (!aimState.hadOriginOnStart) {
        setAimOrigin(endPoint);
        setAimCurrent(endPoint);
      }
      return;
    }
    if (!e.evt?.touches || e.evt.touches.length === 0) {
      handleMouseUp(e);
    }
  };

  const handleNudgeSelected = (dx: number, dy: number) => {
    setTokens(prev => {
      const next = prev.map(t => {
        if (selectedTokenIds.includes(t.id)) {
          const newX = t.x + dx * gridSize;
          const newY = t.y + dy * gridSize;
          if (socketRef.current?.connected && (activeMapIdRef.current === liveMapIdRef.current)) {
            socketRef.current.emit('MOVE_TOKEN', { id: t.id, x: newX, y: newY });
          }
          return {
            ...t,
            x: newX,
            y: newY
          };
        }
        return t;
      });
      if (mapsDataRef.current[activeMapId]) {
        mapsDataRef.current[activeMapId].tokens = next;
      }
      if (socketRef.current?.connected && (activeMapIdRef.current === liveMapIdRef.current)) {
        socketRef.current.emit('SYNC_TOKENS', next);
      }
      return next;
    });
  };

  const handleUpdateSelectedFlight = useCallback((updates: { elevation?: number; deltaElevation?: number; isFlying?: boolean }) => {
    setTokens(prev => {
      const next = prev.map(t => {
        if (!selectedTokenIds.includes(t.id)) return t;
        const curElev = Number(t.elevation) || 0;
        const nextElev = updates.elevation !== undefined
          ? updates.elevation
          : updates.deltaElevation !== undefined
          ? Math.max(-100, Math.min(500, curElev + updates.deltaElevation))
          : curElev;
        const nextFlying = updates.isFlying !== undefined
          ? updates.isFlying
          : (updates.deltaElevation !== undefined
              ? (nextElev > 0 ? true : nextElev === 0 ? false : Boolean(t.isFlying))
              : Boolean(t.isFlying));
        return {
          ...t,
          elevation: nextElev,
          isFlying: nextFlying
        };
      });
      if (mapsDataRef.current[activeMapId]) {
        mapsDataRef.current[activeMapId].tokens = next;
      }
      if (socketRef.current?.connected && (activeMapIdRef.current === liveMapIdRef.current)) {
        socketRef.current.emit('SYNC_TOKENS', next);
      }
      return next;
    });
  }, [selectedTokenIds, activeMapId]);

  const handleDeleteSelected = () => {
    const count = selectedTokenIds.length;
    if (count > 0) {
      const toDelete = tokens.filter(t => selectedTokenIds.includes(t.id));
      undoRedo.recordAction({
        type: 'TOKEN_DELETE',
        description: `Delete ${count} token(s)`,
        payload: { tokens: toDelete }
      });
      setTokens(prev => {
        const next = prev.filter(t => !selectedTokenIds.includes(t.id));
        tokensRef.current = next;
        if (mapsDataRef.current[activeMapId]) {
          mapsDataRef.current[activeMapId].tokens = next;
        }
        if (socketRef.current?.connected && (activeMapIdRef.current === liveMapIdRef.current)) {
          const syncedTokens = prepareTokensForSync(next, compendiumMonsters, combatTrackerCombatants);
          socketRef.current.emit('SYNC_TOKENS', syncedTokens);
        }
        return next;
      });
      setSelectedTokenIds([]);
      toast.success(`Removed ${count} token(s)`);
    }
  };

  const handleToggleDoor = useCallback((wallId: string) => {
    setWalls(prev => {
      let doorChanged = false;
      let isSecret = false;
      let nextState: DoorState = 'open';
      const updated = prev.map(w => {
        if (w.id === wallId && (w.wallType === 'door' || w.wallType === 'secret_door')) {
          doorChanged = true;
          isSecret = w.wallType === 'secret_door';
          nextState = w.doorState === 'open' ? 'closed' : 'open';
          return { ...w, doorState: nextState };
        }
        return w;
      });
      if (doorChanged) {
        toast.info(`${isSecret ? 'Secret Door' : 'Door'} ${nextState.toUpperCase()}`, {
          icon: isSecret ? '🗝️' : '🚪'
        });
        if (socketRef.current?.connected && (activeMapIdRef.current === liveMapIdRef.current)) {
          socketRef.current.emit('SYNC_STATE', { walls: updated });
        }
      }
      if (mapsDataRef.current[activeMapId]) {
        mapsDataRef.current[activeMapId].walls = updated;
      }
      return updated;
    });
  }, [activeMapId]);

  const handleModeChange = useCallback((newMode: CampaignMode) => {
    persistCampaignMode(newMode);
    setCampaignMode(newMode);
    if (newMode === 'creator') {
      setTool(curr => (curr === 'select' || curr === 'hand' ? 'wall' : curr));
      toast.info('Switched to Creator Mode: Draw wall lines and doors', {
        icon: '🔨'
      });
    } else {
      if (tool === 'wall') {
        setTool('select');
      }
      setSelectedWallId(null);
      setWallDrawStart(null);
      toast.info('Switched to Run Campaign Mode: Lines hidden, click doors to open', {
        icon: '⚔️'
      });
    }
  }, [tool]);

  const handleDeleteWall = useCallback((wallId: string) => {
    setWalls(prev => {
      const toDelete = prev.find(w => w.id === wallId);
      if (toDelete) {
        undoRedo.recordAction({
          type: 'WALLS_CHANGE',
          description: 'Delete wall',
          payload: {
            description: 'Delete wall',
            oldWalls: prev,
            newWalls: prev.filter(w => w.id !== wallId)
          }
        });
      }
      return prev.filter(w => w.id !== wallId);
    });
    setSelectedWallId(curr => curr === wallId ? null : curr);
    setWallDrawStart(null);
    toast.info('Wall section deleted');
  }, []);

  const handleSplitWall = useCallback((wallId: string, splitPoint?: { x: number; y: number }) => {
    setWalls(prev => {
      const wall = prev.find(w => w.id === wallId);
      if (!wall) return prev;
      const pt = splitPoint || {
        x: Math.round((wall.p1.x + wall.p2.x) / 2),
        y: Math.round((wall.p1.y + wall.p2.y) / 2)
      };
      const seg1: WallSegment = {
        ...wall,
        id: 'wall_' + Date.now() + '_a',
        p2: pt
      };
      const seg2: WallSegment = {
        ...wall,
        id: 'wall_' + (Date.now() + 1) + '_b',
        p1: pt
      };
      return [...prev.filter(w => w.id !== wallId), seg1, seg2];
    });
    setSelectedWallId(null);
    toast.success('Wall split into 2 sections');
  }, []);

  const handleUpdateWall = useCallback((updatedWall: WallSegment) => {
    setWalls(prev => prev.map(w => w.id === updatedWall.id ? updatedWall : w));
  }, []);

  const handleAnchorUpdateWalls = useCallback((nextWalls: WallSegment[], commit?: boolean) => {
    setWalls(nextWalls);
    if (mapsDataRef.current[activeMapId]) {
      mapsDataRef.current[activeMapId].walls = nextWalls;
    }
    if (commit) {
      isSceneSavedRef.current = false;
      if (socketRef.current?.connected && activeMapIdRef.current === liveMapIdRef.current) {
        socketRef.current.emit('SYNC_STATE', { walls: nextWalls });
      }
    }
  }, [activeMapId]);

  const handleAnchorUpdateRoomAnnotations = useCallback((nextAnnotations: RoomAnnotation[], commit?: boolean) => {
    roomAnnotationsRef.current = nextAnnotations;
    setRoomAnnotations(nextAnnotations);
    if (mapsDataRef.current[activeMapId]) {
      mapsDataRef.current[activeMapId].roomAnnotations = nextAnnotations;
    }
    if (commit) {
      isSceneSavedRef.current = false;
      setSelectedRoomAnnotation(prev => prev ? (nextAnnotations.find(a => a.id === prev.id) || prev) : null);
      setSelectedZoneForSidePanel(prev => prev ? (nextAnnotations.find(a => a.id === prev.id) || prev) : null);
      if (socketRef.current?.connected && activeMapIdRef.current === liveMapIdRef.current) {
        socketRef.current.emit('SYNC_STATE', { roomAnnotations: nextAnnotations });
      }
    }
  }, [activeMapId]);

  const handleClearWalls = useCallback(() => {
    setWalls([]);
    setSelectedWallId(null);
    setWallDrawStart(null);
    toast.success('All walls and doors cleared');
  }, []);

  const handleGeneratePresetRoom = useCallback(() => {
    const dims = getMapDimensions();
    const cx = Math.round(dims.width / 2 / gridSize) * gridSize;
    const cy = Math.round(dims.height / 2 / gridSize) * gridSize;
    const rw = 8 * gridSize;
    const rh = 6 * gridSize;
    const hw = rw / 2;
    const hh = rh / 2;

    const x1 = cx - hw;
    const y1 = cy - hh;
    const x2 = cx + hw;
    const y2 = cy + hh;

    const newWalls: WallSegment[] = [
      { id: 'wall_' + Date.now() + '_1', p1: { x: x1, y: y1 }, p2: { x: x2, y: y1 }, wallType: 'normal' },
      { id: 'wall_' + Date.now() + '_2', p1: { x: x2, y: y1 }, p2: { x: x2, y: y2 }, wallType: 'normal' },
      { id: 'wall_' + Date.now() + '_3a', p1: { x: x1, y: y2 }, p2: { x: cx - gridSize, y: y2 }, wallType: 'normal' },
      { id: 'wall_' + Date.now() + '_door', p1: { x: cx - gridSize, y: y2 }, p2: { x: cx + gridSize, y: y2 }, wallType: 'door', doorState: 'closed' },
      { id: 'wall_' + Date.now() + '_3b', p1: { x: cx + gridSize, y: y2 }, p2: { x: x2, y: y2 }, wallType: 'normal' },
      { id: 'wall_' + Date.now() + '_4', p1: { x: x1, y: y2 }, p2: { x: x1, y: y1 }, wallType: 'normal' }
    ];

    setWalls(prev => [...prev, ...newWalls]);
    toast.success('Generated dungeon chamber with reinforced door');
  }, [gridSize]);

  const handleUpdateTokenVision = useCallback((tokenId: string, updates: Record<string, any>) => {
    setTokens(prev => {
      const next = prev.map(t => {
        if (t.id === tokenId) {
          const isAlly = t.category === 'ally' || !!(t as any).allyId;
          const isMonster = !isAlly && (isMonsterToken(t) || t.isMonster === true || t.category === 'monster' || t.isPlayer === false);
          if (isMonster) {
            return {
              ...t,
              isMonster: true,
              isPlayer: false,
              category: 'monster',
              visionEnabled: false,
              visionRadius: 0
            };
          }
          return {
            ...t,
            ...updates
          };
        }
        return t;
      });
      if (socketRef.current?.connected && activeMapIdRef.current === liveMapIdRef.current) {
        socketRef.current.emit('SYNC_TOKENS', next);
      }
      return next;
    });
  }, []);

  const handlePreviewTokenVision = useCallback((tokenId: string) => {
    setSelectedTokenIds((prev) => {
      const alreadyPreviewing = visionConfig.dmPreviewMode && prev[0] === tokenId;
      if (alreadyPreviewing) {
        setVisionConfig((v) => ({ ...v, dmPreviewMode: false }));
        return prev;
      }
      setVisionConfig((v) => ({ ...v, enabled: true, dmPreviewMode: true }));
      return [tokenId];
    });
  }, [visionConfig.dmPreviewMode]);

  const handleResetAllVisionOverrides = useCallback(() => {
    setTokens((prev) => {
      const next = prev.map((t) => ({
        ...t,
        lightLevelOverride: 'inherit' as const,
        visionRadiusOverride: null,
        visionCondition: 'normal' as const,
        visionScopeOverride: 'inherit' as const
      }));
      if (socketRef.current?.connected && activeMapIdRef.current === liveMapIdRef.current) {
        socketRef.current.emit('SYNC_TOKENS', next);
      }
      return next;
    });
    toast.success('Reset all per-player vision & lighting overrides to Auto');
  }, []);

  const handleDuplicateSelected = () => {
    const toDuplicate = tokens.filter(t => selectedTokenIds.includes(t.id));
    if (toDuplicate.length === 0) return;
    const newTokens: Token[] = toDuplicate.map(t => {
      const isAlly = t.category === 'ally' || !!(t as any).allyId;
      const isMonster = !isAlly && (isMonsterToken(t) || t.isMonster === true || t.category === 'monster' || t.isPlayer === false);
      return {
        ...t,
        id: Math.random().toString(36).substr(2, 9),
        name: `${t.name} (Copy)`,
        x: t.x + gridSize,
        y: t.y + gridSize,
        isPlayer: !isMonster && !isAlly,
        isMonster: isMonster,
        category: isMonster ? 'monster' : (isAlly ? 'ally' : (t.category || 'character')),
        visionEnabled: !isMonster,
        visionRadius: isMonster ? 0 : (t.visionRadius ?? 60),
        ...(t.allyId ? { allyId: t.allyId } : {})
      };
    });
    setTokens(prev => [...prev, ...newTokens]);
    setSelectedTokenIds(newTokens.map(t => t.id));
    toast.success(`Duplicated ${newTokens.length} token(s)`);
  };

  const handleStartRenameToken = (tokenId: string, currentName: string) => {
    setEditingTokenNameId(tokenId);
    setEditingTokenNameText(currentName);
  };

  const handleSaveTokenName = (tokenId?: string) => {
    const targetId = tokenId || editingTokenNameId;
    if (!targetId || targetId === 'batch') return;

    const trimmed = editingTokenNameText.trim();
    if (!trimmed) {
      setEditingTokenNameId(null);
      return;
    }

    const oldToken = tokens.find(t => t.id === targetId);
    if (!oldToken) {
      setEditingTokenNameId(null);
      return;
    }

    setTokens(prev => prev.map(t => (t.id === targetId ? { ...t, name: trimmed } : t)));

    // Synchronize combat tracker if this token or name was active
    setCombatTrackerCombatants(prev =>
      prev.map(c => (c.id === targetId || c.name === oldToken.name ? { ...c, name: trimmed } : c))
    );

    setEditingTokenNameId(null);
    toast.success(`Renamed token to "${trimmed}"`);
  };

  const handleSaveBatchTokenNames = () => {
    const trimmed = editingTokenNameText.trim();
    if (!trimmed || selectedTokenIds.length === 0) {
      setEditingTokenNameId(null);
      return;
    }

    setTokens(prev => {
      let index = 1;
      return prev.map(t => {
        if (selectedTokenIds.includes(t.id)) {
          const newName = selectedTokenIds.length > 1 ? `${trimmed} ${index++}` : trimmed;
          return { ...t, name: newName };
        }
        return t;
      });
    });

    setEditingTokenNameId(null);
    toast.success(`Renamed ${selectedTokenIds.length} token(s)`);
  };

  // Reset rename mode if the token is deselected
  useEffect(() => {
    if (editingTokenNameId && editingTokenNameId !== 'batch' && !selectedTokenIds.includes(editingTokenNameId)) {
      setEditingTokenNameId(null);
    } else if (editingTokenNameId === 'batch' && selectedTokenIds.length === 0) {
      setEditingTokenNameId(null);
    }
  }, [selectedTokenIds, editingTokenNameId]);

  // Universal Undo & Redo Handlers
  const handleUndo = useCallback(() => {
    const action = undoRedo.undo();
    if (!action) {
      toast.info('Nothing to undo');
      return;
    }
    undoRedo.setApplying(true);
    try {
      switch (action.type) {
        case 'TOKEN_MOVE': {
          const { tokenId, from } = action.payload;
          setTokens(prev => {
            const next = prev.map(t => t.id === tokenId ? { ...t, x: from.x, y: from.y } : t);
            if (mapsDataRef.current[activeMapId]) mapsDataRef.current[activeMapId].tokens = next;
            if (socketRef.current?.connected && (activeMapIdRef.current === liveMapIdRef.current)) {
              socketRef.current.emit('MOVE_TOKEN', { id: tokenId, x: from.x, y: from.y });
            }
            return next;
          });
          toast.info(`Undid: ${action.description}`);
          break;
        }
        case 'TOKEN_DELETE': {
          const restoredTokens: Token[] = action.payload.tokens || [];
          setTokens(prev => {
            const next = [...prev, ...restoredTokens];
            if (mapsDataRef.current[activeMapId]) mapsDataRef.current[activeMapId].tokens = next;
            return next;
          });
          toast.info(`Undid deletion of ${restoredTokens.length} token(s)`);
          break;
        }
        case 'TOKEN_ADD': {
          const addedToken = action.payload.token;
          if (addedToken) {
            setTokens(prev => {
              const next = prev.filter(t => t.id !== addedToken.id);
              if (mapsDataRef.current[activeMapId]) mapsDataRef.current[activeMapId].tokens = next;
              return next;
            });
            toast.info(`Undid placement of ${addedToken.name}`);
          }
          break;
        }
        case 'WALLS_CHANGE': {
          const { oldWalls } = action.payload;
          if (Array.isArray(oldWalls)) {
            setWalls(oldWalls);
            toast.info(`Undid: ${action.description}`);
          }
          break;
        }
        default:
          break;
      }
    } finally {
      undoRedo.setApplying(false);
    }
  }, [activeMapId]);

  const handleRedo = useCallback(() => {
    const action = undoRedo.redo();
    if (!action) {
      toast.info('Nothing to redo');
      return;
    }
    undoRedo.setApplying(true);
    try {
      switch (action.type) {
        case 'TOKEN_MOVE': {
          const { tokenId, to } = action.payload;
          setTokens(prev => {
            const next = prev.map(t => t.id === tokenId ? { ...t, x: to.x, y: to.y } : t);
            if (mapsDataRef.current[activeMapId]) mapsDataRef.current[activeMapId].tokens = next;
            if (socketRef.current?.connected && (activeMapIdRef.current === liveMapIdRef.current)) {
              socketRef.current.emit('MOVE_TOKEN', { id: tokenId, x: to.x, y: to.y });
            }
            return next;
          });
          toast.info(`Redid: ${action.description}`);
          break;
        }
        case 'TOKEN_DELETE': {
          const deletedTokens: Token[] = action.payload.tokens || [];
          const delIds = new Set(deletedTokens.map(t => t.id));
          setTokens(prev => {
            const next = prev.filter(t => !delIds.has(t.id));
            if (mapsDataRef.current[activeMapId]) mapsDataRef.current[activeMapId].tokens = next;
            return next;
          });
          toast.info(`Redid deletion of ${deletedTokens.length} token(s)`);
          break;
        }
        case 'TOKEN_ADD': {
          const addedToken = action.payload.token;
          if (addedToken) {
            setTokens(prev => {
              const next = [...prev, addedToken];
              if (mapsDataRef.current[activeMapId]) mapsDataRef.current[activeMapId].tokens = next;
              return next;
            });
            toast.info(`Redid placement of ${addedToken.name}`);
          }
          break;
        }
        case 'WALLS_CHANGE': {
          const { newWalls } = action.payload;
          if (Array.isArray(newWalls)) {
            setWalls(newWalls);
            toast.info(`Redid: ${action.description}`);
          }
          break;
        }
        default:
          break;
      }
    } finally {
      undoRedo.setApplying(false);
    }
  }, [activeMapId]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
        return;
      }

      // Universal Undo (Ctrl+Z / Cmd+Z) & Redo (Ctrl+Y / Ctrl+Shift+Z / Cmd+Shift+Z)
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          handleRedo();
        } else {
          handleUndo();
        }
        return;
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
        return;
      }

      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedWallId) {
          e.preventDefault();
          handleDeleteWall(selectedWallId);
        } else if (selectedTokenIds.length > 0) {
          e.preventDefault();
          handleDeleteSelected();
        }
      } else if (e.key === 'Escape') {
        if (wallDrawStart) {
          setWallDrawStart(null);
        }
        if (selectedWallId) {
          setSelectedWallId(null);
        }
        setSelectedTokenIds([]);
        setSelectionBox(null);
      } else if (selectedTokenIds.length > 0 && (e.key === '[' || e.key === ']')) {
        e.preventDefault();
        handleUpdateSelectedFlight({ deltaElevation: e.key === ']' ? 5 : -5 });
      } else if (selectedTokenIds.length > 0 && e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
        e.preventDefault();
        handleUpdateSelectedFlight({ deltaElevation: e.key === 'ArrowUp' ? 5 : -5 });
      } else if (selectedTokenIds.length > 0 && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
        e.preventDefault();
        let dx = 0;
        let dy = 0;
        if (e.key === 'ArrowUp') dy = -1;
        if (e.key === 'ArrowDown') dy = 1;
        if (e.key === 'ArrowLeft') dx = -1;
        if (e.key === 'ArrowRight') dx = 1;
        handleNudgeSelected(dx, dy);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedTokenIds, gridSize, tokens, selectedWallId, wallDrawStart, handleDeleteWall, handleDeleteSelected, handleUpdateSelectedFlight]);

  // Spacebar hold-to-pan handler
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable ||
          (typeof target.closest === 'function' && target.closest('input, textarea, select, [contenteditable="true"]')))
      ) {
        return;
      }

      if (e.code === 'Space' || e.key === ' ') {
        e.preventDefault();
        if (!spacePanActiveRef.current) {
          spacePanActiveRef.current = true;
          setIsSpacePressed(true);
          if (stageRef.current) {
            stageRef.current.container().style.cursor = 'grab';
          }
        }
      } else if (e.key === 'Shift') {
        if (!shiftPanActiveRef.current) {
          shiftPanActiveRef.current = true;
          setIsShiftPressed(true);
          if (stageRef.current) {
            stageRef.current.container().style.cursor = 'grab';
          }
        }
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.key === ' ') {
        if (spacePanActiveRef.current) {
          spacePanActiveRef.current = false;
          setIsSpacePressed(false);
          if (stageRef.current) {
            stageRef.current.container().style.cursor = tool === 'spell_aim' ? 'crosshair' : 'default';
          }
        }
      } else if (e.key === 'Shift') {
        if (shiftPanActiveRef.current) {
          shiftPanActiveRef.current = false;
          setIsShiftPressed(false);
          if (stageRef.current) {
            stageRef.current.container().style.cursor = tool === 'spell_aim' ? 'crosshair' : 'default';
          }
        }
      }
    };

    const handleBlur = () => {
      if (spacePanActiveRef.current) {
        spacePanActiveRef.current = false;
        setIsSpacePressed(false);
      }
      if (shiftPanActiveRef.current) {
        shiftPanActiveRef.current = false;
        setIsShiftPressed(false);
      }
      if (stageRef.current) {
        stageRef.current.container().style.cursor = tool === 'spell_aim' ? 'crosshair' : 'default';
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
    };
  }, [tool]);

  // Keep stage container cursor in sync with tool and spacebar or shift hold
  useEffect(() => {
    if (stageRef.current) {
      const container = stageRef.current.container();
      if (container) {
        if (isSpacePressed || isShiftPanActive) {
          container.style.cursor = 'grab';
        } else if (tool === 'spell_aim' || tool === 'grid_calibrate') {
          container.style.cursor = 'crosshair';
        } else {
          container.style.cursor = 'default';
        }
      }
    }
  }, [isSpacePressed, isShiftPanActive, tool]);

  const resetFog = () => {
    const nextResetKey = fogResetKey + 1;
    setReveals([]);
    setPolygonReveals([]);
    setCurrentPolygonPoints([]);
    setIsFogVisible(true);
    setFogResetKey(nextResetKey);

    if (mapsDataRef.current[activeMapId]) {
      mapsDataRef.current[activeMapId].reveals = [];
      mapsDataRef.current[activeMapId].polygonReveals = [];
      mapsDataRef.current[activeMapId].isFogVisible = true;
      mapsDataRef.current[activeMapId].fogResetKey = nextResetKey;
    }

    if (socketRef.current?.connected && (activeMapIdRef.current === liveMapIdRef.current)) {
      socketRef.current.emit('SYNC_STATE', {
        reveals: [],
        polygonReveals: [],
        isFogVisible: true,
        fogResetKey: nextResetKey
      });
    }

    toast.success('Fog of War reset to default (all reveals erased)');
  };

  const handleWheel = (e: any) => {
    e.evt.preventDefault();
    
    const scaleBy = 1.1;
    const stage = stageRef.current;
    if (!stage) return;
    const oldScale = stage.scaleX();

    const pointer = stage.getPointerPosition();
    if (!pointer) return;

    const mousePointTo = {
      x: (pointer.x - stage.x()) / oldScale,
      y: (pointer.y - stage.y()) / oldScale,
    };

    const newScale = e.evt.deltaY < 0 ? oldScale * scaleBy : oldScale / scaleBy;
    const clampedScale = Math.max(0.05, Math.min(newScale, 15));
    const newPos = {
      x: pointer.x - mousePointTo.x * clampedScale,
      y: pointer.y - mousePointTo.y * clampedScale,
    };

    stagePosRef.current = newPos;
    stageScaleRef.current = clampedScale;

    // Direct GPU canvas transform for instant, fluid response
    stage.scale({ x: clampedScale, y: clampedScale });
    stage.position(newPos);
    stage.batchDraw();

    const fx = document.getElementById('main-animated-fx-overlay');
    if (fx) {
      const { width: mapW, height: mapH } = mapDimensions;
      fx.style.left = `${newPos.x}px`;
      fx.style.top = `${newPos.y}px`;
      fx.style.width = `${mapW * clampedScale}px`;
      fx.style.height = `${mapH * clampedScale}px`;
    }

    const fxWorld = document.getElementById('mistwalker-dom-effects-overlay-world');
    if (fxWorld) {
      fxWorld.style.transform = `translate3d(${newPos.x}px, ${newPos.y}px, 0) scale(${clampedScale})`;
    }

    pendingWheelStateRef.current = { scale: clampedScale, pos: newPos };
    if (wheelRafIdRef.current !== null) {
      window.clearTimeout(wheelRafIdRef.current);
    }
    wheelRafIdRef.current = window.setTimeout(() => {
      wheelRafIdRef.current = null;
      if (pendingWheelStateRef.current) {
        const { scale, pos } = pendingWheelStateRef.current;
        pendingWheelStateRef.current = null;
        setStageScale(scale);
        setStagePos(pos);
      }
    }, 120);
  };



  const handleMapSwitch = (newMapId: 'DM1' | 'DM2' | 'DM3') => {
    if (activeMapId === newMapId) {
      if (!imageFile && mapsDataRef.current[activeMapId]?.imageFile) {
        handleResumeActiveMap();
      }
      return;
    }

    // Prevent any initial auto-restoration from interfering with switching to empty slots
    hasRestoredInitialSessionRef.current = true;
    isSwitchingMapSlotRef.current = true;
    lastSlotSwitchTimeRef.current = Date.now();

    // Save current active map layer
    mapsDataRef.current[activeMapId] = {
      imageFile,
      mapType,
      videoSize,
      mapRotation,
      stageScale,
      stagePos,
      reveals,
      polygonReveals,
      isFogVisible,
      tokens,
      gridVisible,
      gridOpacity,
      gridSize,
      gridOffsetX,
      gridOffsetY,
      boardAnimatedFeatures,
      boardAnimatedEnabled,
      boardWeatherEffect,
      walls,
      visionConfig,
      roomAnnotations,
      scene3d,
      activeSceneInfo,
      activeDmNotes
    };

    // Reset in-progress drawing & transient selection states so they do not bleed into the other slot
    setCurrentZonePolygonPoints([]);
    setWallDrawStart(null);
    setSelectedWallId(null);
    setSelectedZoneForSidePanel(null);
    setIsZoneEditorOpen(false);
    setIsZoneSidePanelOpen(false);
    setMeasureStart(null);
    setMeasureEnd(null);
    setSelectedTokenIds([]);

    // Load new map layer
    const next = mapsDataRef.current[newMapId];
    if (next) {
      setImageFile(next.imageFile);
      setMapType(next.mapType || 'image');
      setVideoSize(next.videoSize || { width: 0, height: 0 });
      setMapRotation(next.mapRotation || 0);
      setStageScale(next.stageScale || 1);
      setStagePos(next.stagePos || { x: 0, y: 0 });
      setReveals(next.reveals || []);
      setPolygonReveals(next.polygonReveals || []);
      setIsFogVisible(next.isFogVisible !== undefined ? next.isFogVisible : true);
      setTokens(next.tokens || []);
      setGridVisible(next.gridVisible !== undefined ? next.gridVisible : true);
      setGridOpacity(next.gridOpacity !== undefined ? next.gridOpacity : 0.3);
      setGridSize(next.gridSize || 50);
      setGridOffsetX(next.gridOffsetX || 0);
      setGridOffsetY(next.gridOffsetY || 0);
      setBoardAnimatedFeatures(next.boardAnimatedFeatures || []);
      setBoardAnimatedEnabled(next.boardAnimatedEnabled !== undefined ? next.boardAnimatedEnabled : true);
      setBoardWeatherEffect(next.boardWeatherEffect || 'none');
      setWalls(next.walls || []);
      setRoomAnnotations(next.roomAnnotations || []);
      setScene3d(next.scene3d);
      if (next.visionConfig) setVisionConfig(next.visionConfig);
      setActiveSceneInfo(next.activeSceneInfo || null);
      setActiveDmNotes(next.activeDmNotes || '');
    } else {
      // Empty map - completely blank layer, guarantee no walls, no polygon rooms, no tokens
      setImageFile(null);
      setMapType('image');
      setVideoSize({ width: 0, height: 0 });
      setMapRotation(0);
      setStageScale(1);
      setStagePos({ x: 0, y: 0 });
      setReveals([]);
      setPolygonReveals([]);
      setIsFogVisible(true);
      setTokens([]);
      setBoardAnimatedFeatures([]);
      setBoardAnimatedEnabled(true);
      setBoardWeatherEffect('none');
      setWalls([]);
      setRoomAnnotations([]);
      setScene3d(undefined);
      setActiveSceneInfo(null);
      setActiveDmNotes('');
      setVisionConfig({
        enabled: true,
        explorationMemory: true,
        darknessOpacity: 1.0,
        dimVisionOpacity: 0.5,
        ambientLight: false,
        dmPreviewMode: false
      });
    }

    setActiveMapId(newMapId);
    activeMapIdRef.current = newMapId;
    setActiveMenu(null);

    setTimeout(() => {
      isSwitchingMapSlotRef.current = false;
    }, 800);

    const isLive = newMapId === liveMapIdRef.current;
    toast.info(`Switched to slot ${newMapId}${next ? '' : ' (Blank layer)'}${isLive ? ' [Live on Players]' : ' [Private DM Prep]'}`);
  };

  const handleClearMapSlot = (slotId?: 'DM1' | 'DM2' | 'DM3') => {
    const targetSlot = slotId || activeMapId;
    mapsDataRef.current[targetSlot] = null;
    if (targetSlot === activeMapId) {
      setImageFile(null);
      setMapType('image');
      setVideoSize({ width: 0, height: 0 });
      setMapRotation(0);
      setStageScale(1);
      setStagePos({ x: 0, y: 0 });
      setReveals([]);
      setPolygonReveals([]);
      setIsFogVisible(true);
      setTokens([]);
      setBoardAnimatedFeatures([]);
      setBoardAnimatedEnabled(true);
      setBoardWeatherEffect('none');
      setWalls([]);
      setRoomAnnotations([]);
      setCurrentZonePolygonPoints([]);
      setWallDrawStart(null);
      setSelectedWallId(null);
      setSelectedZoneForSidePanel(null);
      setIsZoneEditorOpen(false);
      setIsZoneSidePanelOpen(false);
      setActiveSceneInfo(null);
      setActiveDmNotes('');
      setMeasureStart(null);
      setMeasureEnd(null);
      setSelectedTokenIds([]);
      setUnsavedSceneBackup(null);
      setUnsavedSceneBackupWasCrash(false);
      try {
        localStorage.removeItem('mistwalker_dm_state_backup_v1');
        localStorage.removeItem('mistwalker_crash_detected');
      } catch {}
    }
    toast.info(`Slot ${targetSlot} reset to blank`);
  };

  const handleReturnHome = useCallback(() => {
    // If a battlemap is active, save its full state into active slot cache so DM can resume anytime
    if (imageFile) {
      mapsDataRef.current[activeMapId] = {
        imageFile,
        mapType,
        videoSize,
        mapRotation,
        stageScale,
        stagePos,
        reveals,
        polygonReveals,
        isFogVisible,
        tokens,
        gridVisible,
        gridOpacity,
        gridSize,
        gridOffsetX,
        gridOffsetY,
        boardAnimatedFeatures,
        boardAnimatedEnabled,
        boardWeatherEffect,
        walls,
        visionConfig,
        roomAnnotations,
        activeSceneInfo,
        activeDmNotes
      };
    }

    // Reset transient interaction and drawing states
    setCurrentZonePolygonPoints([]);
    setWallDrawStart(null);
    setSelectedWallId(null);
    setSelectedZoneForSidePanel(null);
    setIsZoneEditorOpen(false);
    setIsZoneSidePanelOpen(false);
    setMeasureStart(null);
    setMeasureEnd(null);
    setSelectedTokenIds([]);
    setActiveEquippedAsset(null);
    setAimOrigin(null);
    setAimCurrent(null);
    setActiveMenu(null);
    setTool('select');

    // Return to Home Hub screen
    setImageFile(null);
    toast.info('Returned to MistWalker Home Hub');
  }, [
    imageFile,
    activeMapId,
    mapType,
    videoSize,
    mapRotation,
    stageScale,
    stagePos,
    reveals,
    polygonReveals,
    isFogVisible,
    tokens,
    gridVisible,
    gridOpacity,
    gridSize,
    gridOffsetX,
    gridOffsetY,
    boardAnimatedFeatures,
    boardAnimatedEnabled,
    boardWeatherEffect,
    walls,
    visionConfig,
    roomAnnotations,
    activeSceneInfo,
    activeDmNotes,
    setActiveMenu,
    setTool
  ]);

  const handleResumeActiveMap = useCallback(() => {
    const saved = mapsDataRef.current[activeMapId];
    if (saved && saved.imageFile) {
      setImageFile(saved.imageFile);
      setMapType(saved.mapType || 'image');
      setVideoSize(saved.videoSize || { width: 0, height: 0 });
      setMapRotation(saved.mapRotation || 0);
      setStageScale(saved.stageScale || 1);
      setStagePos(saved.stagePos || { x: 0, y: 0 });
      setReveals(saved.reveals || []);
      setPolygonReveals(saved.polygonReveals || []);
      setIsFogVisible(saved.isFogVisible !== undefined ? saved.isFogVisible : true);
      setTokens(saved.tokens || []);
      setGridVisible(saved.gridVisible !== undefined ? saved.gridVisible : true);
      setGridOpacity(saved.gridOpacity !== undefined ? saved.gridOpacity : 0.3);
      setGridSize(saved.gridSize || 50);
      setGridOffsetX(saved.gridOffsetX || 0);
      setGridOffsetY(saved.gridOffsetY || 0);
      setBoardAnimatedFeatures(saved.boardAnimatedFeatures || []);
      setBoardAnimatedEnabled(saved.boardAnimatedEnabled !== undefined ? saved.boardAnimatedEnabled : true);
      setBoardWeatherEffect(saved.boardWeatherEffect || 'none');
      setWalls(saved.walls || []);
      setRoomAnnotations(saved.roomAnnotations || []);
      if (saved.visionConfig) setVisionConfig(saved.visionConfig);
      setActiveSceneInfo(saved.activeSceneInfo || null);
      setActiveDmNotes(saved.activeDmNotes || '');
      toast.success(`Resumed Battlemap (${activeMapId})`);
    }
  }, [activeMapId]);

  const handleLoreChatSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loreChatInput.trim() || isLoreChatting) return;

    const userMessage = loreChatInput;
    setLoreChatInput('');
    setLoreError(null);
    setIsLoreChatting(true);

    const newHistory: typeof loreHistory = [
      ...loreHistory,
      { role: 'user', parts: [{ text: userMessage }] }
    ];
    setLoreHistory(newHistory);

    try {
      const hasKey = await (window as any).aistudio?.hasSelectedApiKey?.();
      if (!hasKey && (window as any).aistudio?.openSelectKey) {
        await (window as any).aistudio.openSelectKey();
      }

      // Convert format for RAG
      const historyForApi = loreHistory.map(h => ({
        role: h.role,
        parts: h.parts
      }));

      const modelResponse = await chatWithLore(historyForApi, userMessage, loreSources);
      
      setLoreHistory([
        ...newHistory,
        { role: 'model', parts: [{ text: modelResponse }] }
      ]);
    } catch (err: any) {
      console.error(err);
      if (err?.message?.includes("Requested entity was not found") || err?.message?.includes("API key not valid") || err?.status === 401 || err?.status === 403) {
         setLoreError("Gemini API Key missing or invalid. Please connect your key using the 'API' button in the toolbar.");
         await (window as any).aistudio?.openSelectKey?.();
      } else {
         setLoreError(err.message || 'Failed to process lore query.');
      }
    } finally {
      setIsLoreChatting(false);
    }
  };

  const handleAddTextLore = () => {
    if (!newLoreTitle.trim() || !newLoreText.trim()) return;
    setLoreSources([
      ...loreSources,
      {
        id: Math.random().toString(36).substring(7),
        name: newLoreTitle,
        type: 'text',
        content: newLoreText
      }
    ]);
    setNewLoreTitle('');
    setNewLoreText('');
  };

  const handleAddPdfLore = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.type !== 'application/pdf') {
       toast.error("Only PDF files are supported.");
       return;
    }
    
    // File size check (e.g., max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      toast.error("PDF file is too large. Max 10MB allowed.");
      return;
    }

    try {
      const asset = await uploadAndRegisterAsset(file, 'pdf');
      setLoreSources(prev => [
        ...prev,
        {
          id: asset.assetId,
          name: asset.name,
          type: 'pdf',
          content: asset.url
        }
      ]);
      toast.success(`Lore PDF "${asset.name}" saved to Firebase`);
    } catch (err) {
      console.warn("Upload to Firebase storage failed, using local reader:", err);
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result && typeof event.target.result === 'string') {
          setLoreSources(prev => [
            ...prev,
            {
              id: Math.random().toString(36).substring(7),
              name: file.name,
              type: 'pdf',
              content: event.target?.result as string
            }
          ]);
        }
      };
      reader.readAsDataURL(file);
    }
    e.target.value = '';
  };

  const handleAutoDMSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!autoDMChatInput.trim() || isAutoDMThinking) return;

    const userMsg = autoDMChatInput;
    setAutoDMChatInput('');
    setIsAutoDMThinking(true);

    const newHistory: typeof autoDMHistory = [
      ...autoDMHistory,
      { role: 'user', text: userMsg }
    ];
    setAutoDMHistory(newHistory);

    try {
      const hasKey = await (window as any).aistudio?.hasSelectedApiKey?.();
      if (!hasKey && (window as any).aistudio?.openSelectKey) {
        await (window as any).aistudio.openSelectKey();
      }

      const mapStateText = `Tokens:\n${tokens.map(t => `- ${t.name} (ID: ${t.id}) at X:${Math.round(t.x)}, Y:${Math.round(t.y)}`).join('\n')}\nGrid Size: ${gridSize}px`;

      const historyForApi = newHistory.map(h => ({
        role: h.role,
        parts: [{ text: h.text }]
      }));

      const { text, functionCalls } = await chatWithAutoDM(historyForApi, mapStateText);

      // Rules Check Layer ("The Ref")
      if (useRulesEngine && functionCalls.length > 0) {
        const actionDesc = functionCalls.map(c => `${c.name}(${JSON.stringify(c.args)})`).join(', ');
        const ruleCheck = await checkActionRules(actionDesc, turnState);
        if (!ruleCheck.allowed) {
          setRulesViolations(prev => [...prev, ruleCheck.reason]);
          setIsAutoDMThinking(false);
          setAutoDMHistory([
            ...newHistory,
            { role: 'model', text: `⚠️ RULES VIOLATION: ${ruleCheck.reason}\n\nI must adjust my actions...` }
          ]);
          return;
        }
      }

      // Execute Functions
      for (const call of functionCalls) {
        if (call.name === 'move_token') {
          setTokens(prev => prev.map(t => t.id === call.args.id ? { ...t, x: call.args.x, y: call.args.y } : t));
        } else if (call.name === 'update_hp') {
           console.log(`HP Update: ${call.args.id} changed by ${call.args.hpDelta}`);
        } else if (call.name === 'set_atmosphere') {
          setAtmosphere(prev => ({
            ...prev,
            lighting: call.args.lighting || prev.lighting,
            brightness: call.args.brightness || prev.brightness,
            ambientSound: call.args.ambientSound || prev.ambientSound,
            isRaining: call.args.isRaining ?? prev.isRaining,
            isFoggy: call.args.isFoggy ?? prev.isFoggy
          }));
        } else if (call.name === 'speak_as') {
          const speaker = tokens.find(t => t.id === call.args.id);
          const voiceName = speaker?.voice || 'Kore';
          playTTS(call.args.text, voiceName);
        }
      }

      setAutoDMHistory([
        ...newHistory,
        { role: 'model', text: text || `Auto-DM performed ${functionCalls.length} actions.` }
      ]);
      
      if (text) {
         // Default narration voice
         playTTS(text, 'Kore');
      }

    } catch(err: any) {
      console.error("Auto DM Error", err);
      setAutoDMHistory([
        ...newHistory,
        { role: 'model', text: `[Error: ${err.message}]` }
      ]);
    } finally {
      setIsAutoDMThinking(false);
    }
  };

  const playTTS = async (text: string, voiceName?: string) => {
    if (isPlayingAudio) {
      audioNarration.stop();
      return;
    }
    try {
      const audioUrl = await audioNarration.play({
        text,
        voiceId: voiceName || selectedAIVoice,
      });
      if (audioUrl) {
        setLastAudioUrl(audioUrl);
        socketRef.current?.emit('SYNC_AUDIO', {
          url: audioUrl,
          label: 'AI Narrator'
        });
      }
    } catch (err) {
      console.error("TTS Error:", err);
      toast.error("Failed to generate narration audio.");
    }
  };

  const zoomIn = () => {
    setStageScale(s => s * 1.2);
  };

  const zoomOut = () => {
    setStageScale(s => s / 1.2);
  };

  const handleToolMenuToggle = (newTool: string, e: React.MouseEvent) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setMenuAnchor({ top: rect.top, bottom: window.innerHeight - rect.bottom });
    if (tool === 'reveal' && newTool === 'reveal') {
      setTool('polygon_reveal'); 
    } else if (tool === 'polygon_reveal' && newTool === 'reveal') {
      setTool('reveal');
    } else {
      setTool(newTool as any);
    }
  };

  const handleMenuClick = (menu: 'instant' | 'persistent' | 'aura' | 'tokens' | 'conditions' | 'combat' | 'dice' | 'music' | 'grid', e: React.MouseEvent) => {
    if (activeMenu === menu) {
      setActiveMenu(null);
    } else {
      const rect = e.currentTarget.getBoundingClientRect();
      setMenuAnchor({ top: rect.top, bottom: window.innerHeight - rect.bottom });
      setActiveMenu(menu);
    }
  };

  return (
    <>
    <Toaster theme="dark" position="bottom-right" richColors />
    <div className="flex flex-col h-[100dvh] bg-[#0d0d0e] text-zinc-100 font-sans overflow-hidden relative">
      <div className="absolute inset-0 opacity-20 pointer-events-none" style={{ backgroundImage: 'radial-gradient(circle at center, rgba(255,100,0,0.1) 0%, transparent 70%)' }}></div>

      {/* Main Content */}
      <main className={`flex-1 flex relative overflow-hidden bg-[#09090b] ${isShaking ? 'animate-shake' : ''}`} ref={containerRef}>
        {/* Critical Hit Impact Flash Overlay */}
        {isShaking && (
          <div className="absolute inset-0 pointer-events-none z-[999] animate-crit-flash bg-red-600/30" />
        )}
        {/* Main Screen Fantasy Wallpaper / Scene Backdrop Background */}
        <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden select-none">
          <img
            src={imageFile ? sceneBackdropImage : homeBackgroundImage}
            alt={imageFile ? "MistWalker Scene Backdrop" : "MistWalker Campaign Wallpaper"}
            className={`w-full h-full object-cover object-center transition-all duration-700 ${
              imageFile
                ? 'filter brightness-[0.75] contrast-[1.1] opacity-85'
                : 'filter brightness-[0.88] contrast-[1.05]'
            }`}
          />
          {imageFile ? (
            <>
              {/* Subtle ambient mist vignette for scene backdrop so map and tokens stand out */}
              <div className="absolute inset-0 bg-black/35" />
              <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_20%,rgba(9,9,11,0.65)_100%)]" />
            </>
          ) : (
            <>
              {/* Dark Overlay with Transparency - balanced midpoint */}
              <div className="absolute inset-0 bg-zinc-950/58" />
              <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/80 via-zinc-950/25 to-zinc-950/65" />
              <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_20%,rgba(9,9,11,0.62)_100%)]" />
            </>
          )}
        </div>
        {/* Consolidated Left-Hand Menu */}
        <LeftSidebar
          isPlayerView={false}
          onReturnHome={handleReturnHome}
          isAtHome={!imageFile}
          onPromptRollInitiative={handlePromptRollInitiative}
          onOpenCriticalHitsModal={() => setShowCriticalHitsModal(true)}
          onUndo={handleUndo}
          onRedo={handleRedo}
          canUndo={canUndoState}
          canRedo={canRedoState}
          activeMapId={activeMapId}
          liveMapId={liveMapId}
          onForceSync={handleForceSyncToPlayers}
          activeEquippedAsset={activeEquippedAsset}
          onEquipAsset={handleEquipAsset}
          onQuickPlaceAsset={handleQuickPlaceAsset}
          onClearEffects={handleClearEffects}
          onDispelEffect={handleDispelEffect}
          activeEffects={effects}
          handleMapSwitch={handleMapSwitch}
          onClearMapSlot={handleClearMapSlot}
          handleFileUpload={handleFileUpload}
          onRelinkMap={() => relinkMapFileInputRef.current?.click()}
          showCombatTracker={showCombatTracker}
          setShowCombatTracker={setShowCombatTracker}
          autoApplyMonsterDamage={autoApplyMonsterDamage}
          onToggleAutoApplyMonsterDamage={handleToggleAutoApplyMonsterDamage}
          triggerShake={triggerShake}
          isFogVisible={isFogVisible}
          setIsFogVisible={setIsFogVisible}
          resetFog={resetFog}
          gridVisible={gridVisible}
          setGridVisible={setGridVisible}
          gridOpacity={gridOpacity}
          setGridOpacity={setGridOpacity}
          gridSize={gridSize}
          setGridSize={setGridSize}
          gridOffsetX={gridOffsetX}
          setGridOffsetX={setGridOffsetX}
          gridOffsetY={gridOffsetY}
          setGridOffsetY={setGridOffsetY}
          calibrateSquareRatio={calibrateSquareRatio}
          setCalibrateSquareRatio={setCalibrateSquareRatio}
          sidebarMode={sidebarMode}
          setSidebarMode={setSidebarMode}
          tool={tool}
          setTool={setTool}
          brushSize={brushSize}
          setBrushSize={setBrushSize}
          setCurrentPolygonPoints={setCurrentPolygonPoints}
          measureType={measureType}
          setMeasureType={setMeasureType}
          activeMenu={activeMenu}
          setActiveMenu={setActiveMenu}
          menuAnchor={menuAnchor}
          handleToolMenuToggle={handleToolMenuToggle}
          handleMenuClick={handleMenuClick}
          tokens={tokens}
          setTokens={setTokens}
          customTokens={customTokens}
          setCustomTokens={setCustomTokens}
          handleTokenUpload={handleTokenUpload}
          selectedUploadSize={selectedUploadSize}
          setSelectedUploadSize={setSelectedUploadSize}
          tokenFileInputRef={tokenFileInputRef}
          stagePos={stagePos}
          stageScale={stageScale}
          auraColor={auraColor}
          setAuraColor={setAuraColor}
          dicePool={dicePool}
          addDiceToPool={addDiceToPool}
          clearDicePool={clearDicePool}
          rollDicePool={rollDicePool}
          diceHistory={diceHistory}
          setShowCinematicMapGenerator={setShowCinematicMapGenerator}
          onOpenApiKeyModal={() => {
            setSettingsInitialTab('ai');
            setShowSettingsModal(true);
          }}
          onOpenSettings={(tab) => {
            if (tab) setSettingsInitialTab(tab);
            setShowSettingsModal(true);
          }}
          hasApiKey={hasApiKey}
          showDndChatbot={showDndChatbot}
          setShowDndChatbot={setShowDndChatbot}
          selectedAIVoice={selectedAIVoice}
          setSelectedAIVoice={setSelectedAIVoice}
          aiVoicePrompt={aiVoicePrompt}
          setAIVoicePrompt={setAIVoicePrompt}
          aiVoiceScript={aiVoiceScript}
          setAIVoiceScript={setAIVoiceScript}
          handleGenerateAIScript={handleGenerateAIScript}
          handleSpeakAIVoice={handleSpeakAIVoice}
          isGeneratingScript={isGeneratingScript}
          isPlayingAudio={isPlayingAudio}
          zoomIn={zoomIn}
          zoomOut={zoomOut}
          availableTokens={AVAILABLE_TOKENS}
          conditions={CONDITIONS}
          voices={VOICES}
          onOpenCampaignBuilder={() => setShowCampaignBuilder(true)}
          onOpenSaveCampaign={() => setShowSaveToCampaignModal(true)}
          onOpenLoadCampaign={() => setShowLoadCampaignModal(true)}
          onOpenMonsterCompendium={handleOpenMonsterCompendium}
          onOpenCharacterCompendium={handleOpenCharacterCompendium}
          onOpenAlliesCompendium={handleOpenAlliesCompendium}
          onOpenDdbSync={() => setShowDdbModal(true)}
          compendiumMonsters={compendiumMonsters}
          compendiumCharacters={compendiumCharacters}
          compendiumAllies={compendiumAllies}
          selectedTokenIds={selectedTokenIds}
          activeSceneInfo={activeSceneInfo}
          onQuickSave={handleQuickSaveScene}
          isQuickSaving={isQuickSaving}
          uploadedMaps={uploadedMaps}
          onSelectUploadedMap={handleSelectUploadedMap}
          onSelectPresetMap={handleSelectPresetMap}
          onDeleteUploadedAsset={handleDeleteUploadedAsset}
          onDeleteCustomToken={handleDeleteCustomToken}
          isReadingFile={isReadingFile}
          isUploadingToken={isUploadingToken}
          boardAnimatedFeatures={boardAnimatedFeatures}
          setBoardAnimatedFeatures={setBoardAnimatedFeatures}
          boardAnimatedEnabled={boardAnimatedEnabled}
          setBoardAnimatedEnabled={setBoardAnimatedEnabled}
          boardWeatherEffect={boardWeatherEffect}
          setBoardWeatherEffect={setBoardWeatherEffect}
          boardPlacingAnimatedType={boardPlacingAnimatedType}
          setBoardPlacingAnimatedType={setBoardPlacingAnimatedType}
          showBoardAnimatedControls={showBoardAnimatedControls}
          setShowBoardAnimatedControls={setShowBoardAnimatedControls}
          getMapDimensions={getMapDimensions}
          onDuplicateFeature={handleDuplicateFeature}
          onStartStampingFeature={handleStartStampingFeature}
          walls={walls}
          setWalls={setWalls}
          selectedWallId={selectedWallId}
          setSelectedWallId={setSelectedWallId}
          activeWallType={activeWallType}
          setActiveWallType={setActiveWallType}
          activeDoorState={activeDoorState}
          setActiveDoorState={setActiveDoorState}
          snapToGridWalls={snapToGridWalls}
          setSnapToGridWalls={setSnapToGridWalls}
          visionConfig={visionConfig}
          setVisionConfig={setVisionConfig}
          onGeneratePresetRoom={handleGeneratePresetRoom}
          onClearWalls={handleClearWalls}
          onDeleteWall={handleDeleteWall}
          onSplitWall={handleSplitWall}
          onUpdateTokenVision={handleUpdateTokenVision}
          onPreviewTokenVision={handlePreviewTokenVision}
          onResetAllVisionOverrides={handleResetAllVisionOverrides}
          mapDimensions={mapDimensions}
          campaignMode={campaignMode}
          setCampaignMode={handleModeChange}
          roomAnnotations={roomAnnotations}
          onOpenZoneDetails={(anno) => {
            if (isDescriptiveBadge(anno)) {
              setEditingLabelAnnotation(anno);
              setPendingLabelPosition(null);
              setIsLabelEditorOpen(true);
              return;
            }
            setSelectedZoneForSidePanel(anno);
            setIsZoneSidePanelOpen(true);
          }}
          onDeleteZoneAnnotation={handleDeleteZone}
          onHoverZone={setHoveredZoneId}
          currentMapImage={imageFile}
          onExportUniversalVtt={handleExportUniversalVtt}
          onImportUniversalVtt={handleUniversalVttImport}
          onLoadParsedCommunityMap={handleLoadParsedCommunityMap}
          onOpenBugReport={() => setIsBugReportModalOpen(true)}
          onOpenBugManager={() => setIsBugManagerModalOpen(true)}
          onOpenHandoutsJournal={() => {
            setShowHandoutsJournalModal(true);
            clearUnreadHandouts();
          }}
          hasUnreadHandouts={hasUnreadHandouts}
          onOpenAudioMixer={() => setShowAudioMixerModal(true)}
          activeAudioLoopCount={activeAudioLoopCount}
          onStartTutorialTrack={handleStartTutorialTrack}
          completedTutorialTracks={completedTutorialTracks}
          onResetTutorialProgress={handleResetTutorialProgress}
        />

        {/* Active Room Polygon Redraw Floating HUD Banner */}
        {redrawingRoomZone && (
          <div
            id="redraw-room-polygon-hud"
            className="absolute top-16 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-2xl bg-zinc-950/95 border border-amber-500/60 shadow-2xl shadow-amber-950/50 backdrop-blur-md flex items-center gap-3 animate-in fade-in slide-in-from-top-2"
          >
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse" />
              <div className="flex flex-col">
                <span className="text-xs font-mono font-bold text-amber-300">
                  Redrawing Polygon: {redrawingRoomZone.label || redrawingRoomZone.roomNumber || 'Room Zone'}
                </span>
                <span className="text-[10px] font-mono text-zinc-400">
                  {currentZonePolygonPoints.length > 0
                    ? `${currentZonePolygonPoints.length / 2} points placed — click start point or double-click to finish`
                    : 'Click on the battlemap to place polygon vertices around the room'}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-1.5 pl-2 border-l border-zinc-800">
              {currentZonePolygonPoints.length >= 6 && (
                <button
                  type="button"
                  onClick={() => handleCompleteZonePolygon(currentZonePolygonPoints)}
                  className="px-3 py-1 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-mono text-xs font-bold transition-all cursor-pointer shadow"
                >
                  Finish ({currentZonePolygonPoints.length / 2} pts)
                </button>
              )}
              {currentZonePolygonPoints.length > 0 && (
                <button
                  type="button"
                  onClick={() => setCurrentZonePolygonPoints([])}
                  className="px-2.5 py-1 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-mono text-xs transition-all cursor-pointer"
                >
                  Reset Points
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  const prevRoom = redrawingRoomZone;
                  setRedrawingRoomZone(null);
                  setCurrentZonePolygonPoints([]);
                  setTool('select');
                  setSelectedRoomAnnotation(prevRoom);
                  setSelectedZoneForSidePanel(prevRoom);
                  setIsRoomDrawerOpen(true);
                  toast.info('Room polygon redraw cancelled');
                }}
                className="px-2.5 py-1 rounded-xl bg-rose-950/60 hover:bg-rose-900/80 text-rose-300 border border-rose-800/50 font-mono text-xs font-bold transition-all cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* Floating Wall & Creator Toolbar (shown when in creator mode or wall/zone tool active) */}
        {false && (tool === 'wall' || tool === 'zone' || tool === 'hotspot' || campaignMode === 'creator') && (
          <div className="absolute top-16 right-4 z-40 max-w-sm">
            <WallEditorToolbar
              tool={tool}
              setTool={setTool}
              walls={walls}
              selectedWallId={selectedWallId}
              onSelectWall={(id) => setSelectedWallId(id)}
              onDeleteWall={(id) => handleDeleteWall(id)}
              onClearWalls={handleClearWalls}
              activeWallType={activeWallType}
              setActiveWallType={setActiveWallType}
              activeDoorState={activeDoorState}
              setActiveDoorState={setActiveDoorState}
              snapToGrid={snapToGridWalls}
              setSnapToGrid={setSnapToGridWalls}
              visionConfig={visionConfig}
              setVisionConfig={setVisionConfig}
              onGenerateRoomWalls={handleGeneratePresetRoom}
              selectedToken={tokens.find(t => selectedTokenIds.includes(t.id)) || null}
              onUpdateTokenVision={handleUpdateTokenVision}
          onPreviewTokenVision={handlePreviewTokenVision}
          onResetAllVisionOverrides={handleResetAllVisionOverrides}
          mapDimensions={mapDimensions}
              campaignMode={campaignMode}
              onModeChange={handleModeChange}
              currentZonePolygonPoints={currentZonePolygonPoints}
              onCompleteZonePolygon={() => handleCompleteZonePolygon(currentZonePolygonPoints)}
              onCancelZonePolygon={() => {
                setCurrentZonePolygonPoints([]);
                toast.info('Room polygon drawing cancelled');
              }}
              roomAnnotations={roomAnnotations}
              onOpenZoneDetails={(anno) => {
                setSelectedZoneForSidePanel(anno);
                setIsZoneSidePanelOpen(true);
              }}
              onOpenZoneSidePanel={() => setIsZoneSidePanelOpen(true)}
            />
          </div>
        )}

        {isReadingFile && (
          <div className="absolute inset-0 z-[100] flex flex-col items-center justify-center bg-zinc-950/80 backdrop-blur-sm">
            <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mb-4" />
            <p className="text-zinc-300 font-mono text-sm animate-pulse">Processing Map Asset...</p>
          </div>
        )}
        {uploadError && !isReadingFile && (
          <div className="absolute top-20 left-1/2 -translate-x-1/2 z-[100] px-6 py-3 bg-red-500/20 border border-red-500/50 rounded-xl text-red-400 text-sm font-mono flex items-center gap-3 backdrop-blur-md shadow-2xl">
            <AlertCircle className="w-5 h-5" />
            <div className="flex flex-col">
              <span className="font-bold uppercase text-[10px] tracking-tighter opacity-50">Upload Error</span>
              <span>{uploadError}</span>
            </div>
            <button onClick={() => setUploadError(null)} className="ml-4 p-1 hover:bg-white/10 rounded-full transition-colors">
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        )}
        {!imageFile ? (
          <DashboardHomeHub
            onFileUpload={handleFileUpload}
            onUniversalVttUpload={handleFileUpload}
            onOpenLoadModal={() => setShowLoadCampaignModal(true)}
            onOpenCampaignManager={() => {
              setCampaignBuilderInitialTab('campaigns');
              setShowCampaignBuilder(true);
            }}
            onOpenArenaManager={() => {
              setCampaignBuilderInitialTab('arena');
              setShowCampaignBuilder(true);
            }}
            onOpenMonsterCompendium={() => setShowMonsterCompendium(true)}
            onOpenCharacterCompendium={() => setShowCharacterCompendium(true)}
            onOpenAlliesCompendium={() => setShowAlliesCompendium(true)}
            onOpenDdbSync={() => setShowDdbModal(true)}
            onOpenHandoutsJournal={() => {
              setShowHandoutsJournalModal(true);
              clearUnreadHandouts();
            }}
            onOpenAudioMixer={() => setShowAudioMixerModal(true)}
            onOpenBugReport={() => setIsBugReportModalOpen(true)}
            onLoadSceneFromCampaign={handleLoadSceneFromCampaign}
            campaignsList={campaignsList}
            lastActiveSession={lastActiveSession}
            unsavedSceneBackup={unsavedSceneBackup}
            unsavedSceneBackupWasCrash={unsavedSceneBackupWasCrash}
            onRestoreUnsavedScene={handleRestoreUnsavedScene}
            onDiscardUnsavedScene={handleDiscardUnsavedScene}
            isFirebaseConnected={isFirebaseConnected}
            hasActiveMapSession={Boolean(mapsDataRef.current[activeMapId]?.imageFile)}
            onResumeActiveMap={handleResumeActiveMap}
            activeMapSlotName={activeMapId}
            isHydratingScene={isHydratingScene}
            onStartTutorial={() => {
              const nextTrack =
                TUTORIAL_TRACKS.find((t) => !completedTutorialTracks.includes(t.id)) ||
                TUTORIAL_TRACKS[0];
              handleStartTutorialTrack(nextTrack.id);
            }}
            completedTutorialCount={completedTutorialTracks.length}
            totalTutorialCount={TUTORIAL_TRACKS.length}
          />
        ) : (
          <div
            className={`flex-1 h-full relative touch-none ${tool === 'spell_aim' || tool === 'grid_calibrate' ? 'cursor-crosshair' : 'cursor-default'}`}
            onDragOver={(e) => {
              e.preventDefault();
              e.dataTransfer.dropEffect = 'copy';
            }}
            onDrop={handleDropOnStage}
          >
            {(isSpacePressed || isShiftPanActive) && (
              <div className="absolute top-16 left-1/2 -translate-x-1/2 z-[45] pointer-events-none flex items-center gap-2 px-3 py-1.5 rounded-full bg-zinc-900/90 border border-emerald-500/50 backdrop-blur shadow-xl text-xs font-mono text-emerald-300 animate-in fade-in">
                <Hand className="w-3.5 h-3.5 text-emerald-400" />
                <span>Pan / Move Map ({isShiftPressed ? 'Shift Held' : 'Spacebar Held'})</span>
              </div>
            )}
            <MainCampaignBar
                activeSceneInfo={activeSceneInfo}
                campaigns={campaignsList}
                tokenCount={tokens.length}
                onQuickSave={handleQuickSaveScene}
                isQuickSaving={isQuickSaving}
                onOpenSaveModal={() => setShowSaveToCampaignModal(true)}
                onOpenLoadModal={() => setShowLoadCampaignModal(true)}
                onOpenCampaignManager={() => {
                  setCampaignBuilderInitialTab('campaigns');
                  setShowCampaignBuilder(true);
                }}
                onOpenArenaManager={() => {
                  setCampaignBuilderInitialTab('arena');
                  setShowCampaignBuilder(true);
                }}
                onOpenMonsterCompendium={() => setShowMonsterCompendium(true)}
                onOpenCharacterCompendium={() => setShowCharacterCompendium(true)}
                onOpenAlliesCompendium={() => {
                  setAlliesCompendiumInitialSearch('');
                  setShowAlliesCompendium(true);
                }}
                onOpenDdbSync={() => setShowDdbModal(true)}
                onOpenDndChatbot={() => setShowDndChatbot(true)}
                isFirebaseConnected={isFirebaseConnected}
                onRelinkMap={() => relinkMapFileInputRef.current?.click()}
                onForceSync={handleForceSyncToPlayers}
                onReloadPlayers={handleReloadPlayers}
                campaignMode={campaignMode}
                onModeChange={handleModeChange}
                tool={tool}
                setTool={setTool}
                activeMapId={activeMapId}
                liveMapId={liveMapId}
                onMapSwitch={handleMapSwitch}
                showAnchorPoints={showAnchorPoints}
                onToggleAnchorPoints={() => setShowAnchorPoints(prev => !prev)}
                onOpenHandoutsJournal={() => {
                  setShowHandoutsJournalModal(true);
                  clearUnreadHandouts();
                }}
                hasUnreadHandouts={hasUnreadHandouts}
                onOpenAudioMixer={() => setShowAudioMixerModal(true)}
                activeAudioLoopCount={activeAudioLoopCount}
                onOpenChapterGuide={() => {
                  setDrawerInitialTab('flow');
                  setIsRoomDrawerOpen(true);
                }}
              />
            <input
              ref={relinkMapFileInputRef}
              type="file"
              className="hidden"
              accept="image/*,video/*,.m4v"
              onChange={handleRelinkMapImage}
            />

            {isMistwalker3DEnabled && (
              <Mistwalker3DModeToggle
                renderMode={renderMode}
                onRenderModeChange={handleRenderModeChange}
                campaignMode={campaignMode}
                onCampaignModeChange={handleModeChange}
                compact
                className={`fixed top-3 z-[60] transition-all ${
                  isRoomDrawerOpen ? 'right-[25.5rem]' : 'right-3'
                }`}
              />
            )}

            {isMistwalker3DEnabled && renderMode === '3d' && (
              <div className="absolute inset-0 z-[25] bg-zinc-950 flex">
                <Mistwalker3DViewportHost
                  onFallbackTo2D={() => handleRenderModeChange('2d')}
                  onRequestCreatorMode={() => handleModeChange('creator')}
                  sceneId={activeSceneInfo?.sceneId || 'dm_scene'}
                  sceneTitle={activeSceneInfo?.sceneTitle || 'MistWalker 3D'}
                  mapUrl={imageFile || (activeSceneInfo as any)?.mapUrl || undefined}
                  mapWidth={activeSceneInfo?.mapWidth || getMapDimensions().width || undefined}
                  mapHeight={activeSceneInfo?.mapHeight || getMapDimensions().height || undefined}
                  gridSize={gridSize}
                  gridOffsetX={gridOffsetX}
                  gridOffsetY={gridOffsetY}
                  walls={walls}
                  tokens={tokens}
                  roomAnnotations={roomAnnotations}
                  boardAnimatedFeatures={boardAnimatedFeatures}
                  scene3d={scene3d}
                  activeCombatantId={
                    sortedCombatTrackerCombatants[combatTrackerTurnIndex]?.tokenId ||
                    sortedCombatTrackerCombatants[combatTrackerTurnIndex]?.id ||
                    null
                  }
                  selectedTokenId={selectedTokenIds[0] || selectedToken?.id || null}
                  panToolActive={isSpacePressed}
                  isDm={true}
                  campaignMode={campaignMode}
                  activeEquippedAsset={activeEquippedAsset}
                  effects={effects}
                  isFogVisible={isFogVisible}
                  reveals={reveals}
                  polygonReveals={polygonReveals}
                  visionConfig={visionConfig}
                  fogResetKey={fogResetKey}
                  setTokens={setTokens}
                  setWalls={setWalls}
                  setScene3d={setScene3d}
                  onMoveToken={(id, px, py) => {
                    setTokens((prev) => {
                      const next = prev.map((t) => (t.id === id ? { ...t, x: px, y: py } : t));
                      tokensRef.current = next;
                      const moved = next.find((t) => t.id === id);
                      if (moved) evaluateTokenMoveRef.current(moved, px, py);
                      if (mapsDataRef.current[activeMapIdRef.current]) {
                        mapsDataRef.current[activeMapIdRef.current].tokens = next;
                      }
                      if (socketRef.current?.connected && activeMapIdRef.current === liveMapIdRef.current) {
                        socketRef.current.emit('MOVE_TOKEN', { id, x: px, y: py });
                        const synced = prepareTokensForSync(next, compendiumMonsters, combatTrackerCombatants);
                        socketRef.current.emit('SYNC_TOKENS', synced);
                      }
                      return next;
                    });
                  }}
                  onDragMoveToken={(id, px, py) => {
                    if (socketRef.current?.connected && activeMapIdRef.current === liveMapIdRef.current) {
                      socketRef.current.emit('MOVE_TOKEN', { id, x: px, y: py });
                    }
                  }}
                  onCastSpell={castSpellAt}
                  activeTargetingAction={activeDmMonsterAction}
                  onTargetToken={(id) => {
                    const targetTok = tokens.find((tk) => tk.id === id);
                    if (targetTok && activeDmMonsterAction && handleDmTargetTokenRef.current) {
                      handleDmTargetTokenRef.current(targetTok, activeDmMonsterAction, false);
                    }
                  }}
                  onCancelTargeting={advanceOrClearDmMonsterTargeting}
                  onOpenTokenContextMenu={(id, cx, cy) => {
                    setSelectedTokenIds([id]);
                    setSelectedToken(tokens.find((t) => t.id === id) || null);
                    setTokenMenuPos({ x: cx, y: cy });
                    setActiveTokenMenu({ id, x: cx, y: cy });
                  }}
                  mapPings={mapPings}
                  onTriggerPing={(wx, wy, pull) =>
                    startHoldPing(wx, wy, window.innerWidth / 2, window.innerHeight / 2, pull)
                  }
                  boardWeatherEffect={boardWeatherEffect}
                  mapRotation={mapRotation}
                  isShaking={isShaking}
                  onSaveScene={() => setShowSaveToCampaignModal(true)}
                  onToggleFog={(vis) => setIsFogVisible(vis)}
                  onResetFog={() => {
                    setReveals([]);
                    setPolygonReveals([]);
                    setIsFogVisible(true);
                    setFogResetKey((k) => k + 1);
                  }}
                  onAddReveal={(rev) => setReveals((prev) => [...prev, rev])}
                  onRemoveRevealsAt={(px, py, rad) =>
                    setReveals((prev) => prev.filter((r) => Math.hypot(r.x - px, r.y - py) > rad + r.radius * 0.5))
                  }
                  onAddPolygonReveal={(poly) => setPolygonReveals((prev) => [...prev, poly])}
                  onVisionConfigChange={setVisionConfig}
                  onSelectToken={(id) => {
                    setSelectedTokenIds(id ? [id] : []);
                    setSelectedToken(id ? tokens.find((t) => t.id === id) || null : null);
                  }}
                  onSelectZone={(zone) => {
                    setSelectedRoomAnnotation(zone);
                    setSelectedZoneForSidePanel(zone);
                    setDrawerInitialTab('room');
                    setIsRoomDrawerOpen(true);
                  }}
                />
              </div>
            )}

            {!(isMistwalker3DEnabled && renderMode === '3d') && (
            <Stage
              width={Math.max(100, (dimensions.width || (typeof window !== 'undefined' ? window.innerWidth : 1920)) - 64)}
              height={Math.max(100, dimensions.height || (typeof window !== 'undefined' ? window.innerHeight : 1080))}
              ref={stageRef}
              scaleX={stageScaleRef.current}
              scaleY={stageScaleRef.current}
              x={stagePosRef.current.x}
              y={stagePosRef.current.y}
              onWheel={handleWheel}
              onContextMenu={(e) => {
                e.evt.preventDefault();
                const stage = stageRef.current;
                if (!stage) return;
                const pointer = stage.getPointerPosition();
                if (!pointer) return;
                const mapX = (pointer.x - stagePosRef.current.x) / stageScaleRef.current;
                const mapY = (pointer.y - stagePosRef.current.y) / stageScaleRef.current;
                const dims = getMapDimensions();
                const mW = dims.width || 1;
                const mH = dims.height || 1;
                const pctX = (mapX / mW) * 100;
                const pctY = (mapY / mH) * 100;

                const clickedFeat = [...boardAnimatedFeatures].reverse().find(f => {
                  const dist = Math.hypot(f.x - pctX, f.y - pctY);
                  return dist <= f.radius;
                });

                if (clickedFeat) {
                  setEffectContextMenu({
                    data: { type: 'feature', feature: clickedFeat },
                    position: { x: e.evt.clientX, y: e.evt.clientY }
                  });
                }
              }}
              draggable={Boolean((isSpacePressed || isShiftPanActive) || (!isCanvasDrawingTool && tool !== 'select' && !isShiftPressed && !isDraggingToken && !hoveredZoneId && !isRoomDrawerOpen && !selectionBox?.active))}
              className={isSpacePressed || isShiftPanActive ? 'cursor-grab' : (tool === 'spell_aim' || tool === 'grid_calibrate') ? 'cursor-crosshair' : 'cursor-default'}
              onDragStart={(e) => {
                if (e.target === stageRef.current && !isDraggingTokenRef.current) {
                  setActiveTokenMenu(null);
                  setActiveMenu(null);
                  setEffectContextMenu(null);
                }
              }}
              onDragMove={(e) => {
                if (e.target === stageRef.current && !isDraggingTokenRef.current) {
                  const newX = e.target.x();
                  const newY = e.target.y();
                  stagePosRef.current = { x: newX, y: newY };
                  if (stageDragRafIdRef.current) cancelAnimationFrame(stageDragRafIdRef.current);
                  stageDragRafIdRef.current = requestAnimationFrame(() => {
                    const fx = document.getElementById('main-animated-fx-overlay');
                    if (fx) {
                      fx.style.left = `${newX}px`;
                      fx.style.top = `${newY}px`;
                    }
                    const fxWorld = document.getElementById('mistwalker-dom-effects-overlay-world');
                    if (fxWorld) {
                      fxWorld.style.transform = `translate3d(${newX}px, ${newY}px, 0) scale(${stageScaleRef.current})`;
                    }
                  });
                }
              }}
              onDragEnd={(e) => {
                if (e.target === stageRef.current && !isDraggingTokenRef.current) {
                  if (stageDragRafIdRef.current) {
                    cancelAnimationFrame(stageDragRafIdRef.current);
                    stageDragRafIdRef.current = null;
                  }
                  const newX = e.target.x();
                  const newY = e.target.y();
                  stagePosRef.current = { x: newX, y: newY };
                  const fx = document.getElementById('main-animated-fx-overlay');
                  if (fx) {
                    fx.style.left = `${newX}px`;
                    fx.style.top = `${newY}px`;
                  }
                  const fxWorld = document.getElementById('mistwalker-dom-effects-overlay-world');
                  if (fxWorld) {
                    fxWorld.style.transform = `translate3d(${newX}px, ${newY}px, 0) scale(${stageScaleRef.current})`;
                  }
                  setStagePos({ x: newX, y: newY });
                }
              }}
              onMouseDown={handleStageMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
              onTouchStart={handleStageTouchStart}
              onTouchMove={handleStageTouchMove}
              onTouchEnd={handleStageTouchEnd}
              onDblClick={handleStageDblClick}
            >
              <Layer ref={dmVideoLayerRef} listening={false}>
                {mapType === 'image' && image && (() => {
                  const { width: mapW, height: mapH } = getMapDimensions();
                  const isRotated = mapRotation % 180 !== 0;
                  const targetW = isRotated ? mapH : mapW;
                  const targetH = isRotated ? mapW : mapH;
                  const transform = getImageTransform(targetW, targetH, mapRotation);
                  if (activeMapShaderPreset && mapShaderEnabled) {
                    return (
                      <WebGLMapShaderKonvaImage
                        image={image}
                        preset={activeMapShaderPreset}
                        width={targetW}
                        height={targetH}
                        perfectDrawEnabled={false}
                        {...transform}
                      />
                    );
                  }
                  return (
                    <KonvaImage
                      image={image}
                      width={targetW}
                      height={targetH}
                      perfectDrawEnabled={false}
                      {...transform}
                    />
                  );
                })()}
                {mapType === 'video' && videoElement && (() => {
                  const { width: mapW, height: mapH } = getMapDimensions();
                  const isRotated = mapRotation % 180 !== 0;
                  const targetW = isRotated ? mapH : mapW;
                  const targetH = isRotated ? mapW : mapH;
                  return (
                    <KonvaImage
                      image={videoElement}
                      width={targetW}
                      height={targetH}
                      perfectDrawEnabled={false}
                      {...getImageTransform(targetW, targetH, mapRotation)}
                    />
                  );
                })()}
              </Layer>
              
              {/* Grid Layer */}
              {gridVisible && (
                <GridLayer
                  mapWidth={getMapDimensions().width}
                  mapHeight={getMapDimensions().height}
                  gridSize={gridSize}
                  gridOffsetX={gridOffsetX}
                  gridOffsetY={gridOffsetY}
                  gridOpacity={gridOpacity}
                  stageScale={stageScale}
                />
              )}

              {/* Tactical & Environmental Animated FX Layer (Tied Directly to Battlemap Surface in Konva) */}
              {boardAnimatedEnabled && (() => {
                const dims = getMapDimensions();
                if (dims.width <= 0 || dims.height <= 0) return null;
                const isRotated = mapRotation % 180 !== 0;
                const targetW = isRotated ? dims.height : dims.width;
                const targetH = isRotated ? dims.width : dims.height;
                return (
                  <Layer listening={false}>
                    <Group {...getImageTransform(targetW, targetH, mapRotation)}>
                      <AnimatedFeaturesKonvaImage
                        enabled={boardAnimatedEnabled}
                        features={boardAnimatedFeatures}
                        weatherEffect={boardWeatherEffect}
                        walls={walls}
                        mapDimensions={{ width: targetW, height: targetH }}
                      />
                    </Group>
                  </Layer>
                );
              })()}

              {/* Measurement Overlay */}
              {measureStart && measureEnd && (
                <Layer listening={false}>
                  {(() => {
                    const dx = measureEnd.x - measureStart.x;
                    const dy = measureEnd.y - measureStart.y;
                    const distancePx = Math.sqrt(dx * dx + dy * dy);
                    const distanceFt = Math.round((distancePx / gridSize) * 5);
                    const angle = Math.atan2(dy, dx) * (180 / Math.PI);
                    
                    let shape = null;
                    let labelPos = { x: (measureStart.x + measureEnd.x) / 2, y: (measureStart.y + measureEnd.y) / 2 };
                    let labelText = `${distanceFt} ft`;

                    if (measureType === 'circle') {
                      shape = (
                        <Circle
                          x={measureStart.x}
                          y={measureStart.y}
                          radius={distancePx}
                          stroke="#10b981"
                          strokeWidth={2 / stageScale}
                          dash={[10 / stageScale, 5 / stageScale]}
                          fill="rgba(16, 185, 129, 0.1)"
                        />
                      );
                      labelPos = { x: measureStart.x, y: measureStart.y - distancePx - (20 / stageScale) };
                      labelText = `Radius: ${distanceFt} ft`;
                    } else if (measureType === 'square') {
                      const size = Math.max(Math.abs(dx), Math.abs(dy));
                      const x = dx > 0 ? measureStart.x : measureStart.x - size;
                      const y = dy > 0 ? measureStart.y : measureStart.y - size;
                      shape = (
                        <Rect
                          x={x}
                          y={y}
                          width={size}
                          height={size}
                          stroke="#10b981"
                          strokeWidth={2 / stageScale}
                          dash={[10 / stageScale, 5 / stageScale]}
                          fill="rgba(16, 185, 129, 0.1)"
                        />
                      );
                      const sizeFt = Math.round((size / gridSize) * 5);
                      labelPos = { x: x + size / 2, y: y + size / 2 };
                      labelText = `${sizeFt} x ${sizeFt} ft`;
                    } else if (measureType === 'rectangle') {
                      const x = Math.min(measureStart.x, measureEnd.x);
                      const y = Math.min(measureStart.y, measureEnd.y);
                      const w = Math.abs(dx);
                      const h = Math.abs(dy);
                      shape = (
                        <Rect
                          x={x}
                          y={y}
                          width={w}
                          height={h}
                          stroke="#10b981"
                          strokeWidth={2 / stageScale}
                          dash={[10 / stageScale, 5 / stageScale]}
                          fill="rgba(16, 185, 129, 0.1)"
                        />
                      );
                      const wFt = Math.round((w / gridSize) * 5);
                      const hFt = Math.round((h / gridSize) * 5);
                      labelPos = { x: x + w / 2, y: y + h / 2 };
                      labelText = `${wFt} x ${hFt} ft`;
                    } else if (measureType === 'cone') {
                      shape = (
                        <Wedge
                          x={measureStart.x}
                          y={measureStart.y}
                          radius={distancePx}
                          angle={60}
                          rotation={angle - 30}
                          stroke="#10b981"
                          strokeWidth={2 / stageScale}
                          dash={[10 / stageScale, 5 / stageScale]}
                          fill="rgba(16, 185, 129, 0.1)"
                        />
                      );
                      const rad = (angle * Math.PI) / 180;
                      labelPos = { 
                        x: measureStart.x + (distancePx / 2) * Math.cos(rad), 
                        y: measureStart.y + (distancePx / 2) * Math.sin(rad) 
                      };
                      labelText = `${distanceFt} ft Cone`;
                    } else {
                      // Default: Line
                      shape = (
                        <>
                          <Line
                            points={[measureStart.x, measureStart.y, measureEnd.x, measureEnd.y]}
                            stroke="#10b981"
                            strokeWidth={2 / stageScale}
                            dash={[10 / stageScale, 5 / stageScale]}
                          />
                          <Circle x={measureStart.x} y={measureStart.y} radius={4 / stageScale} fill="#10b981" />
                          <Circle x={measureEnd.x} y={measureEnd.y} radius={4 / stageScale} fill="#10b981" />
                        </>
                      );
                    }

                    return (
                      <Group
                        onContextMenu={(e) => {
                          e.evt.preventDefault();
                          setMeasureStart(null);
                          setMeasureEnd(null);
                        }}
                      >
                        {shape}
                        <Group x={labelPos.x} y={labelPos.y}>
                          <Rect
                            x={-40 / stageScale}
                            y={-15 / stageScale}
                            width={80 / stageScale}
                            height={30 / stageScale}
                            fill="rgba(0,0,0,0.7)"
                            cornerRadius={4 / stageScale}
                          />
                          <Text
                            text={labelText}
                            fontSize={12 / stageScale}
                            fill="white"
                            align="center"
                            verticalAlign="middle"
                            x={-40 / stageScale}
                            y={-15 / stageScale}
                            width={80 / stageScale}
                            height={30 / stageScale}
                          />
                        </Group>
                      </Group>
                    );
                  })()}
                </Layer>
              )}
              
              <DynamicLightingLayer
                mapDimensions={mapDimensions}
                gridSize={gridSize}
                stageScale={stageScale}
                walls={walls}
                tokens={tokens}
                characters={compendiumCharacters}
                roomAnnotations={roomAnnotations}
                selectedTokenId={selectedTokenIds[0] || null}
                isFogVisible={isFogVisible}
                reveals={reveals}
                polygonReveals={polygonReveals}
                visionConfig={visionConfig}
                isPlayerView={false}
                campaignMode={campaignMode}
                tool={tool}
                selectedWallId={selectedWallId}
                onSelectWall={handleSelectWall}
                onToggleDoor={handleToggleDoor}
                onDeleteWall={handleDeleteWall}
                onUpdateWall={handleUpdateWall}
                onSplitWall={handleSplitWall}
                wallDrawStart={wallDrawStart}
                mousePos={mousePos}
                snapToGridEnabled={snapToGridWalls}
                gridOffsetX={gridOffsetX}
                gridOffsetY={gridOffsetY}
                fogResetKey={fogResetKey}
                animatedFeatures={boardAnimatedFeatures}
              />

              {/* In-Progress Wall Erase / Cut Line Preview */}
              {tool === 'erase_wall' && wallEraseDragStart && wallEraseDragCurrent && (
                <Layer listening={false}>
                  <Line
                    points={[
                      wallEraseDragStart.x,
                      wallEraseDragStart.y,
                      wallEraseDragCurrent.x,
                      wallEraseDragCurrent.y
                    ]}
                    stroke="#ef4444"
                    strokeWidth={3 / stageScale}
                    dash={[6 / stageScale, 4 / stageScale]}
                    shadowColor="#ef4444"
                    shadowBlur={8 / stageScale}
                    lineCap="round"
                  />
                  <Circle
                    x={wallEraseDragStart.x}
                    y={wallEraseDragStart.y}
                    radius={4 / stageScale}
                    fill="#ef4444"
                  />
                  <Circle
                    x={wallEraseDragCurrent.x}
                    y={wallEraseDragCurrent.y}
                    radius={5 / stageScale}
                    fill="#ffffff"
                    stroke="#ef4444"
                    strokeWidth={2 / stageScale}
                  />
                </Layer>
              )}

              {(currentPolygonPoints.length > 0 || aiDescribeRect || gridCalibrateRect) && (
                <Layer listening={false}>
                  {/* Current Polygon Preview */}
                  {currentPolygonPoints.length > 0 && (
                    <Group>
                      <Line
                        points={[
                          ...currentPolygonPoints,
                          mousePos.x,
                          mousePos.y
                        ]}
                        stroke="#10b981"
                        strokeWidth={2 / stageScale}
                        dash={[5 / stageScale, 5 / stageScale]}
                      />
                      {(() => {
                        const points = [];
                        for (let i = 0; i < currentPolygonPoints.length; i += 2) {
                          points.push(
                            <Circle
                              key={i}
                              x={currentPolygonPoints[i]}
                              y={currentPolygonPoints[i+1]}
                              radius={4 / stageScale}
                              fill="#10b981"
                            />
                          );
                        }
                        return points;
                      })()}
                      {(() => {
                        const lastX = currentPolygonPoints[currentPolygonPoints.length - 2];
                        const lastY = currentPolygonPoints[currentPolygonPoints.length - 1];
                        const dx = mousePos.x - lastX;
                        const dy = mousePos.y - lastY;
                        const distPx = Math.sqrt(dx * dx + dy * dy);
                        const distFt = Math.round((distPx / gridSize) * 5);
                        
                        // Calculate total perimeter so far
                        let totalDistPx = 0;
                        for (let i = 0; i < currentPolygonPoints.length - 2; i += 2) {
                          const x1 = currentPolygonPoints[i];
                          const y1 = currentPolygonPoints[i+1];
                          const x2 = currentPolygonPoints[i+2];
                          const y2 = currentPolygonPoints[i+3];
                          totalDistPx += Math.sqrt(Math.pow(x2 - x1, 2) + Math.pow(y2 - y1, 2));
                        }
                        totalDistPx += distPx;
                        const totalDistFt = Math.round((totalDistPx / gridSize) * 5);

                        return (
                          <Group x={mousePos.x + 15 / stageScale} y={mousePos.y + 15 / stageScale}>
                            <Rect
                              width={80 / stageScale}
                              height={40 / stageScale}
                              fill="rgba(0,0,0,0.8)"
                              cornerRadius={4 / stageScale}
                              stroke="#10b981"
                              strokeWidth={1 / stageScale}
                            />
                            <Text
                              text={`Seg: ${distFt}ft\nTotal: ${totalDistFt}ft`}
                              fontSize={10 / stageScale}
                              fill="white"
                              padding={5 / stageScale}
                              width={80 / stageScale}
                              align="center"
                            />
                          </Group>
                        );
                      })()}
                    </Group>
                  )}
                  
                  {/* Grid Box Calibration Preview */}
                  {gridCalibrateRect && (() => {
                    const minX = Math.min(gridCalibrateRect.startX, gridCalibrateRect.currentX);
                    const minY = Math.min(gridCalibrateRect.startY, gridCalibrateRect.currentY);
                    const width = Math.abs(gridCalibrateRect.currentX - gridCalibrateRect.startX);
                    const height = Math.abs(gridCalibrateRect.currentY - gridCalibrateRect.startY);
                    const avgPx = Math.round(((width + height) / 2) * 10) / 10;
                    const isSquare = Math.abs(Math.round(width) - Math.round(height)) <= 1;
                    const labelText = isSquare
                      ? `Square: ${Math.round(width)}px (1:1)`
                      : `Snap: ${Math.round(width)}×${Math.round(height)} (${avgPx}px)`;
                    return (
                      <Group>
                        <Rect
                          x={minX}
                          y={minY}
                          width={width}
                          height={height}
                          stroke="#06b6d4"
                          strokeWidth={2.5 / stageScale}
                          dash={[6 / stageScale, 4 / stageScale]}
                          fill="rgba(6, 182, 212, 0.18)"
                          cornerRadius={2 / stageScale}
                        />
                        {/* Corner markers */}
                        <Circle x={minX} y={minY} radius={4 / stageScale} fill="#06b6d4" />
                        <Circle x={minX + width} y={minY} radius={4 / stageScale} fill="#06b6d4" />
                        <Circle x={minX} y={minY + height} radius={4 / stageScale} fill="#06b6d4" />
                        <Circle x={minX + width} y={minY + height} radius={4 / stageScale} fill="#06b6d4" />

                        {/* Dimension & Prompt Tag */}
                        <Group x={minX} y={minY - 26 / stageScale}>
                          <Rect
                            x={0}
                            y={0}
                            width={160 / stageScale}
                            height={22 / stageScale}
                            fill="rgba(8, 51, 68, 0.95)"
                            stroke="#06b6d4"
                            strokeWidth={1 / stageScale}
                            cornerRadius={4 / stageScale}
                          />
                          <Text
                            x={0}
                            y={0}
                            width={160 / stageScale}
                            height={22 / stageScale}
                            text={labelText}
                            fill="#67e8f9"
                            fontSize={11 / stageScale}
                            fontStyle="bold"
                            align="center"
                            verticalAlign="middle"
                          />
                        </Group>
                      </Group>
                    );
                  })()}

                  {aiDescribeRect && (
                    <Group>
                      <Rect
                        x={aiDescribeRect.w < 0 ? aiDescribeRect.x + aiDescribeRect.w : aiDescribeRect.x}
                        y={aiDescribeRect.h < 0 ? aiDescribeRect.y + aiDescribeRect.h : aiDescribeRect.y}
                        width={Math.abs(aiDescribeRect.w)}
                        height={Math.abs(aiDescribeRect.h)}
                        stroke="#818cf8"
                        strokeWidth={2 / stageScale}
                        dash={[10 / stageScale, 5 / stageScale]}
                        fill="rgba(99, 102, 241, 0.1)"
                      />
                      <Text
                        x={aiDescribeRect.w < 0 ? aiDescribeRect.x + aiDescribeRect.w : aiDescribeRect.x}
                        y={(aiDescribeRect.h < 0 ? aiDescribeRect.y + aiDescribeRect.h : aiDescribeRect.y) - (20 / stageScale)}
                        text="AI Analysis Frame"
                        fill="#818cf8"
                        fontSize={14 / stageScale}
                        fontStyle="bold"
                      />
                    </Group>
                  )}
                </Layer>
              )}

              {/* Campaign Map Zones & Interactive Hotspots Layer */}
              <Layer listening={roomAnnotations.length > 0}>
                <RoomHotspotLayer
                  annotations={roomAnnotations}
                  mapDimensions={mapDimensions}
                  stageScale={stageScale}
                  campaignMode={campaignMode}
                  isPlayerView={false}
                  isDrawingPolygon={tool === 'hotspot' || tool === 'zone' || tool === 'polygon_zone' || Boolean(redrawingRoomZone)}
                  selectedAnnotationId={redrawingRoomZone?.id || selectedRoomAnnotation?.id || selectedZoneForSidePanel?.id || null}
                  hoveredAnnotationId={redrawingRoomZone?.id || hoveredZoneId}
                  onHoverAnnotation={setHoveredZoneId}
                  onSelectAnnotation={(anno) => {
                    if (tool === 'hotspot' || tool === 'zone' || tool === 'polygon_zone' || redrawingRoomZone) return;
                    cancelHoldPing();
                    if (stageRef.current && typeof stageRef.current.stopDrag === 'function') {
                      stageRef.current.stopDrag();
                      const sx = stageRef.current.x();
                      const sy = stageRef.current.y();
                      stagePosRef.current = { x: sx, y: sy };
                      setStagePos(prev => (prev.x === sx && prev.y === sy) ? prev : { x: sx, y: sy });
                    }
                    try {
                      const dd = (Konva as any)?.DD;
                      if (dd?._dragElements?.size > 0) {
                        dd._dragElements.forEach((elem: any) => elem?.node?.stopDrag?.());
                      }
                    } catch {}
                    if (isDescriptiveBadge(anno)) {
                      setEditingLabelAnnotation(anno);
                      setPendingLabelPosition(null);
                      setIsLabelEditorOpen(true);
                      return;
                    }
                    setSelectedRoomAnnotation(anno);
                    setSelectedZoneForSidePanel(anno);
                    setIsZoneSidePanelOpen(false);
                    setDrawerInitialTab('room');
                    setIsRoomDrawerOpen(true);
                  }}
                  onOpenBriefing={(anno) => {
                    if (tool === 'hotspot' || tool === 'zone' || tool === 'polygon_zone' || redrawingRoomZone) return;
                    cancelHoldPing();
                    if (stageRef.current && typeof stageRef.current.stopDrag === 'function') {
                      stageRef.current.stopDrag();
                      const sx = stageRef.current.x();
                      const sy = stageRef.current.y();
                      stagePosRef.current = { x: sx, y: sy };
                      setStagePos(prev => (prev.x === sx && prev.y === sy) ? prev : { x: sx, y: sy });
                    }
                    try {
                      const dd = (Konva as any)?.DD;
                      if (dd?._dragElements?.size > 0) {
                        dd._dragElements.forEach((elem: any) => elem?.node?.stopDrag?.());
                      }
                    } catch {}
                    if (isDescriptiveBadge(anno)) {
                      setEditingLabelAnnotation(anno);
                      setPendingLabelPosition(null);
                      setIsLabelEditorOpen(true);
                      return;
                    }
                    setSelectedRoomAnnotation(anno);
                    setSelectedZoneForSidePanel(anno);
                    setIsZoneSidePanelOpen(false);
                    setDrawerInitialTab('room');
                    setIsRoomDrawerOpen(true);
                  }}
                  onUpdateAnnotation={(updated) => handleSaveZone(updated)}
                />

                {/* Active Zone Polygon Drawing Preview */}
                {currentZonePolygonPoints.length > 0 && (
                  <Group>
                    {/* Semi-transparent filled preview polygon */}
                    {currentZonePolygonPoints.length >= 4 && (
                      <Line
                        points={[...currentZonePolygonPoints, mousePos.x, mousePos.y]}
                        closed={true}
                        fill="rgba(245, 158, 11, 0.2)"
                        stroke="#f59e0b"
                        strokeWidth={2 / stageScale}
                        dash={[6 / stageScale, 4 / stageScale]}
                      />
                    )}

                    {/* Rubberband line segment to mouse cursor */}
                    <Line
                      points={[
                        currentZonePolygonPoints[currentZonePolygonPoints.length - 2],
                        currentZonePolygonPoints[currentZonePolygonPoints.length - 1],
                        mousePos.x,
                        mousePos.y
                      ]}
                      stroke="#f59e0b"
                      strokeWidth={2 / stageScale}
                      dash={[4 / stageScale, 4 / stageScale]}
                    />

                    {/* Placed Vertices */}
                    {(() => {
                      const dots = [];
                      for (let i = 0; i < currentZonePolygonPoints.length; i += 2) {
                        const vx = currentZonePolygonPoints[i];
                        const vy = currentZonePolygonPoints[i + 1];
                        const isStart = i === 0;
                        dots.push(
                          <Circle
                            key={`zone-v-${i}`}
                            x={vx}
                            y={vy}
                            radius={(isStart ? 6 : 4.5) / stageScale}
                            fill={isStart ? '#f59e0b' : '#fbbf24'}
                            stroke="#ffffff"
                            strokeWidth={1.5 / stageScale}
                          />
                        );
                      }
                      return dots;
                    })()}

                    {/* Highlight start point target when mouse approaches */}
                    {currentZonePolygonPoints.length >= 6 && (() => {
                      const startX = currentZonePolygonPoints[0];
                      const startY = currentZonePolygonPoints[1];
                      const isNearStart = Math.hypot(mousePos.x - startX, mousePos.y - startY) < (24 / stageScale);
                      return (
                        <Circle
                          x={startX}
                          y={startY}
                          radius={(isNearStart ? 12 : 8) / stageScale}
                          fill={isNearStart ? 'rgba(16, 185, 129, 0.4)' : 'transparent'}
                          stroke={isNearStart ? '#10b981' : '#f59e0b'}
                          strokeWidth={(isNearStart ? 2.5 : 1.5) / stageScale}
                        />
                      );
                    })()}

                    {/* Floating Tooltip Near Cursor */}
                    {(() => {
                      const startX = currentZonePolygonPoints[0];
                      const startY = currentZonePolygonPoints[1];
                      const isNearStart = currentZonePolygonPoints.length >= 6 && Math.hypot(mousePos.x - startX, mousePos.y - startY) < (24 / stageScale);
                      const tip = isNearStart
                        ? '🎯 Click to Close Polygon & Save Zone'
                        : `Vertex ${(currentZonePolygonPoints.length / 2) + 1} (Double-click or connect to start)`;

                      return (
                        <Group x={mousePos.x + 14 / stageScale} y={mousePos.y + 14 / stageScale}>
                          <Rect
                            width={160 / stageScale}
                            height={32 / stageScale}
                            fill="rgba(15, 23, 42, 0.9)"
                            cornerRadius={5 / stageScale}
                            stroke={isNearStart ? '#10b981' : '#f59e0b'}
                            strokeWidth={1.5 / stageScale}
                          />
                          <Text
                            text={tip}
                            fontSize={9.5 / stageScale}
                            fontFamily="monospace"
                            fontStyle="bold"
                            fill={isNearStart ? '#6ee7b7' : '#fef08a'}
                            padding={4 / stageScale}
                            width={160 / stageScale}
                            align="center"
                            verticalAlign="middle"
                          />
                        </Group>
                      );
                    })()}
                  </Group>
                )}
              </Layer>

              {/* Adobe Pen-Style Anchor Point & Segment Split Overlay (mode-scoped & toggleable) */}
              {(() => {
                const isWallAnchorMode =
                  tool === 'wall' || tool === 'split_wall' || tool === 'erase_wall';
                const isZoneAnchorMode =
                  tool === 'hotspot' ||
                  tool === 'zone' ||
                  tool === 'polygon_zone' ||
                  Boolean(redrawingRoomZone);
                if (!showAnchorPoints || (!isWallAnchorMode && !isZoneAnchorMode)) {
                  return null;
                }
                return (
                  <AnchorPointOverlay
                    walls={walls}
                    onUpdateWalls={handleAnchorUpdateWalls}
                    roomAnnotations={roomAnnotations}
                    onUpdateRoomAnnotations={handleAnchorUpdateRoomAnnotations}
                    draftPoints={isZoneAnchorMode ? currentZonePolygonPoints : []}
                    onUpdateDraftPoints={setCurrentZonePolygonPoints}
                    onCloseDraftPolygon={() => handleCompleteZonePolygon(currentZonePolygonPoints)}
                    wallDrawStart={isWallAnchorMode ? wallDrawStart : null}
                    onUpdateWallDrawStart={setWallDrawStart}
                    mapDimensions={mapDimensions}
                    stageScale={stageScale}
                    gridSize={gridSize}
                    gridOffsetX={gridOffsetX}
                    gridOffsetY={gridOffsetY}
                    isSpacePressed={isSpacePressed}
                    isDrawingActiveChain={Boolean(
                      (isWallAnchorMode && wallDrawStart !== null) ||
                      (isZoneAnchorMode && currentZonePolygonPoints.length > 0) ||
                      currentPolygonPoints.length > 0
                    )}
                    isInteractingWithAnchorRef={isInteractingWithAnchorRef}
                    showWalls={isWallAnchorMode}
                    showZones={isZoneAnchorMode}
                  />
                );
              })()}

              {/* Tokens Layer */}
              <Layer>
                {tokens.map((token) => (
                  <TokenImage
                    key={token.id}
                    token={token}
                    gridSize={gridSize}
                    stageScale={stageScale}
                    isPlayerView={false}
                    isSelected={selectedTokenIds.includes(token.id)}
                    tool={tool}
                    isSpacePressed={isSpacePressed}
                    combatants={combatTrackerCombatants}
                    characters={compendiumCharacters}
                    isAimingAction={tool === 'spell_aim' || Boolean(activeDmMonsterAction)}
                    onTargetToken={handleTokenTargetCallback}
                    onMouseEnter={handleTokenHoverEnter}
                    onMouseLeave={handleTokenHoverLeave}
                    onClick={(e: any) => {
                      if (e?.evt?.button && e.evt.button !== 0) return;
                      setActiveMenu(null);
                      setActiveTokenMenu(null);
                      if (tool === 'spell_aim' || activeDmMonsterAction) {
                        if (handleDmTargetTokenRef.current) {
                          handleDmTargetTokenRef.current(token, activeDmMonsterAction || undefined);
                        }
                        return;
                      }
                      if (stageRef.current) {
                        const sx = stageRef.current.x();
                        const sy = stageRef.current.y();
                        setStagePos(prev => (prev.x === sx && prev.y === sy) ? prev : { x: sx, y: sy });
                      }
                      if (tool !== 'spell_aim') {
                        if (e.evt?.shiftKey) {
                          setSelectedTokenIds(prev => 
                            prev.includes(token.id) ? prev.filter(id => id !== token.id) : [...prev, token.id]
                          );
                        } else {
                          setSelectedTokenIds([token.id]);
                        }
                      }
                    }}
                    onDblClick={() => {
                      if (tool !== 'spell_aim') {
                        setSelectedTokenIds([token.id]);
                        handleStartRenameToken(token.id, token.name);
                      }
                    }}
                    onDragStart={(e: any) => {
                      if (e) e.cancelBubble = true;
                      isDraggingTokenRef.current = true;
                      setIsDraggingToken(true);
                      setActiveMenu(null);
                      setActiveTokenMenu(null);
                      if (stageRef.current) {
                        const sx = stageRef.current.x();
                        const sy = stageRef.current.y();
                        stagePosRef.current = { x: sx, y: sy };
                        setStagePos(prev => (prev.x === sx && prev.y === sy) ? prev : { x: sx, y: sy });
                      }
                      const curSelected = selectedTokenIdsRef.current;
                      const effectiveSelected = curSelected.includes(token.id) ? curSelected : [token.id];
                      if (!curSelected.includes(token.id)) {
                        selectedTokenIdsRef.current = effectiveSelected;
                        setSelectedTokenIds(effectiveSelected);
                      }
                      const posMap: Record<string, { x: number; y: number }> = {};
                      tokensRef.current.forEach(t => {
                        if (effectiveSelected.includes(t.id) || t.id === token.id) {
                          posMap[t.id] = { x: t.x, y: t.y };
                        }
                      });
                      dragStartPositionsRef.current = posMap;
                    }}
                    onDragMove={(e: any) => {
                      if (e) e.cancelBubble = true;
                      const rawX = e.target.x();
                      const rawY = e.target.y();
                      const startPos = dragStartPositionsRef.current[token.id] || { x: token.x, y: token.y };
                      const deltaX = rawX - startPos.x;
                      const deltaY = rawY - startPos.y;
                      const curSelected = selectedTokenIdsRef.current;

                      // Konva natively updates e.target (the dragged token Group) at 60/120 FPS on the canvas.
                      // For multi-token selection drags, imperatively move sibling Konva nodes on the layer without
                      // calling setTokens() on every mousemove frame unless a selected token needs live vision/DOM FX sync!
                      const layer = e.target.getLayer();
                      if (curSelected.length > 1 && curSelected.includes(token.id) && layer) {
                        curSelected.forEach(id => {
                          if (id === token.id) return;
                          const init = dragStartPositionsRef.current[id];
                          if (!init) return;
                          const node = layer.findOne(`#${id}`);
                          if (node) {
                            node.position({ x: init.x + deltaX, y: init.y + deltaY });
                          }
                        });
                        layer.batchDraw();
                      }

                      const now = Date.now();
                      // Only trigger a throttled React state update during drag if a dragged token has active vision or DOM FX
                      const needsLiveReactSync = (() => {
                        const checkTok = (t: Token) => {
                          const isAlly = t.category === 'ally' || !!(t as any).allyId;
                          const isMon = !isAlly && (isMonsterToken(t) || t.isMonster === true || t.category === 'monster' || t.isPlayer === false);
                          const hasVision = !isMon && t.visionEnabled !== false;
                          const hasDomFx = Boolean(
                            t.haloActive ||
                            (t.auraRadius && t.auraRadius > 0) ||
                            (Array.isArray(t.auras) && t.auras.length > 0) ||
                            (Array.isArray(t.conditions) && t.conditions.length > 0) ||
                            effects.some(eff => eff.attachedTokenId === t.id || eff.ownerId === t.id)
                          );
                          return hasVision || hasDomFx;
                        };
                        if (curSelected.length > 1 && curSelected.includes(token.id)) {
                          return tokensRef.current.some(t => curSelected.includes(t.id) && checkTok(t));
                        }
                        return checkTok(token);
                      })();

                      if (needsLiveReactSync && (now - lastTokenMoveEmitTimeRef.current > 35)) {
                        if (curSelected.length > 1 && curSelected.includes(token.id)) {
                          setTokens(prev => prev.map(t => {
                            if (curSelected.includes(t.id)) {
                              const init = dragStartPositionsRef.current[t.id] || { x: t.x, y: t.y };
                              return { ...t, x: init.x + deltaX, y: init.y + deltaY };
                            }
                            return t;
                          }));
                        } else {
                          setTokens(prev => prev.map(t => t.id === token.id ? { ...t, x: rawX, y: rawY } : t));
                        }
                      }

                      if (now - lastTokenMoveEmitTimeRef.current > 35) {
                        lastTokenMoveEmitTimeRef.current = now;
                        if (socketRef.current?.connected && (activeMapIdRef.current === liveMapIdRef.current)) {
                          if (curSelected.length > 1 && curSelected.includes(token.id)) {
                            curSelected.forEach(id => {
                              const init = dragStartPositionsRef.current[id];
                              if (init) {
                                socketRef.current.emit('MOVE_TOKEN', { id, x: init.x + deltaX, y: init.y + deltaY });
                              }
                            });
                          } else {
                            socketRef.current.emit('MOVE_TOKEN', { id: token.id, x: rawX, y: rawY });
                          }
                        }
                      }
                    }}
                    onDragEnd={(e: any) => {
                      if (e) e.cancelBubble = true;
                      isDraggingTokenRef.current = false;
                      setIsDraggingToken(false);
                      if (stageRef.current) {
                        const sx = stageRef.current.x();
                        const sy = stageRef.current.y();
                        stagePosRef.current = { x: sx, y: sy };
                        setStagePos(prev => (prev.x === sx && prev.y === sy) ? prev : { x: sx, y: sy });
                      }
                      const { x: curGridOffX, y: curGridOffY } = gridOffsetRef.current;
                      const snappedX = Math.round((e.target.x() - curGridOffX) / gridSize) * gridSize + curGridOffX;
                      const snappedY = Math.round((e.target.y() - curGridOffY) / gridSize) * gridSize + curGridOffY;
                      // Immediately snap Konva node position so it lands on grid even if snappedX === token.x
                      e.target.position({ x: snappedX, y: snappedY });
                      
                      const startPos = dragStartPositionsRef.current[token.id] || { x: token.x, y: token.y };
                      const deltaX = snappedX - startPos.x;
                      const deltaY = snappedY - startPos.y;
                      const curSelected = selectedTokenIdsRef.current;
                      const curTokens = tokensRef.current;
                      const layer = e.target.getLayer();
                      if (curSelected.length > 1 && curSelected.includes(token.id) && layer) {
                        curSelected.forEach(id => {
                          if (id === token.id) return;
                          const init = dragStartPositionsRef.current[id];
                          if (!init) return;
                          const node = layer.findOne(`#${id}`);
                          if (node) {
                            node.position({ x: init.x + deltaX, y: init.y + deltaY });
                          }
                        });
                      }
                      layer?.batchDraw();

                      let nextTokens: Token[];
                      if (curSelected.length > 1 && curSelected.includes(token.id)) {
                        nextTokens = curTokens.map(t => {
                          if (curSelected.includes(t.id)) {
                            const init = dragStartPositionsRef.current[t.id] || { x: t.x, y: t.y };
                            return {
                              ...t,
                              x: init.x + deltaX,
                              y: init.y + deltaY
                            };
                          }
                          return t;
                        });
                      } else {
                        nextTokens = curTokens.map(t => t.id === token.id ? { ...t, x: snappedX, y: snappedY } : t);
                      }
                      tokensRef.current = nextTokens;
                      setTokens(nextTokens);

                      // Automated Environmental Hazard Resolver
                      try {
                        if (curSelected.length > 1 && curSelected.includes(token.id)) {
                          curSelected.forEach(id => {
                            const tok = nextTokens.find(t => t.id === id);
                            if (tok) evaluateTokenMove(tok, tok.x, tok.y);
                          });
                        } else {
                          const movedToken = nextTokens.find(t => t.id === token.id) || { ...token, x: snappedX, y: snappedY };
                          evaluateTokenMove(movedToken, snappedX, snappedY);
                        }
                      } catch (hazardErr) {
                        console.warn('[Hazard Movement Check] error:', hazardErr);
                      }
                      const curSlot = activeMapIdRef.current;
                      if (mapsDataRef.current[curSlot]) {
                        mapsDataRef.current[curSlot].tokens = nextTokens;
                      }

                      if (startPos.x !== snappedX || startPos.y !== snappedY) {
                        undoRedo.recordAction({
                          type: 'TOKEN_MOVE',
                          description: `Move ${token.name || 'Token'}`,
                          payload: {
                            tokenId: token.id,
                            tokenName: token.name || 'Token',
                            from: { x: startPos.x, y: startPos.y },
                            to: { x: snappedX, y: snappedY }
                          }
                        });
                      }

                      dragStartPositionsRef.current = {};

                      if (socketRef.current?.connected && (curSlot === liveMapIdRef.current)) {
                        if (curSelected.length > 1 && curSelected.includes(token.id)) {
                          curSelected.forEach(id => {
                            const tok = nextTokens.find(t => t.id === id);
                            if (tok) socketRef.current.emit('MOVE_TOKEN', { id: tok.id, x: tok.x, y: tok.y });
                          });
                        } else {
                          socketRef.current.emit('MOVE_TOKEN', { id: token.id, x: snappedX, y: snappedY });
                        }
                        const syncedTokens = prepareTokensForSync(nextTokens, compendiumMonsters, combatTrackerCombatants);
                        socketRef.current.emit('SYNC_TOKENS', syncedTokens);
                      }
                    }}
                    onDelete={() => {
                      const curTokens = tokensRef.current;
                      const latestToken = curTokens.find(t => t.id === token.id) || token;
                      undoRedo.recordAction({
                        type: 'TOKEN_DELETE',
                        description: `Delete ${latestToken.name || 'Token'}`,
                        payload: { tokens: [latestToken] }
                      });
                      const next = curTokens.filter(t => t.id !== token.id);
                      tokensRef.current = next;
                      setTokens(next);
                      setSelectedTokenIds(prev => prev.filter(id => id !== token.id));
                      const curSlot = activeMapIdRef.current;
                      if (mapsDataRef.current[curSlot]) {
                        mapsDataRef.current[curSlot].tokens = next;
                      }
                      if (socketRef.current?.connected && (curSlot === liveMapIdRef.current)) {
                        const syncedTokens = prepareTokensForSync(next, compendiumMonsters, combatTrackerCombatants);
                        socketRef.current.emit('SYNC_TOKENS', syncedTokens);
                      }
                    }}
                    onContextMenu={(e: any) => {
                      setSelectedTokenIds([]);
                      dmMultiattackQueueRef.current = null;
                      setDmMultiattackQueue(null);
                      setActiveDmMonsterAction(null);
                      setActiveEquippedAsset(null);
                      setAimOrigin(null);
                      setAimCurrent(null);
                      setActiveTokenMenu({ id: token.id, x: e.evt.clientX, y: e.evt.clientY });
                    }}
                  />
                ))}
              </Layer>

              {/* Dynamic JB2A Reticle Layer (Targeting Preview while Aiming) */}
              {activeEquippedAsset && aimOrigin && aimCurrent && (
                <Layer listening={false}>
                  <AimReticle
                    asset={activeEquippedAsset}
                    origin={aimOrigin}
                    current={aimCurrent}
                    gridSize={gridSize}
                    stageScale={stageScale}
                    tokens={tokens}
                    preferredToken={selectedTokenIds.length > 0 ? tokens.find(t => t.id === selectedTokenIds[0]) : null}
                  />
                </Layer>
              )}

              {/* Marquee Selection Layer */}
              {selectionBox?.active && (
                <Layer listening={false}>
                  <Rect
                    x={Math.min(selectionBox.startX, selectionBox.currentX)}
                    y={Math.min(selectionBox.startY, selectionBox.currentY)}
                    width={Math.abs(selectionBox.currentX - selectionBox.startX)}
                    height={Math.abs(selectionBox.currentY - selectionBox.startY)}
                    fill="rgba(245, 158, 11, 0.15)"
                    stroke="#f59e0b"
                    strokeWidth={1.5 / stageScale}
                    dash={[5 / stageScale, 3 / stageScale]}
                  />
                </Layer>
              )}

              {/* Positional / Map Audio Sources Layer */}
              {jukeboxState.mapAudioSources.length > 0 && (
                <Layer>
                  <MapAudioSourcesLayer
                    sources={jukeboxState.mapAudioSources}
                    gridSize={gridSize}
                    isDM={true}
                    onUpdateSource={addOrUpdateMapAudioSource}
                    onSelectSource={() => setShowAudioMixerModal(true)}
                  />
                </Layer>
              )}

              {/* Left-Click Hold Map Ping Radar Layer */}
              <MapPingLayer
                pings={mapPings}
                chargeState={pingChargeState}
                stageScale={stageScale}
                gridSize={gridSize}
              />
            </Stage>
            )}

            {/* Native GPU-Accelerated JB2A DOM Video Overlay Layer */}
            <DomEffectOverlay
              effects={effects}
              setEffects={setEffects}
              stagePos={stagePosRef.current}
              stageScale={stageScaleRef.current}
              gridSize={gridSize}
              tokens={tokens}
              combatants={combatTrackerCombatants}
              activeEquippedAsset={activeEquippedAsset}
              aimOrigin={aimOrigin}
              aimCurrent={(activeEquippedAsset?.isPersistent || activeEquippedAsset?.paradigm === 'aura') ? aimCurrent : null}
              onEffectComplete={handleEffectComplete}
              onDispelEffect={handleDispelEffect}
              onClearTokenAura={handleClearTokenAura}
              onRemoveTokenBubble={handleRemoveTokenBubble}
              isDM={true}
              onInspectEffect={handleInspectEffect}
            />

            {/* Environmental & Animated Map FX Overlay (Uploaded & Generated Maps) */}
            {(() => {
              const { width: mapWidth, height: mapHeight } = getMapDimensions();
              if (mapWidth <= 0 || mapHeight <= 0) return null;

              return (
                <div
                  id="main-animated-fx-overlay"
                  className={`absolute rounded-xl overflow-hidden ${
                    (boardPlacingAnimatedType || showBoardAnimatedControls) && !isShiftPanActive && !isSpacePressed
                      ? 'pointer-events-auto'
                      : 'pointer-events-none'
                  }`}
                  style={{
                    left: `${stagePosRef.current.x}px`,
                    top: `${stagePosRef.current.y}px`,
                    width: `${mapWidth * stageScaleRef.current}px`,
                    height: `${mapHeight * stageScaleRef.current}px`,
                    zIndex: 12
                  }}
                >
                  <AnimatedMapOverlay
                    enabled={boardAnimatedEnabled}
                    features={boardAnimatedFeatures}
                    weatherEffect={boardWeatherEffect}
                    placingType={boardPlacingAnimatedType}
                    placingTemplate={boardPlacingTemplate}
                    showPlacementControls={showBoardAnimatedControls}
                    walls={walls}
                    mapDimensions={mapDimensions}
                    renderCanvas={false}
                    isShiftPressed={isShiftPressed}
                    onDrawingStateChange={setBoardPolygonDrawingState}
                    onPanMap={(dx, dy) => {
                      const stage = stageRef.current;
                      if (stage) {
                        const curPos = stage.position();
                        const nextX = curPos.x + dx;
                        const nextY = curPos.y + dy;
                        stage.position({ x: nextX, y: nextY });
                        stage.batchDraw();
                        stagePosRef.current = { x: nextX, y: nextY };
                        const fx = document.getElementById('main-animated-fx-overlay');
                        if (fx) {
                          fx.style.left = `${nextX}px`;
                          fx.style.top = `${nextY}px`;
                        }
                        const fxWorld = document.getElementById('mistwalker-dom-effects-overlay-world');
                        if (fxWorld) {
                          fxWorld.style.transform = `translate3d(${nextX}px, ${nextY}px, 0) scale(${stageScaleRef.current})`;
                        }
                        setStagePos({ x: nextX, y: nextY });
                      }
                    }}
                    onWheel={(e) => {
                      e.preventDefault();
                      const scaleBy = 1.08;
                      const stage = stageRef.current;
                      if (!stage) return;
                      const oldScale = stage.scaleX();
                      const stageBox = stage.container().getBoundingClientRect();
                      const pointerX = e.clientX - stageBox.left;
                      const pointerY = e.clientY - stageBox.top;

                      const mousePointTo = {
                        x: (pointerX - stage.x()) / oldScale,
                        y: (pointerY - stage.y()) / oldScale,
                      };

                      const newScale = e.deltaY < 0 ? oldScale * scaleBy : oldScale / scaleBy;
                      const clampedScale = Math.max(0.05, Math.min(newScale, 15));
                      const newPos = {
                        x: pointerX - mousePointTo.x * clampedScale,
                        y: pointerY - mousePointTo.y * clampedScale,
                      };
                      stagePosRef.current = newPos;
                      stageScaleRef.current = clampedScale;

                      stage.scale({ x: clampedScale, y: clampedScale });
                      stage.position(newPos);
                      stage.batchDraw();

                      const fx = document.getElementById('main-animated-fx-overlay');
                      if (fx) {
                        const { width: mapW, height: mapH } = mapDimensions;
                        fx.style.left = `${newPos.x}px`;
                        fx.style.top = `${newPos.y}px`;
                        fx.style.width = `${mapW * clampedScale}px`;
                        fx.style.height = `${mapH * clampedScale}px`;
                      }
                      const fxWorld = document.getElementById('mistwalker-dom-effects-overlay-world');
                      if (fxWorld) {
                        fxWorld.style.transform = `translate3d(${newPos.x}px, ${newPos.y}px, 0) scale(${clampedScale})`;
                      }

                      pendingWheelStateRef.current = { scale: clampedScale, pos: newPos };
                      if (wheelRafIdRef.current !== null) {
                        window.clearTimeout(wheelRafIdRef.current);
                      }
                      wheelRafIdRef.current = window.setTimeout(() => {
                        wheelRafIdRef.current = null;
                        if (pendingWheelStateRef.current) {
                          const { scale, pos } = pendingWheelStateRef.current;
                          pendingWheelStateRef.current = null;
                          setStageScale(scale);
                          setStagePos(pos);
                        }
                      }, 120);
                    }}
                    onAddFeature={(newFeat) => {
                      setBoardAnimatedFeatures(prev => [...prev, newFeat]);
                      setBoardAnimatedEnabled(true);
                      if (!boardPlacingTemplate) {
                        setBoardPlacingAnimatedType(null);
                        setBoardPolygonDrawingState(null);
                      }
                      toast.success(`Placed animated ${newFeat.type} on map`);
                    }}
                    onRemoveFeature={(id) => {
                      setBoardAnimatedFeatures(prev => prev.filter(f => f.id !== id));
                    }}
                    onUpdateFeature={(updated) => {
                      setBoardAnimatedFeatures(prev => prev.map(f => f.id === updated.id ? updated : f));
                    }}
                    onFeatureContextMenu={(feature, screenX, screenY) => {
                      setEffectContextMenu({
                        data: { type: 'feature', feature },
                        position: { x: screenX, y: screenY }
                      });
                    }}
                  />
                </div>
              );
            })()}

            {/* Active WebGL2 Subtle Map Shader Quick Controls & Studio Drawer (Works on ANY Battlemap) */}
            {mapType === 'image' && image && (
              <>
                <div className="absolute top-3 right-3 z-40 flex items-center gap-1.5">
                  {activeMapShaderPreset && (
                    <button
                      type="button"
                      onClick={() => setMapShaderEnabled(prev => !prev)}
                      title={`Toggle ${activeMapShaderPreset.name} (synced to Player View)`}
                      className={`px-3 py-1.5 rounded-full text-[11px] font-mono font-semibold backdrop-blur-md border transition-all flex items-center gap-1.5 shadow-lg ${
                        mapShaderEnabled
                          ? 'bg-sky-950/85 border-sky-400/60 text-sky-200 hover:bg-sky-900/90'
                          : 'bg-zinc-950/85 border-zinc-600/60 text-zinc-400 hover:text-zinc-200 hover:border-zinc-400'
                      }`}
                    >
                      <span
                        className={`w-2 h-2 rounded-full ${
                          mapShaderEnabled ? 'bg-sky-400 animate-pulse' : 'bg-zinc-500'
                        }`}
                      />
                      <span>Shader: {mapShaderEnabled ? 'ON' : 'OFF'}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowMapShaderStudio(prev => !prev)}
                    title="Open Map Animation Studio (AI Auto-Animate & Live Shader Controls)"
                    className={`px-3 py-1.5 rounded-full text-[11px] font-mono font-semibold backdrop-blur-md border transition-all flex items-center gap-1.5 shadow-lg ${
                      showMapShaderStudio
                        ? 'bg-indigo-600/90 border-indigo-400 text-white'
                        : 'bg-zinc-950/85 border-sky-500/45 text-sky-200 hover:bg-sky-950/85 hover:border-sky-400'
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5 text-sky-300" />
                    <span>{activeMapShaderPreset ? 'Studio' : 'Animate Map'}</span>
                  </button>
                  {canShowOsmortonDmTutorial && (
                    <button
                      type="button"
                      onClick={() => setShowOsmortonDmTutorial(true)}
                      title="Open Trevor's DM-Only Tutorial & Run Guide for Aboard the Osmorton"
                      className="px-3 py-1.5 rounded-full text-[11px] font-mono font-semibold backdrop-blur-md border transition-all flex items-center gap-1.5 shadow-lg bg-amber-950/85 border-amber-400/60 text-amber-200 hover:bg-amber-900/90 hover:border-amber-300"
                    >
                      <BookOpen className="w-3.5 h-3.5 text-amber-300" />
                      <span>DM Guide</span>
                    </button>
                  )}
                </div>

                {canShowOsmortonDmTutorial && (
                  <OsmortonDmTutorialModal
                    isOpen={showOsmortonDmTutorial}
                    activeSceneTitle={activeSceneInfo?.sceneTitle}
                    onOpenShaderStudio={() => setShowMapShaderStudio(true)}
                    onClose={(dontShowAgain) => {
                      setShowOsmortonDmTutorial(false);
                      if (dontShowAgain) {
                        try {
                          localStorage.setItem('mistwalker_osmorton_dm_tutorial_seen_v1', '1');
                        } catch {}
                      }
                    }}
                  />
                )}

                {(() => {
                  const singleSelectedPoly = selectedTokenIds.length === 1
                    ? tokens.find(t => t.id === selectedTokenIds[0] && Boolean((t as any).polymorphOriginal))
                    : null;
                  if (!singleSelectedPoly) return null;
                  const orig = (singleSelectedPoly as any).polymorphOriginal as PolymorphOriginalSnapshot;
                  return (
                    <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[230] flex items-center gap-2.5 px-4 py-2 rounded-full bg-fuchsia-950/95 border border-fuchsia-400/60 shadow-2xl backdrop-blur-md">
                      <span className="text-xs font-bold text-fuchsia-100">
                        ✨ Polymorphed: <span className="text-white">{orig.polymorphFormName}</span> ({singleSelectedPoly.currentHp ?? singleSelectedPoly.hp}/{singleSelectedPoly.maxHp} HP)
                      </span>
                      <button
                        type="button"
                        onClick={() => revertDmPolymorphById(singleSelectedPoly.id)}
                        title="End Polymorph and restore original token & stats"
                        className="px-2 py-0.5 rounded-full bg-fuchsia-500/30 hover:bg-rose-500/80 border border-fuchsia-300/50 text-white text-xs font-black cursor-pointer transition flex items-center gap-1"
                      >
                        ✕ Revert
                      </button>
                    </div>
                  );
                })()}

                {polymorphPending && (
                  <PolymorphPickerModal
                    isOpen={Boolean(polymorphPending)}
                    onClose={() => setPolymorphPending(null)}
                    targetName={(polymorphPending.targetToken as any)?.polymorphOriginal?.name || polymorphPending.targetToken.name || 'Creature'}
                    targetIsEnemy={Boolean(
                      isMonsterToken(polymorphPending.targetToken) ||
                      polymorphPending.targetToken.isMonster ||
                      polymorphPending.targetToken.category === 'monster'
                    )}
                    isAlreadyPolymorphed={Boolean((polymorphPending.targetToken as any)?.polymorphOriginal)}
                    currentFormName={(polymorphPending.targetToken as any)?.polymorphOriginal?.polymorphFormName}
                    onSelectForm={applyDmPolymorph}
                    onRevertForm={revertDmPolymorph}
                  />
                )}

                <MapShaderStudioPanel
                  isOpen={showMapShaderStudio}
                  onClose={() => setShowMapShaderStudio(false)}
                  enabled={mapShaderEnabled}
                  onToggleEnabled={() => setMapShaderEnabled(prev => !prev)}
                  preset={activeMapShaderPreset}
                  builtInPreset={builtInMapShaderPreset}
                  onChangePreset={(next) => {
                    setCustomMapShaderConfig(next);
                    if (next) setMapShaderEnabled(true);
                  }}
                  pickingFeatureId={pickingShaderFeatureId}
                  onStartPickPosition={setPickingShaderFeatureId}
                  onAiAutoAnimate={handleAiAutoAnimateMap}
                  isAiAnalyzing={isAiAnimatingMap}
                />
              </>
            )}

            {/* Active Placing & Polygon Drawing Banner */}
            {boardPlacingAnimatedType && (() => {
              const isPolygonDraw = (boardPlacingAnimatedType === 'water' || boardPlacingAnimatedType === 'lava') && !boardPlacingTemplate;
              const drawCount = boardPolygonDrawingState?.count || 0;
              const canFinish = boardPolygonDrawingState?.canFinish || false;
              const isWater = boardPlacingAnimatedType === 'water';
              const Icon = isWater ? Waves : Flame;
              const accentColor = isWater ? 'border-cyan-500 text-cyan-200 shadow-[0_0_20px_rgba(6,182,212,0.4)]' : 'border-orange-500 text-orange-200 shadow-[0_0_20px_rgba(249,115,22,0.4)]';

              return (
                <div
                  id="banner-placing-animated-fx"
                  className={`absolute top-4 left-1/2 -translate-x-1/2 z-50 bg-zinc-950/95 border ${accentColor} px-4 py-2 rounded-full backdrop-blur-md flex items-center gap-3 text-xs font-mono font-bold animate-in fade-in slide-in-from-top-3`}
                >
                  <Icon className={`w-4 h-4 shrink-0 animate-pulse ${isWater ? 'text-cyan-400' : 'text-orange-400'}`} />

                  {boardPlacingTemplate ? (
                    <>
                      <span>
                        Stamping modified <span className="uppercase text-amber-300 underline">{boardPlacingAnimatedType}</span> (Radius: {boardPlacingTemplate.radius}%, Intensity: {Math.round((boardPlacingTemplate.intensity || 1) * 100)}%) — Click map to stamp copies
                      </span>
                      <button
                        onClick={() => {
                          setBoardPlacingAnimatedType(null);
                          setBoardPlacingTemplate(null);
                          setBoardPolygonDrawingState(null);
                        }}
                        className="px-2.5 py-0.5 rounded-full bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white transition-colors ml-1 text-[11px]"
                        title="Done / Cancel (Escape)"
                      >
                        Done (Esc)
                      </button>
                    </>
                  ) : isPolygonDraw ? (
                    drawCount > 0 ? (
                      <>
                        <span>
                          Drawing <span className="uppercase text-cyan-300 underline">{boardPlacingAnimatedType}</span>: <span className="bg-zinc-800 border border-zinc-700 px-2 py-0.5 rounded-full text-white">{drawCount} {drawCount === 1 ? 'pt' : 'pts'}</span>
                        </span>
                        <span className="text-zinc-400 font-normal text-[11px] hidden sm:inline flex items-center gap-1">
                          (Hold <kbd className="px-1.5 py-0.5 bg-zinc-800 text-amber-300 rounded border border-zinc-700 font-mono text-[10px]">Shift</kbd> to move map)
                        </span>

                        {/* Finish / Complete Polygon button */}
                        <button
                          onClick={() => {
                            if (canFinish && boardPolygonDrawingState) {
                              boardPolygonDrawingState.finish();
                            }
                          }}
                          disabled={!canFinish}
                          className={`px-3 py-1 rounded-full flex items-center gap-1 font-bold transition-all text-xs ${
                            canFinish
                              ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-[0_0_12px_rgba(16,185,129,0.5)] cursor-pointer'
                              : 'bg-zinc-800/80 text-zinc-500 border border-zinc-700/50 cursor-not-allowed'
                          }`}
                          title={canFinish ? 'Finish and close polygon (↵ Enter or double-click)' : 'Need at least 3 points to complete polygon'}
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>{canFinish ? 'Finish (↵ Enter)' : 'Need ≥ 3 pts'}</span>
                        </button>

                        {/* Undo last vertex */}
                        <button
                          onClick={() => {
                            boardPolygonDrawingState?.undo();
                          }}
                          className="px-2.5 py-1 rounded-full bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white transition-colors text-[11px] flex items-center gap-1"
                          title="Undo last point (Backspace)"
                        >
                          <Undo2 className="w-3 h-3" />
                          <span>Undo</span>
                        </button>

                        {/* Clear drawn points */}
                        <button
                          onClick={() => {
                            boardPolygonDrawingState?.clear();
                          }}
                          className="px-2.5 py-1 rounded-full bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white transition-colors text-[11px]"
                          title="Clear points (Escape)"
                        >
                          Clear
                        </button>

                        {/* Cancel entire placement */}
                        <button
                          onClick={() => {
                            setBoardPlacingAnimatedType(null);
                            setBoardPlacingTemplate(null);
                            setBoardPolygonDrawingState(null);
                          }}
                          className="px-2.5 py-1 rounded-full bg-red-900/60 hover:bg-red-800/80 border border-red-700/50 text-red-200 transition-colors text-[11px]"
                          title="Cancel placement"
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <>
                        <span>
                          Click map to draw <span className="uppercase text-cyan-300 underline">{boardPlacingAnimatedType}</span> polygon
                        </span>
                        <span className="text-zinc-400 font-normal text-[11px] hidden sm:inline flex items-center gap-1">
                          (Hold <kbd className="px-1.5 py-0.5 bg-zinc-800 text-amber-300 rounded border border-zinc-700 font-mono text-[10px]">Shift</kbd> to move map)
                        </span>

                        {/* Quick stamp preset button */}
                        <button
                          onClick={() => {
                            const newFeat: AnimatedFeature = {
                              id: `anim-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
                              type: boardPlacingAnimatedType,
                              x: 50,
                              y: 50,
                              radius: isWater ? 16 : 15,
                              intensity: 1.0,
                              speed: 1.0,
                              rotation: isWater ? 45 : 0,
                              shapePreset: isWater ? 'winding_river' : 'volcanic_chasm',
                              opacity: 1.0
                            };
                            setBoardAnimatedFeatures(prev => [...prev, newFeat]);
                            setBoardAnimatedEnabled(true);
                            setBoardPlacingAnimatedType(null);
                            setBoardPolygonDrawingState(null);
                            toast.success(`Placed preset ${boardPlacingAnimatedType} on map`);
                          }}
                          className="px-2.5 py-0.5 rounded-full bg-cyan-950 hover:bg-cyan-800 border border-cyan-600/70 text-cyan-200 hover:text-white transition-colors text-[11px]"
                          title="Place standard corridor preset at center instead of drawing custom outline"
                        >
                          Stamp Preset
                        </button>

                        <button
                          onClick={() => {
                            setBoardPlacingAnimatedType(null);
                            setBoardPlacingTemplate(null);
                            setBoardPolygonDrawingState(null);
                          }}
                          className="px-2.5 py-0.5 rounded-full bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white transition-colors text-[11px]"
                          title="Done / Cancel (Escape)"
                        >
                          Done (Esc)
                        </button>
                      </>
                    )
                  ) : (
                    <>
                      <span>
                        Click on map to place animated <span className="uppercase text-cyan-300 underline">{boardPlacingAnimatedType}</span>
                      </span>
                      <button
                        onClick={() => {
                          setBoardPlacingAnimatedType(null);
                          setBoardPlacingTemplate(null);
                          setBoardPolygonDrawingState(null);
                        }}
                        className="px-2.5 py-0.5 rounded-full bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white transition-colors ml-1 text-[11px]"
                        title="Done / Cancel (Escape)"
                      >
                        Done (Esc)
                      </button>
                    </>
                  )}
                </div>
              );
            })()}

            {/* Floating DM Spell & Monster Action Aiming Banner (with Touch Cancel Button) */}
            {tool === 'spell_aim' && activeEquippedAsset && (
              <div className="fixed top-4 left-20 right-4 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 z-[140] flex items-center justify-between sm:justify-center gap-3 px-4 py-2 rounded-xl bg-zinc-950/95 border border-amber-500/80 shadow-[0_8px_30px_rgba(0,0,0,0.85)] text-amber-200 font-mono text-xs pointer-events-auto animate-in fade-in duration-150">
                <div className="flex items-center gap-2 truncate">
                  <Sparkles className="w-4 h-4 text-amber-400 animate-pulse shrink-0" />
                  <span className="truncate">
                    Aiming <strong className="text-white">{activeEquippedAsset.name}</strong>
                    <span className="hidden sm:inline text-zinc-400">
                      {aimOrigin ? ' — Tap or drag target on battlemap' : ' — Tap caster or drag to target'}
                    </span>
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setActiveDmMonsterAction(null);
                    setActiveEquippedAsset(null);
                    setAimOrigin(null);
                    setAimCurrent(null);
                    setTool('pan');
                  }}
                  className="px-2.5 py-1 rounded-lg bg-rose-950/80 border border-rose-500/50 hover:bg-rose-900 text-rose-200 hover:text-white transition-colors cursor-pointer text-[11px] font-bold flex items-center gap-1 shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Cancel</span>
                </button>
              </div>
            )}

            {/* Selected Objects Floating Toolbar */}
            {selectedTokenIds.length > 0 && (() => {
              const singleSelectedToken = selectedTokenIds.length === 1
                ? tokens.find(t => t.id === selectedTokenIds[0])
                : null;

              const isMonster = singleSelectedToken && !singleSelectedToken.isCondition && !singleSelectedToken.allyId && (
                singleSelectedToken.isMonster === true ||
                singleSelectedToken.category === 'monster' ||
                singleSelectedToken.isPlayer === false ||
                isMonsterToken(singleSelectedToken)
              );

              // If single monster is selected (via left-click, and not showing the right-click context menu), render the tactical DmMonsterDock
              if (singleSelectedToken && isMonster && !activeTokenMenu) {
                const dmMonsterHudData = memoizedDmMonsterHudData || buildDmMonsterHudData(singleSelectedToken, compendiumMonsters);
                if (dmMonsterHudData) {
                  return (
                    <DmMonsterDock
                      hudData={dmMonsterHudData}
                      onSelectAction={handleSelectDmMonsterAction}
                      onQuickRollAction={handleQuickRollDmMonsterAction}
                      onRollToHit={handleRollDmMonsterToHit}
                      onRollDamage={handleRollDmMonsterDamage}
                      onRollSaveDc={handleRollDmMonsterSaveDc}
                      onRollAbilityCheck={handleRollDmMonsterAbilityCheck}
                      onRollSavingThrow={handleRollDmMonsterSavingThrow}
                      onRollInitiative={handleRollDmMonsterInitiative}
                      onRollPerception={handleRollDmMonsterPerception}
                      onInspectAc={handleInspectDmMonsterAc}
                      onInspectSpeed={handleInspectDmMonsterSpeed}
                      onTargetSelf={handleDmTargetSelf}
                      activeTargetingAction={activeDmMonsterAction}
                      multiattackProgress={
                        dmMultiattackQueue
                          ? {
                              current: dmMultiattackQueue.currentIndex + 1,
                              total: dmMultiattackQueue.actions.length,
                              parentName: dmMultiattackQueue.parentName
                            }
                          : null
                      }
                      onCancelTargeting={() => {
                        dmMultiattackQueueRef.current = null;
                        setDmMultiattackQueue(null);
                        setActiveDmMonsterAction(null);
                        setActiveEquippedAsset(null);
                        setAimOrigin(null);
                        setAimCurrent(null);
                        setTool('pan');
                      }}
                      onDeselectToken={() => {
                        setSelectedTokenIds([]);
                        dmMultiattackQueueRef.current = null;
                        setDmMultiattackQueue(null);
                        setActiveDmMonsterAction(null);
                        setActiveEquippedAsset(null);
                        setAimOrigin(null);
                        setAimCurrent(null);
                      }}
                      onModifyHp={handleModifyMonsterHp}
                      onModifyTempHp={handleModifyMonsterTempHp}
                      onToggleRecharge={handleToggleMonsterRecharge}
                      onRollRecharge={handleRollDmMonsterRecharge}
                      onConsumeSpellSlot={handleConsumeMonsterSpellSlot}
                      onRestoreSpellSlot={handleRestoreMonsterSpellSlot}
                      onUseLegendaryAction={handleUseMonsterLegendaryAction}
                      onResetLegendaryActions={handleResetMonsterLegendaryActions}
                      elevation={singleSelectedToken.elevation || 0}
                      isFlying={Boolean(singleSelectedToken.isFlying)}
                      onUpdateFlight={(updates) => handleUpdateSelectedFlight(updates)}
                      onInspectRule={(ruleName, kind) => {
                        const rule = lookupDndRuleDetails(ruleName, (kind as any) || 'action');
                        if (rule) setInspectedRuleEntry(rule);
                      }}
                      isAutoRollDiceEnabled={isDmAutoRollEnabled}
                      onToggleAutoRollDice={handleToggleDmAutoRoll}
                    />
                  );
                }
              }

              const isRenamingSingle = Boolean(singleSelectedToken && editingTokenNameId === singleSelectedToken.id);
              const isRenamingBatch = editingTokenNameId === 'batch';

              return (
                <div
                  id="selected-objects-floating-hud"
                  className="absolute bottom-8 max-md:bottom-4 left-1/2 max-md:left-[calc(50%+32px)] -translate-x-1/2 z-50 bg-zinc-950/95 backdrop-blur-md border border-amber-500/60 rounded-2xl px-4 py-2.5 max-md:px-2.5 max-md:py-2 flex max-md:flex-wrap max-md:justify-center max-md:max-w-[calc(100vw-80px)] items-center gap-3 max-md:gap-1.5 shadow-[0_8px_32px_rgba(0,0,0,0.8)] text-xs font-mono animate-in fade-in slide-in-from-bottom-3 duration-200"
                >
                  <div className="flex items-center gap-2 pr-3 border-r border-zinc-800">
                    <MousePointer className="w-4 h-4 text-amber-400 shrink-0" />
                    {isRenamingSingle && singleSelectedToken ? (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          handleSaveTokenName(singleSelectedToken.id);
                        }}
                        className="flex items-center gap-1.5"
                      >
                        <input
                          id="input-token-rename-inline"
                          type="text"
                          value={editingTokenNameText}
                          onChange={(e) => setEditingTokenNameText(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Escape') {
                              e.stopPropagation();
                              setEditingTokenNameId(null);
                            }
                          }}
                          autoFocus
                          onBlur={() => {
                            if (editingTokenNameText.trim()) {
                              handleSaveTokenName(singleSelectedToken.id);
                            } else {
                              setEditingTokenNameId(null);
                            }
                          }}
                          className="bg-zinc-900 border border-amber-500 text-amber-200 font-bold px-2 py-0.5 rounded text-xs focus:outline-none focus:ring-1 focus:ring-amber-400 w-36 sm:w-48 font-mono"
                          placeholder="Token name..."
                        />
                        <button
                          id="btn-save-token-name"
                          type="submit"
                          onMouseDown={(e) => e.preventDefault()}
                          className="p-1 rounded bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 hover:text-white transition-colors"
                          title="Save Name (Enter)"
                        >
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                        </button>
                        <button
                          id="btn-cancel-token-name"
                          type="button"
                          onClick={() => setEditingTokenNameId(null)}
                          className="p-1 rounded hover:bg-zinc-800 text-zinc-400 hover:text-white transition-colors"
                          title="Cancel (Escape)"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </form>
                    ) : isRenamingBatch ? (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          handleSaveBatchTokenNames();
                        }}
                        className="flex items-center gap-1.5"
                      >
                        <input
                          id="input-token-rename-batch"
                          type="text"
                          value={editingTokenNameText}
                          onChange={(e) => setEditingTokenNameText(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Escape') {
                              e.stopPropagation();
                              setEditingTokenNameId(null);
                            }
                          }}
                          autoFocus
                          onBlur={() => {
                            if (editingTokenNameText.trim()) {
                              handleSaveBatchTokenNames();
                            } else {
                              setEditingTokenNameId(null);
                            }
                          }}
                          className="bg-zinc-900 border border-amber-500 text-amber-200 font-bold px-2 py-0.5 rounded text-xs focus:outline-none focus:ring-1 focus:ring-amber-400 w-36 sm:w-48 font-mono"
                          placeholder="Base name (e.g. Goblin)..."
                        />
                        <button
                          id="btn-save-batch-token-name"
                          type="submit"
                          onMouseDown={(e) => e.preventDefault()}
                          className="p-1 rounded bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 hover:text-white transition-colors"
                          title="Save Batch Names (Enter)"
                        >
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                        </button>
                        <button
                          id="btn-cancel-batch-token-name"
                          type="button"
                          onClick={() => setEditingTokenNameId(null)}
                          className="p-1 rounded hover:bg-zinc-800 text-zinc-400 hover:text-white transition-colors"
                          title="Cancel (Escape)"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </form>
                    ) : (
                      <button
                        id="btn-rename-token-bottom-menu"
                        type="button"
                        onClick={() => {
                          if (singleSelectedToken) {
                            handleStartRenameToken(singleSelectedToken.id, singleSelectedToken.name);
                          } else {
                            setEditingTokenNameId('batch');
                            setEditingTokenNameText('');
                          }
                        }}
                        className="group flex items-center gap-1.5 px-2 py-1 -my-1 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 hover:border-amber-400/60 transition-all text-left cursor-pointer"
                        title={singleSelectedToken ? "Click on object name to change name" : "Click to batch rename selected tokens"}
                      >
                        <span className="font-bold text-amber-300 group-hover:text-amber-100 max-w-[150px] sm:max-w-[220px] truncate border-b border-dashed border-amber-500/40 group-hover:border-amber-300">
                          {singleSelectedToken ? singleSelectedToken.name : `${selectedTokenIds.length} Items Selected`}
                        </span>
                        <Edit2 className="w-3 h-3 text-amber-400/70 group-hover:text-amber-300 group-hover:scale-110 transition-transform shrink-0" />
                      </button>
                    )}
                  </div>

                  {/* Nudge controls */}
                  <div className="flex items-center gap-1">
                    <span className="text-[10px] text-zinc-500 uppercase font-sans">Nudge:</span>
                    <button
                      onClick={() => handleNudgeSelected(0, -1)}
                      className="p-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white transition-all"
                      title="Move Up (Arrow Up)"
                    >
                      <ChevronUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleNudgeSelected(0, 1)}
                      className="p-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white transition-all"
                      title="Move Down (Arrow Down)"
                    >
                      <ChevronDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleNudgeSelected(-1, 0)}
                      className="p-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white transition-all"
                      title="Move Left (Arrow Left)"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleNudgeSelected(1, 0)}
                      className="p-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white transition-all"
                      title="Move Right (Arrow Right)"
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Flight & Altitude Controls */}
                  <div className="flex items-center gap-1 pl-2 border-l border-zinc-800">
                    <button
                      type="button"
                      onClick={() => {
                        const curFly = singleSelectedToken ? Boolean(singleSelectedToken.isFlying) : false;
                        const curElev = singleSelectedToken ? (Number(singleSelectedToken.elevation) || 0) : 0;
                        const nextFly = !curFly;
                        const nextElev = nextFly && curElev === 0 ? 15 : (!nextFly ? 0 : curElev);
                        handleUpdateSelectedFlight({ isFlying: nextFly, elevation: nextElev });
                      }}
                      className={`px-2 py-1 rounded-lg font-bold text-[11px] flex items-center gap-1 transition-all cursor-pointer border ${
                        singleSelectedToken?.isFlying
                          ? 'bg-sky-500/25 text-sky-300 border-sky-400/70 shadow-[0_0_12px_rgba(56,189,248,0.35)]'
                          : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-300 border-zinc-700'
                      }`}
                      title="Toggle Flying Animation & Spectral Wings"
                    >
                      <span>🪽</span>
                      <span>{singleSelectedToken?.isFlying ? 'Flying' : 'Fly'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleUpdateSelectedFlight({ deltaElevation: -5 })}
                      className="px-1.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white font-bold text-[10px] transition-all cursor-pointer"
                      title="Lower Altitude -5 ft (Alt + Down or [)"
                    >
                      -5
                    </button>
                    <button
                      type="button"
                      onClick={() => handleUpdateSelectedFlight({ elevation: 0, isFlying: false })}
                      className={`px-2 py-1 rounded-lg font-bold text-[10px] transition-all cursor-pointer border ${
                        (singleSelectedToken?.elevation || 0) !== 0
                          ? 'bg-sky-950/90 text-sky-300 border-sky-500/50'
                          : 'bg-zinc-900 text-zinc-400 border-zinc-800 hover:text-white'
                      }`}
                      title="Click to land / reset height to 0 ft"
                    >
                      {(singleSelectedToken?.elevation || 0) > 0
                        ? `+${singleSelectedToken?.elevation}ft`
                        : `${singleSelectedToken?.elevation || 0}ft`}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleUpdateSelectedFlight({ deltaElevation: 5 })}
                      className="px-1.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-sky-300 hover:text-white font-bold text-[10px] transition-all cursor-pointer"
                      title="Raise Altitude +5 ft (Alt + Up or ])"
                    >
                      +5
                    </button>
                  </div>

                  {/* Duplicate */}
                  <button
                    onClick={handleDuplicateSelected}
                    className="px-2.5 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white font-bold text-[11px] flex items-center gap-1.5 transition-all"
                    title="Duplicate Selected Items"
                  >
                    <Copy className="w-3.5 h-3.5 text-zinc-400" />
                    Duplicate
                  </button>

                  {/* Delete */}
                  <button
                    onClick={handleDeleteSelected}
                    className="px-2.5 py-1.5 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-red-400 border border-red-500/30 font-bold text-[11px] flex items-center gap-1 transition-all"
                    title="Delete Selected Items (Delete or Backspace)"
                  >
                    <Trash2 className="w-3 h-3" />
                    Delete
                  </button>

                  {/* Deselect */}
                  <button
                    onClick={() => setSelectedTokenIds([])}
                    className="p-1.5 rounded-lg text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800 transition-all"
                    title="Deselect (Escape)"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })()}

            {/* Zoom Controls Overlay */}
            <div className="absolute bottom-8 right-8 max-md:bottom-4 max-md:right-3 flex flex-col gap-2 max-md:gap-1.5 z-50 pointer-events-auto">
              <button 
                onClick={() => setMapRotation((prev) => (prev + 90) % 360)}
                className="p-3 max-md:p-2 bg-zinc-900/80 backdrop-blur border border-zinc-700 rounded-full text-zinc-300 hover:text-white transition-all shadow-xl"
                title="Rotate Map 90°"
              >
                <RotateCcw className="w-6 h-6 max-md:w-5 max-md:h-5" />
              </button>
              <button 
                onClick={zoomIn}
                className="p-3 max-md:p-2 bg-zinc-900/80 backdrop-blur border border-zinc-700 rounded-full text-zinc-300 hover:text-white transition-all shadow-xl"
              >
                <ZoomIn className="w-6 h-6 max-md:w-5 max-md:h-5" />
              </button>
              <button 
                onClick={zoomOut}
                className="p-3 max-md:p-2 bg-zinc-900/80 backdrop-blur border border-zinc-700 rounded-full text-zinc-300 hover:text-white transition-all shadow-xl"
              >
                <ZoomOut className="w-6 h-6 max-md:w-5 max-md:h-5" />
              </button>
              <button 
                onClick={() => fitWholeMapToScreen()}
                className="p-3 max-md:p-2 bg-zinc-900/80 backdrop-blur border border-zinc-700 rounded-full text-amber-400 hover:text-amber-200 hover:border-amber-500/50 transition-all shadow-xl"
                title="Fit Entire Map in DM View"
              >
                <Scan className="w-6 h-6 max-md:w-5 max-md:h-5" />
              </button>
            </div>

            {/* Status Bar */}
            <div className="hidden md:flex absolute bottom-8 left-8 px-4 py-2 bg-zinc-900/80 backdrop-blur border border-zinc-700 rounded-lg text-[10px] font-mono text-zinc-500 uppercase tracking-widest items-center gap-4">
              <div className="flex items-center gap-2">
                <div className={`w-2 h-2 rounded-full ${tool === 'reveal' ? 'bg-emerald-500 animate-pulse' : 'bg-zinc-700'}`} />
                <span>Tool: {tool}</span>
              </div>
              <div className="w-px h-3 bg-zinc-700" />
              <span>Scale: {Math.round(stageScale * 100)}%</span>
              <div className="w-px h-3 bg-zinc-700" />
              <span>Reveals: {reveals.length}</span>
              <div className="w-px h-3 bg-zinc-700" />
              <span className="text-emerald-500">27x15 Grid Active</span>
            </div>
          </div>
        )}


      {showCinematicMapGenerator && (
        <React.Suspense fallback={null}>
          <MapGenerator 
            onClose={() => setShowCinematicMapGenerator(false)} 
            onOpenApiKeyModal={() => setShowApiKeyModal(true)}
            onApply={(url, briefing, genFeatures, genWeather, genSizePreset, walls, canvasSize) => {
              setImageFile(url);
              setMapType('image');
              setReveals([]);
              setPolygonReveals([]);
              setTokens([]);
              setGridOffsetX(0);
              setGridOffsetY(0);
              if (walls && walls.length > 0) {
                setWalls(walls);
              } else {
                setWalls([]);
              }
              if (briefing?.readAloud) {
                setAIVoiceScript(briefing.readAloud);
              }
              if (genFeatures && genFeatures.length > 0) {
                setBoardAnimatedFeatures(genFeatures);
                setBoardAnimatedEnabled(true);
              }
              if (genWeather && genWeather !== 'none') {
                setBoardWeatherEffect(genWeather);
              }
              if (canvasSize && canvasSize.cellPx > 0) {
                setGridSize(canvasSize.cellPx);
                setGridVisible(true);
              } else if (genSizePreset && genSizePreset !== 'custom') {
                const preset = MAP_SIZE_PRESETS[genSizePreset];
                const newGrid = Math.round(1920 / preset.width);
                setGridSize(newGrid);
                setGridVisible(true);
              }
              setShowCinematicMapGenerator(false);
              if (walls && walls.length > 0) {
                const numDoors = walls.filter(w => w.wallType === 'door').length;
                const numWalls = walls.length - numDoors;
                toast.success(`Overhead 1" grid battlemap applied with ${numWalls} walls and ${numDoors} doors!`);
              } else {
                toast.success("Battlemap and animated FX applied to the board!");
              }
            }}
          />
        </React.Suspense>
      )}

      {/* Gemini API Key Modal */}
      {showApiKeyModal && (
        <ApiKeyModal
          isOpen={showApiKeyModal}
          onClose={() => setShowApiKeyModal(false)}
          onKeySaved={() => setHasApiKey(true)}
        />
      )}

      {/* Settings & Secrets Vault Modal */}
      {showSettingsModal && (
        <React.Suspense fallback={null}>
          <SettingsModal
            isOpen={showSettingsModal}
            onClose={() => {
              setShowSettingsModal(false);
              checkApiKeyStatus().then(status => {
                setHasApiKey(status.hasKey);
              });
            }}
            initialTab={settingsInitialTab}
          />
        </React.Suspense>
      )}

      {showCombatTracker && (
        <CombatTracker 
          onClose={() => setShowCombatTracker(false)}
          autoApplyMonsterDamage={autoApplyMonsterDamage}
          onToggleAutoApplyMonsterDamage={handleToggleAutoApplyMonsterDamage} 
          onPromptRollInitiative={handlePromptRollInitiative}
          onOpenCriticalHitsModal={() => setShowCriticalHitsModal(true)}
          combatants={combatTrackerCombatants}
          setCombatants={setCombatTrackerCombatants}
          round={combatTrackerRound}
          setRound={setCombatTrackerRound}
          turnIndex={combatTrackerTurnIndex}
          setTurnIndex={setCombatTrackerTurnIndex}
          isMinimized={isCombatTrackerMinimized}
          setIsMinimized={setIsCombatTrackerMinimized}
          tokens={tokens}
          onUpdateToken={(id, updates) => {
            const matchedComb = combatTrackerCombatants.find(c => c.id === id || (c as any).tokenId === id);
            setTokens(prev => prev.map(t => {
              const isMatch = t.id === id ||
                (matchedComb && ((matchedComb as any).tokenId === t.id || (matchedComb.name && t.name && matchedComb.name.toLowerCase().trim() === t.name.toLowerCase().trim())));
              return isMatch ? { ...t, ...updates } : t;
            }));
          }}
          onPanToToken={(id) => setSelectedTokenIds([id])}
        />
      )}

      {/* 3D Physics Dice Table Overlay */}
      <DiceTableOverlay
        socket={socketInstance || socketRef.current}
        onCriticalHit={() => triggerShake(true)}
      />

      {/* Lore Ledger Modal/Panel - REMOVED */}
      {false && (
        <div className="fixed inset-y-0 right-0 w-[450px] bg-zinc-950 border-l border-orange-500/30 shadow-2xl z-[100] flex flex-col animate-in slide-in-from-right">
          <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-orange-500 to-amber-500" />
          
          <div className="p-6 pb-0 flex items-center justify-between border-b border-zinc-800">
            <div>
              <h2 className="text-xl font-bold text-white flex items-center gap-2 mb-1">
                <Book className="w-5 h-5 text-orange-400" />
                Lore Ledger
              </h2>
              <p className="text-[10px] text-zinc-500 font-mono uppercase tracking-widest mb-4">World Bible & RAG Context</p>
            </div>
            <button
              onClick={() => setShowLoreLedger(false)}
              className="p-2 text-zinc-500 hover:text-white rounded-xl hover:bg-zinc-900 transition-colors self-start"
            >
              <RotateCcw className="w-5 h-5 rotate-45" />
            </button>
          </div>

          <div className="flex px-6 pt-4 border-b border-zinc-800">
            <button
              onClick={() => setLoreTab('sources')}
              className={`pb-3 px-4 font-bold text-sm tracking-wide transition-colors border-b-2 ${loreTab === 'sources' ? 'border-orange-500 text-orange-400' : 'border-transparent text-zinc-500 hover:text-zinc-300'}`}
            >
              Knowledge Base
            </button>
            <button
              onClick={() => setLoreTab('chat')}
              className={`pb-3 px-4 font-bold text-sm tracking-wide transition-colors border-b-2 ${loreTab === 'chat' ? 'border-orange-500 text-orange-400' : 'border-transparent text-zinc-500 hover:text-zinc-300'}`}
            >
              Ask the Oracle
            </button>
          </div>

          <div className="flex-1 overflow-y-auto overflow-x-hidden flex flex-col relative custom-scrollbar-red">
            {loreTab === 'sources' && (
              <div className="p-6 flex flex-col gap-6">
                <div className="flex flex-col gap-2">
                  <h3 className="text-sm font-bold text-white mb-2">Sources ({loreSources.length})</h3>
                  {loreSources.length === 0 ? (
                    <div className="p-4 rounded-xl border border-dashed border-zinc-700 text-zinc-500 text-xs text-center">
                      No lore added yet. Upload PDFs or add text below.
                    </div>
                  ) : (
                    <div className="flex flex-col gap-2">
                      {loreSources.map(src => (
                        <div key={src.id} className="flex items-center justify-between p-3 rounded-lg bg-zinc-900/50 border border-zinc-800">
                          <div className="flex items-center gap-3">
                            <div className={`p-2 rounded-lg ${src.type === 'pdf' ? 'bg-red-500/10 text-red-400' : 'bg-blue-500/10 text-blue-400'}`}>
                              {src.type === 'pdf' ? <Book className="w-4 h-4" /> : <SquareIcon className="w-4 h-4" />}
                            </div>
                            <span className="text-sm text-zinc-300 font-medium truncate max-w-[200px]">{src.name}</span>
                          </div>
                          <button
                            onClick={() => setLoreSources(loreSources.filter(s => s.id !== src.id))}
                            className="text-zinc-600 hover:text-red-400 p-1"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex flex-col gap-4 pt-4 border-t border-zinc-800">
                  <h3 className="text-sm font-bold text-white">Add Lore Note</h3>
                  <input
                    type="text"
                    value={newLoreTitle}
                    onChange={e => setNewLoreTitle(e.target.value)}
                    placeholder="Note Title (e.g., 'NPC: Bob')"
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-white focus:border-orange-500/50"
                  />
                  <textarea
                    value={newLoreText}
                    onChange={e => setNewLoreText(e.target.value)}
                    placeholder="Note Content..."
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-3 text-sm text-white resize-y min-h-[100px] focus:border-orange-500/50"
                  />
                  <button
                    onClick={handleAddTextLore}
                    disabled={!newLoreTitle.trim() || !newLoreText.trim()}
                    className="py-2 rounded-lg bg-zinc-800 text-zinc-300 font-bold text-sm hover:text-white hover:bg-zinc-700 disabled:opacity-50"
                  >
                    Save Note
                  </button>
                  
                  <div className="relative mt-2">
                    <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-zinc-800"></div></div>
                    <div className="relative flex justify-center"><span className="bg-zinc-950 px-2 text-xs text-zinc-600 uppercase font-bold">OR</span></div>
                  </div>

                  <label className="flex items-center justify-center gap-2 py-3 rounded-lg border-2 border-dashed border-zinc-700 bg-zinc-900/30 text-zinc-400 hover:text-orange-400 hover:border-orange-500/30 hover:bg-orange-500/5 cursor-pointer transition-colors group">
                    <Upload className="w-5 h-5 group-hover:-translate-y-1 transition-transform" />
                    <span className="text-sm font-bold">Upload PDF Document</span>
                    <input type="file" accept="application/pdf" className="hidden" onChange={handleAddPdfLore} />
                  </label>
                </div>
              </div>
            )}

            {loreTab === 'chat' && (
              <div className="flex-1 flex flex-col h-full">
                <div className="flex-1 p-6 overflow-y-auto flex flex-col gap-4">
                  {loreHistory.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full text-center text-zinc-500 gap-4 opacity-50">
                      <Book className="w-16 h-16 text-zinc-700" />
                      <p className="text-sm">Ask the Lore Master anything about your specific campaign.</p>
                    </div>
                  ) : (
                    loreHistory.map((msg, i) => (
                      <div key={i} className={`flex flex-col max-w-[85%] ${msg.role === 'user' ? 'self-end bg-orange-500/20 text-orange-100 border border-orange-500/30 rounded-t-2xl rounded-bl-2xl px-4 py-3' : 'self-start bg-zinc-900 text-zinc-300 border border-zinc-800 rounded-t-2xl rounded-br-2xl px-4 py-3 shadow-lg'}`}>
                        <div className="text-sm font-serif leading-relaxed whitespace-pre-wrap flex-1">
                          {msg.parts[0]?.text}
                        </div>
                        {msg.role === 'model' && msg.parts[0]?.text && (
                          <div className="mt-2 flex justify-end">
                            <button
                              onClick={() => playTTS(msg.parts[0]?.text || '', 'Kore')}
                              disabled={isPlayingAudio}
                              className={`p-1 rounded-lg transition-colors ${isPlayingAudio ? 'text-orange-500/30 cursor-not-allowed' : 'text-zinc-500 hover:text-orange-400 hover:bg-zinc-800'}`}
                              title="Read Aloud"
                            >
                              <Volume2 className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </div>
                    ))
                  )}
                  {isLoreChatting && (
                    <div className="self-start flex gap-2 p-3 bg-zinc-900 border border-zinc-800 rounded-2xl">
                      <div className="w-2 h-2 rounded-full bg-orange-500/50 animate-bounce" />
                      <div className="w-2 h-2 rounded-full bg-orange-500/50 animate-bounce" style={{ animationDelay: '0.1s' }} />
                      <div className="w-2 h-2 rounded-full bg-orange-500/50 animate-bounce" style={{ animationDelay: '0.2s' }} />
                    </div>
                  )}
                  {loreError && (
                    <div className="self-center p-3 bg-red-500/10 text-red-400 border border-red-500/20 rounded-xl text-xs font-mono max-w-[90%] text-center">
                      {loreError}
                    </div>
                  )}
                </div>
                
                <div className="p-4 bg-zinc-950 border-t border-zinc-800 shrink-0">
                  <form onSubmit={handleLoreChatSubmit} className="flex gap-2 relative">
                    <input
                      type="text"
                      value={loreChatInput}
                      onChange={e => setLoreChatInput(e.target.value)}
                      placeholder="Consult the Oracle..."
                      disabled={isLoreChatting}
                      className="flex-1 bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-orange-500/50 disabled:opacity-50"
                    />
                    <button
                      type="submit"
                      disabled={!loreChatInput.trim() || isLoreChatting}
                      className="px-4 bg-orange-500 hover:bg-orange-400 text-white rounded-xl font-bold shadow-lg shadow-orange-500/20 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center shrink-0"
                    >
                      <Sparkles className="w-5 h-5" />
                    </button>
                  </form>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* AI Describe Result Panel */}
      {(isAiDescribingLoading || aiDescribeResult || aiDescribeError) && (
        <div className="fixed bottom-12 right-12 w-96 bg-zinc-950/90 backdrop-blur-xl border border-indigo-500/30 rounded-2xl shadow-2xl z-[150] overflow-hidden animate-in slide-in-from-bottom-5">
          <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-indigo-500 to-purple-500" />
          <div className="p-5">
            <div className="flex justify-between items-start mb-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Scan className="w-4 h-4 text-indigo-400" />
                Dungeon Master Vision
              </h3>
              <button
                onClick={() => {
                  setAiDescribeResult(null);
                  setAiDescribeError(null);
                  setAiDescribeRect(null);
                }}
                className="text-zinc-500 hover:text-white font-mono text-xs px-2 py-1 bg-zinc-900 rounded-lg"
              >
                CLOSE
              </button>
            </div>
            
            <div className="text-sm text-zinc-300 leading-relaxed font-serif">
              {isAiDescribingLoading && (
                <div className="flex items-center gap-3 py-4 text-indigo-300 font-mono text-xs">
                  <div className="w-4 h-4 rounded-full border-2 border-indigo-500 border-t-transparent animate-spin shrink-0" />
                  Observing the area...
                </div>
              )}
              {aiDescribeError && (
                <div className="text-red-400 font-mono text-xs p-3 bg-red-500/10 rounded-xl">
                  {aiDescribeError}
                </div>
              )}
              {aiDescribeResult && !isAiDescribingLoading && (
                <div className="space-y-4">
                  <div className="p-3 bg-zinc-900/50 rounded-xl border border-zinc-800 italic">
                    "{aiDescribeResult}"
                  </div>
                  <div className="flex items-center gap-2">
                    <select 
                      className="bg-zinc-800 border border-zinc-700 rounded-lg text-[10px] text-zinc-300 px-2 py-1 focus:outline-none focus:border-indigo-500"
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val === 'dm') return;
                        const token = tokens.find(t => t.id === val);
                        if (token) {
                           // Set voice or just use it on click
                        }
                      }}
                      id="speaker-select"
                    >
                      <option value="dm">Narrator (Default)</option>
                      {tokens.filter(t => t.voice && !t.isCondition).map(t => (
                        <option key={t.id} value={t.id}>{t.name} ({t.voice})</option>
                      ))}
                    </select>
                    <button
                      onClick={() => {
                        const select = document.getElementById('speaker-select') as HTMLSelectElement;
                        const speakerId = select.value;
                        const voice = speakerId === 'dm' ? 'Kore' : tokens.find(t => t.id === speakerId)?.voice;
                        playTTS(aiDescribeResult, voice);
                      }}
                      disabled={isPlayingAudio}
                      className="flex-1 flex items-center justify-center gap-2 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold transition-all shadow-lg active:scale-95 disabled:opacity-50"
                    >
                      {isPlayingAudio ? (
                        <div className="w-3 h-3 rounded-full border-2 border-white border-t-transparent animate-spin" />
                      ) : <Volume2 className="w-4 h-4" />}
                      {isPlayingAudio ? 'SPEAKING...' : 'NARRATE'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Autonomous AI DM Panel - REMOVED */}
      {false && (
        <div className="fixed top-24 right-12 w-[400px] h-[600px] bg-zinc-950/95 backdrop-blur-xl border border-rose-500/30 rounded-2xl shadow-2xl z-[140] flex flex-col overflow-hidden animate-in slide-in-from-right-8">
          <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-rose-500 to-orange-500" />
          <div className="p-4 border-b border-zinc-800 flex justify-between items-center bg-zinc-900/50">
            <div className="flex flex-col">
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-rose-400" />
                Autonomous Auto-DM
              </h2>
              <div className="flex items-center gap-2 mt-1">
                <button 
                  onClick={() => setUseRulesEngine(!useRulesEngine)}
                  className={`text-[9px] px-1.5 py-0.5 rounded border transition-all font-mono uppercase tracking-tighter ${useRulesEngine ? 'bg-emerald-500/20 border-emerald-500 text-emerald-400' : 'bg-zinc-800 border-zinc-700 text-zinc-500'}`}
                >
                  Strict Ref: {useRulesEngine ? 'ON' : 'OFF'}
                </button>
              </div>
            </div>
            <button
              onClick={() => setShowAutoDM(false)}
              className="text-zinc-500 hover:text-white transition-colors"
            >
              <RotateCcw className="w-4 h-4 rotate-45" />
            </button>
          </div>
          
          <div className="flex-1 p-4 overflow-y-auto flex flex-col gap-4 custom-scrollbar-orange relative">
            {atmosphere.ambientSound && (
              <div className="sticky top-0 z-10 p-2 bg-indigo-500/10 border border-indigo-500/20 rounded-lg flex items-center gap-2 mb-2 animate-in fade-in slide-in-from-top-2">
                <Volume2 className="w-3 h-3 text-indigo-400 animate-pulse" />
                <span className="text-[10px] font-mono text-indigo-300 uppercase tracking-widest truncate">
                  Atmosphere: {atmosphere.ambientSound}
                </span>
                <button 
                  onClick={() => setAtmosphere(prev => ({ ...prev, ambientSound: '' }))}
                  className="ml-auto text-indigo-500 hover:text-indigo-300"
                >
                  <RotateCcw className="w-3 h-3" />
                </button>
              </div>
            )}
            
            {autoDMHistory.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-center text-zinc-500 gap-4 opacity-50">
                <Users className="w-12 h-12 text-zinc-700" />
                <p className="text-sm font-mono">I am connected to the map state.<br/>Tell me what the players do!</p>
              </div>
            ) : (
              autoDMHistory.map((msg, i) => (
                <div key={i} className={`flex flex-col max-w-[90%] ${msg.role === 'user' ? 'self-end bg-rose-500/20 text-rose-100 border border-rose-500/30 rounded-t-2xl rounded-bl-2xl px-4 py-3' : 'self-start bg-zinc-900 text-zinc-300 border border-zinc-800 rounded-t-2xl rounded-br-2xl px-4 py-3 shadow-lg'}`}>
                  <div className="text-sm font-serif leading-relaxed whitespace-pre-wrap">
                    {msg.text}
                  </div>
                </div>
              ))
            )}
            {isAutoDMThinking && (
              <div className="self-start flex gap-2 p-3 bg-zinc-900 border border-zinc-800 rounded-2xl">
                <div className="w-2 h-2 rounded-full bg-rose-500/50 animate-bounce" />
                <div className="w-2 h-2 rounded-full bg-rose-500/50 animate-bounce" style={{ animationDelay: '0.1s' }} />
                <div className="w-2 h-2 rounded-full bg-rose-500/50 animate-bounce" style={{ animationDelay: '0.2s' }} />
              </div>
            )}
          </div>
          
          <div className="p-4 bg-zinc-950 border-t border-zinc-800 shrink-0">
            <form onSubmit={handleAutoDMSubmit} className="flex gap-2">
              <input
                type="text"
                value={autoDMChatInput}
                onChange={e => setAutoDMChatInput(e.target.value)}
                placeholder="What do the players do?"
                disabled={isAutoDMThinking}
                className="flex-1 bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-rose-500/50 disabled:opacity-50"
              />
              <button
                type="submit"
                disabled={!autoDMChatInput.trim() || isAutoDMThinking}
                className="w-12 flex items-center justify-center bg-rose-600 hover:bg-rose-500 text-white rounded-xl font-bold shadow-lg shadow-rose-500/20 disabled:opacity-50 transition-all shrink-0"
              >
                <Sparkles className="w-5 h-5" />
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Token Context Menu (Monster Compendium, Name, Voice Selection) */}
      {activeTokenMenu && (() => {
        const currentToken = tokens.find(t => t.id === activeTokenMenu.id);
        const isCharacter = currentToken?.category === 'character' || !currentToken?.isMonster;

        const matchingChar = isCharacter ? (
          compendiumCharacters.find(c => 
            c.name.toLowerCase() === currentToken?.name.toLowerCase() ||
            currentToken?.name.toLowerCase().includes(c.name.toLowerCase()) ||
            c.name.toLowerCase().includes(currentToken?.name.toLowerCase() || '')
          ) || DEFAULT_CHARACTERS.find(c => 
            c.name.toLowerCase() === currentToken?.name.toLowerCase() ||
            currentToken?.name.toLowerCase().includes(c.name.toLowerCase()) ||
            c.name.toLowerCase().includes(currentToken?.name.toLowerCase() || '')
          )
        ) : null;

        const displayAc = currentToken?.ac ?? matchingChar?.ac ?? 10;
        const displayHp = currentToken?.currentHp ?? currentToken?.hp ?? matchingChar?.hp ?? matchingChar?.maxHp ?? 10;
        const displayMaxHp = currentToken?.maxHp ?? matchingChar?.maxHp ?? matchingChar?.hp ?? 10;

        // Calculate token screen bounds to position menu off to the side so token and effects remain visible
        const tokenPixelSize = ((currentToken?.size || 1) * gridSize * stageScale);
        const tokenScreenX = ((currentToken?.x ?? 0) * stageScale) + stagePos.x;
        const tokenScreenY = ((currentToken?.y ?? 0) * stageScale) + stagePos.y;
        const menuWidth = 288; // w-72 = 18rem = 288px
        const menuEstimatedHeight = 440;
        const gap = 16;

        let calculatedMenuX: number;
        if (tokenScreenX + tokenPixelSize + gap + menuWidth <= window.innerWidth - 16) {
          calculatedMenuX = tokenScreenX + tokenPixelSize + gap;
        } else if (tokenScreenX - gap - menuWidth >= 16) {
          calculatedMenuX = tokenScreenX - gap - menuWidth;
        } else {
          calculatedMenuX = tokenScreenX > window.innerWidth / 2 ? 16 : window.innerWidth - menuWidth - 16;
        }

        let calculatedMenuY = Math.max(16, Math.min(tokenScreenY, window.innerHeight - menuEstimatedHeight - 16));

        const minLeftBound = window.innerWidth < 768 ? 72 : 16;
        const autoMenuX = Math.max(minLeftBound, Math.min(calculatedMenuX, window.innerWidth - menuWidth - 8));
        const autoMenuY = calculatedMenuY;
        const menuX = tokenMenuPos ? tokenMenuPos.x : autoMenuX;
        const menuY = tokenMenuPos ? tokenMenuPos.y : autoMenuY;

        const handleUpdateDmToken = (updates: any) => {
          setTokens(prev => {
            const next = prev.map(t => t.id === activeTokenMenu.id ? { ...t, ...updates } : t);
            if (mapsDataRef.current[activeMapId]) {
              mapsDataRef.current[activeMapId].tokens = next;
            }
            if (socketRef.current?.connected && (activeMapIdRef.current === liveMapIdRef.current)) {
              socketRef.current.emit('SYNC_TOKENS', next);
            }
            return next;
          });
        };

        return (
          <div 
            id="token-context-menu-popup"
            onPointerDown={startTokenMenuDrag}
            className={`fixed z-[300] bg-zinc-950/95 backdrop-blur-xl border rounded-xl shadow-2xl p-3.5 w-72 max-w-[calc(100vw-80px)] max-h-[calc(100dvh-24px)] overflow-y-auto animate-in fade-in zoom-in-95 select-none cursor-move ${tokenMenuPinned ? 'border-amber-500/70' : 'border-zinc-700/80'}`}
            style={{ left: menuX, top: menuY }}
            onClick={(e) => e.stopPropagation()}
            onContextMenu={(e) => e.preventDefault()}
          >
            <div
              className="flex justify-between items-center mb-2.5 pb-2 border-b border-zinc-800 cursor-move touch-none"
              title="Click and drag to move menu"
            >
              <div className="flex items-center gap-1.5 overflow-hidden">
                <span className={`w-2 h-2 rounded-full ${isCharacter ? 'bg-emerald-400' : 'bg-amber-400'} shrink-0`} />
                <span className="text-[10px] font-bold text-zinc-300 uppercase tracking-widest truncate font-mono">
                  {currentToken?.name || 'Token Settings'}
                </span>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    if (!tokenMenuPinned && !tokenMenuPos) {
                      setTokenMenuPos({ x: menuX, y: menuY });
                    }
                    setTokenMenuPinned(p => !p);
                  }}
                  className={`text-xs leading-none p-0.5 cursor-pointer ${tokenMenuPinned ? 'text-amber-400' : 'text-zinc-500 hover:text-white'}`}
                  title={tokenMenuPinned ? 'Unpin (menu closes on click-away)' : 'Pin (keep menu open)'}
                >
                  {tokenMenuPinned ? '📌' : '📍'}
                </button>
                <button 
                  type="button"
                  onClick={() => {
                    setTokenMenuPinned(false);
                    setTokenMenuPos(null);
                    setActiveTokenMenu(null);
                  }} 
                  className="text-zinc-500 hover:text-white text-base leading-none p-0.5 cursor-pointer"
                  title="Close (Escape)"
                >
                  ×
                </button>
              </div>
            </div>
            
            <div className="flex items-center gap-1 mb-2 bg-zinc-900/90 p-1 rounded-lg border border-zinc-800">
              <button
                onClick={() => setTokenMenuTab('stats')}
                className={`flex-1 py-1 rounded-md text-[10px] font-bold font-mono transition-all cursor-pointer ${
                  tokenMenuTab === 'stats'
                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-xs'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                Stats
              </button>
              <button
                onClick={() => setTokenMenuTab('conditions')}
                className={`flex-1 py-1 rounded-md text-[10px] font-bold font-mono transition-all cursor-pointer flex items-center justify-center gap-1 ${
                  tokenMenuTab === 'conditions'
                    ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40 shadow-xs'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                Conditions
                {(currentToken?.conditions?.length || 0) > 0 && (
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-400 animate-pulse" />
                )}
              </button>
              <button
                onClick={() => setTokenMenuTab('auras')}
                className={`flex-1 py-1 rounded-md text-[10px] font-bold font-mono transition-all cursor-pointer flex items-center justify-center gap-1 ${
                  tokenMenuTab === 'auras'
                    ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/40 shadow-xs'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                <Sparkles className="w-2.5 h-2.5 text-indigo-400" />
                <span>Auras</span>
                {((currentToken?.auraRadius && currentToken.auraRadius > 0) || (currentToken?.auras && currentToken.auras.length > 0)) && (
                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-pulse shrink-0" />
                )}
              </button>
              <button
                onClick={() => setTokenMenuTab('bubbles')}
                className={`flex-1 py-1 rounded-md text-[10px] font-bold font-mono transition-all cursor-pointer flex items-center justify-center gap-1 ${
                  tokenMenuTab === 'bubbles'
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-xs'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                <CircleDot className="w-2.5 h-2.5 text-emerald-400" />
                <span>Badges</span>
                {(currentToken?.bubbles?.length || 0) > 0 && (
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                )}
              </button>
            </div>
            
            {tokenMenuTab === 'stats' && (
              <div className="space-y-2.5">
                 {/* View Compendium Button (Hero vs Ally vs Monster) */}
                 {isCharacter ? (
                   <button
                     id="btn-token-view-hero-compendium"
                     onClick={() => {
                       if (currentToken) {
                         const cleanName = currentToken.name.replace(/\s+\d+$/, '').trim();
                         setCharacterCompendiumInitialSearch(cleanName || currentToken.name);
                         setShowCharacterCompendium(true);
                         setActiveTokenMenu(null);
                       }
                     }}
                     className="w-full flex items-center justify-between py-2 px-2.5 bg-gradient-to-r from-emerald-500/15 via-teal-500/15 to-cyan-500/15 hover:from-emerald-500/25 hover:to-cyan-500/25 border border-emerald-500/40 hover:border-emerald-400 text-emerald-200 hover:text-emerald-100 rounded-lg text-xs font-bold transition-all shadow-sm group cursor-pointer"
                     title="View Hero Compendium character sheet, stats, spells and equipment"
                   >
                     <div className="flex items-center gap-2 overflow-hidden">
                       <Users className="w-4 h-4 text-emerald-400 group-hover:scale-110 transition-transform shrink-0" />
                       <span className="truncate">Hero Compendium</span>
                     </div>
                     <ChevronRight className="w-3.5 h-3.5 text-emerald-400/70 group-hover:translate-x-0.5 transition-transform shrink-0" />
                   </button>
                 ) : currentToken?.category === 'ally' ? (
                   <button
                     id="btn-token-view-allies-compendium"
                     onClick={() => {
                       if (currentToken) {
                         const cleanName = currentToken.name.replace(/\s+\d+$/, '').trim();
                         setAlliesCompendiumInitialSearch(cleanName || currentToken.name);
                         setShowAlliesCompendium(true);
                         setActiveTokenMenu(null);
                       }
                     }}
                     className="w-full flex items-center justify-between py-2 px-2.5 bg-gradient-to-r from-amber-500/15 via-emerald-500/15 to-teal-500/15 hover:from-amber-500/25 hover:to-emerald-500/25 border border-amber-500/40 hover:border-amber-400 text-amber-200 hover:text-amber-100 rounded-lg text-xs font-bold transition-all shadow-sm group cursor-pointer"
                     title="View Allies Compendium statblock, summon traits, and abilities"
                   >
                     <div className="flex items-center gap-2 overflow-hidden">
                       <Sparkles className="w-4 h-4 text-amber-400 group-hover:scale-110 transition-transform shrink-0" />
                       <span className="truncate">Allies Compendium</span>
                     </div>
                     <ChevronRight className="w-3.5 h-3.5 text-amber-400/70 group-hover:translate-x-0.5 transition-transform shrink-0" />
                   </button>
                 ) : (
                   <button
                     id="btn-token-view-compendium"
                     onClick={() => {
                       if (currentToken) {
                         const cleanName = currentToken.name.replace(/\s+\d+$/, '').trim();
                         setCompendiumInitialSearch(cleanName || currentToken.name);
                         setShowMonsterCompendium(true);
                         setActiveTokenMenu(null);
                       }
                     }}
                     className="w-full flex items-center justify-between py-2 px-2.5 bg-gradient-to-r from-amber-500/15 via-orange-500/15 to-red-500/15 hover:from-amber-500/25 hover:to-red-500/25 border border-amber-500/40 hover:border-amber-400 text-amber-200 hover:text-amber-100 rounded-lg text-xs font-bold transition-all shadow-sm group cursor-pointer"
                     title="View Monster Compendium stats, attacks, actions and statblock"
                   >
                     <div className="flex items-center gap-2 overflow-hidden">
                       <BookOpen className="w-4 h-4 text-amber-400 group-hover:scale-110 transition-transform shrink-0" />
                       <span className="truncate">Monster Compendium</span>
                     </div>
                     <ChevronRight className="w-3.5 h-3.5 text-amber-400/70 group-hover:translate-x-0.5 transition-transform shrink-0" />
                   </button>
                 )}

                 <div className="flex flex-col gap-1">
                   <label className="text-[9px] text-zinc-400 uppercase font-bold tracking-tighter">Token Name</label>
                   <input
                     type="text"
                     className="bg-zinc-900 border border-zinc-700 rounded-lg text-xs text-zinc-200 px-2 py-1.5 focus:outline-none focus:border-amber-500 font-mono"
                     value={currentToken?.name || ''}
                     onChange={(e) => {
                       const val = e.target.value;
                       setTokens(prev => prev.map(t => t.id === activeTokenMenu.id ? { ...t, name: val } : t));
                     }}
                   />
                 </div>

                 <div className="grid grid-cols-3 gap-2">
                   <div className="flex flex-col gap-1">
                     <label className="text-[9px] text-blue-400 uppercase font-bold tracking-tighter">AC</label>
                     <input
                       type="number"
                       className="bg-zinc-900 border border-zinc-700 rounded-lg text-xs text-blue-400 px-2 py-1.5 focus:outline-none focus:border-blue-500 font-mono"
                       value={displayAc}
                       placeholder="AC"
                       onChange={(e) => {
                         const val = parseInt(e.target.value, 10);
                         const num = isNaN(val) ? 10 : val;
                         setTokens(prev => prev.map(t => t.id === activeTokenMenu.id ? { ...t, ac: num } : t));
                         if (currentToken) {
                           setCombatTrackerCombatants(prev => prev.map(c => 
                             c.id === currentToken.id || c.name.toLowerCase() === currentToken.name.toLowerCase()
                               ? { ...c, ac: num }
                               : c
                           ));
                         }
                       }}
                     />
                   </div>
                   <div className="flex flex-col gap-1">
                     <label className="text-[9px] text-emerald-400 uppercase font-bold tracking-tighter">HP</label>
                     <input
                       type="number"
                       className="bg-zinc-900 border border-zinc-700 rounded-lg text-xs text-emerald-400 px-2 py-1.5 focus:outline-none focus:border-emerald-500 font-mono"
                       value={displayHp}
                       placeholder="HP"
                       onChange={(e) => {
                         const val = parseInt(e.target.value, 10);
                         const num = isNaN(val) ? undefined : val;
                         setTokens(prev => prev.map(t => t.id === activeTokenMenu.id ? { ...t, currentHp: num, hp: num } : t));
                         if (currentToken) {
                           setCombatTrackerCombatants(prev => prev.map(c => 
                             c.id === currentToken.id || c.name.toLowerCase() === currentToken.name.toLowerCase()
                               ? { ...c, currentHp: num ?? c.currentHp }
                               : c
                           ));
                         }
                       }}
                     />
                   </div>
                   <div className="flex flex-col gap-1">
                     <label className="text-[9px] text-zinc-400 uppercase font-bold tracking-tighter">Max</label>
                     <input
                       type="number"
                       className="bg-zinc-900 border border-zinc-700 rounded-lg text-xs text-zinc-200 px-2 py-1.5 focus:outline-none focus:border-amber-500 font-mono"
                       value={displayMaxHp}
                       placeholder="Max"
                       onChange={(e) => {
                         const val = parseInt(e.target.value, 10);
                         const num = isNaN(val) ? undefined : val;
                         setTokens(prev => prev.map(t => t.id === activeTokenMenu.id ? { ...t, maxHp: num } : t));
                         if (currentToken) {
                           setCombatTrackerCombatants(prev => prev.map(c => 
                             c.id === currentToken.id || c.name.toLowerCase() === currentToken.name.toLowerCase()
                               ? { ...c, maxHp: num ?? c.maxHp }
                               : c
                           ));
                         }
                       }}
                     />
                   </div>
                 </div>

                 {/* Individual Vision & Lighting Controls (Player / Ally Tokens) */}
                 {currentToken && !isMonsterToken(currentToken) && !currentToken.isMonster && currentToken.category !== 'monster' && currentToken.isPlayer !== false && (() => {
                   const activeLight = resolveCarriedLight(currentToken);
                   const lightOverride = currentToken.lightLevelOverride || 'inherit';
                   const visionCond = currentToken.visionCondition || 'normal';
                   return (
                     <div className="bg-zinc-900/90 border border-orange-500/30 rounded-xl p-2.5 flex flex-col gap-2">
                       <div className="flex items-center justify-between">
                         <span className="text-[9px] text-orange-300 uppercase font-bold tracking-wider font-mono flex items-center gap-1">
                           <Flame className="w-3 h-3 text-orange-400" /> Vision &amp; Light
                         </span>
                         <span className="text-[9px] font-mono text-zinc-400">
                           {activeLight.radiusFt > 0 ? `${activeLight.emoji} ${activeLight.shortLabel} ${activeLight.radiusFt}ft` : 'No Gear Light'}
                         </span>
                       </div>

                       {/* Carried Light Picker */}
                       <div className="grid grid-cols-6 gap-1">
                         {(['none', 'candle', 'torch', 'lantern', 'light_spell', 'daylight_spell'] as CarriedLightType[]).map((lid) => {
                           const preset = CARRIED_LIGHT_PRESETS[lid];
                           const isSelected = activeLight.id === lid;
                           return (
                             <button
                               key={lid}
                               type="button"
                               onClick={() => handleUpdateDmToken({ carriedLight: lid, torchLit: lid === 'torch' })}
                               className={`py-1 rounded-md text-[9px] font-bold font-mono transition-all cursor-pointer border text-center ${
                                 isSelected
                                   ? lid === 'none'
                                     ? 'bg-zinc-700 text-white border-zinc-500'
                                     : 'bg-orange-500/25 text-orange-100 border-orange-400/80 shadow-xs'
                                   : 'bg-zinc-850 hover:bg-zinc-800 text-zinc-400 border-zinc-800'
                               }`}
                               title={preset.label}
                             >
                               {preset.emoji || 'Off'}
                             </button>
                           );
                         })}
                       </div>

                       {/* Local Light Override */}
                       <div className="flex items-center gap-1">
                         <span className="text-[8px] font-mono uppercase text-zinc-400 w-10 shrink-0">Light:</span>
                         <div className="grid grid-cols-4 gap-1 flex-1">
                           {([
                             { id: 'inherit', label: 'Auto' },
                             { id: 'bright', label: '☀️' },
                             { id: 'dim', label: '🌆' },
                             { id: 'darkness', label: '🌑' }
                           ] as const).map((opt) => (
                             <button
                               key={opt.id}
                               type="button"
                               onClick={() => handleUpdateDmToken({ lightLevelOverride: opt.id })}
                               className={`py-0.5 rounded text-[9px] font-mono font-bold border cursor-pointer ${
                                 lightOverride === opt.id
                                   ? opt.id === 'bright'
                                     ? 'bg-amber-500/25 border-amber-400/60 text-amber-200'
                                     : opt.id === 'dim'
                                       ? 'bg-orange-500/25 border-orange-400/60 text-orange-200'
                                       : opt.id === 'darkness'
                                         ? 'bg-indigo-500/25 border-indigo-400/60 text-indigo-200'
                                         : 'bg-zinc-700 border-zinc-500 text-white'
                                   : 'bg-zinc-850 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                               }`}
                               title={opt.id === 'inherit' ? 'Use Room Zone or Map Light' : `Set ${currentToken.name}'s local light to ${opt.id}`}
                             >
                               {opt.label}
                             </button>
                           ))}
                         </div>
                       </div>

                       {/* Sight Condition / Override */}
                       <div className="flex items-center gap-1">
                         <span className="text-[8px] font-mono uppercase text-zinc-400 w-10 shrink-0">Sight:</span>
                         <div className="grid grid-cols-4 gap-1 flex-1">
                           <button
                             type="button"
                             onClick={() => handleUpdateDmToken({ visionCondition: 'normal', visionRadiusOverride: null })}
                             className={`py-0.5 rounded text-[8px] font-mono font-bold border cursor-pointer ${
                               visionCond === 'normal' && !currentToken.visionRadiusOverride
                                 ? 'bg-teal-500/25 border-teal-400/60 text-teal-200'
                                 : 'bg-zinc-850 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                             }`}
                           >
                             Sheet
                           </button>
                           <button
                             type="button"
                             onClick={() => handleUpdateDmToken({ visionCondition: visionCond === 'blinded' ? 'normal' : 'blinded' })}
                             className={`py-0.5 rounded text-[8px] font-mono font-bold border cursor-pointer ${
                               visionCond === 'blinded'
                                 ? 'bg-rose-500/30 border-rose-400/60 text-rose-200'
                                 : 'bg-zinc-850 border-zinc-800 text-zinc-400 hover:text-rose-300'
                             }`}
                           >
                             Blind
                           </button>
                           <button
                             type="button"
                             onClick={() => handleUpdateDmToken({ visionCondition: visionCond === 'magical_darkness' ? 'normal' : 'magical_darkness' })}
                             className={`py-0.5 rounded text-[8px] font-mono font-bold border cursor-pointer ${
                               visionCond === 'magical_darkness'
                                 ? 'bg-purple-500/30 border-purple-400/60 text-purple-200'
                                 : 'bg-zinc-850 border-zinc-800 text-zinc-400 hover:text-purple-300'
                             }`}
                           >
                             MagDk
                           </button>
                           <button
                             type="button"
                             onClick={() =>
                               handleUpdateDmToken({
                                 visionCondition: 'normal',
                                 visionRadiusOverride: currentToken.visionRadiusOverride === 60 ? 120 : 60
                               })
                             }
                             className={`py-0.5 rounded text-[8px] font-mono font-bold border cursor-pointer ${
                               visionCond === 'normal' && currentToken.visionRadiusOverride
                                 ? 'bg-blue-500/30 border-blue-400/60 text-blue-200'
                                 : 'bg-zinc-850 border-zinc-800 text-zinc-400 hover:text-blue-200'
                             }`}
                           >
                             {currentToken.visionRadiusOverride ? `${currentToken.visionRadiusOverride}ft` : '60/120'}
                           </button>
                         </div>
                       </div>
                     </div>
                   );
                 })()}

                 {/* Special Effects: Glowing Halo (character-specific) */}
{canTokenHaveHalo(currentToken?.name) && (
                  <div className="bg-zinc-900/90 border border-amber-400/30 rounded-xl p-2.5 flex items-center justify-between">
                    <span className="text-[9px] text-amber-300 uppercase font-bold tracking-wider font-mono flex items-center gap-1">
                      <span>✨</span> Special Effects
                    </span>
                    <button
                      type="button"
                      onClick={() => handleUpdateDmToken({ haloActive: !currentToken?.haloActive })}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-bold font-mono transition-all cursor-pointer flex items-center gap-1 border ${
                        currentToken?.haloActive
                          ? 'bg-amber-400/25 text-amber-100 border-amber-300/80 shadow-[0_0_12px_rgba(251,191,36,0.5)]'
                          : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-300 border-zinc-700'
                      }`}
                    >
                      <span>{currentToken?.haloActive ? '😇 Halo Active' : 'Activate Halo'}</span>
                    </button>
                  </div>
                )}

                {/* Flight & Multi-Height Elevation Controls */}
                 <div className="bg-zinc-900/90 border border-sky-500/30 rounded-xl p-2.5 space-y-2">
                   <div className="flex items-center justify-between">
                     <span className="text-[9px] text-sky-400 uppercase font-bold tracking-wider font-mono flex items-center gap-1">
                       <span>🪽</span> Flight & Height
                     </span>
                     <button
                       type="button"
                       onClick={() => {
                         const curFly = Boolean(currentToken?.isFlying);
                         const curElev = Number(currentToken?.elevation) || 0;
                         const nextFly = !curFly;
                         const nextElev = nextFly && curElev === 0 ? 15 : (!nextFly ? 0 : curElev);
                         handleUpdateDmToken({ isFlying: nextFly, elevation: nextElev });
                       }}
                       className={`px-2.5 py-1 rounded-lg text-[10px] font-bold font-mono transition-all cursor-pointer flex items-center gap-1 border ${
                         currentToken?.isFlying
                           ? 'bg-sky-500/25 text-sky-200 border-sky-400/70 shadow-[0_0_12px_rgba(56,189,248,0.35)]'
                           : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-300 border-zinc-700'
                       }`}
                     >
                       <span>{currentToken?.isFlying ? '🪽 Flying Active' : 'Grounded (Click to Fly)'}</span>
                     </button>
                   </div>

                   <div className="flex items-center gap-1.5">
                     <button
                       type="button"
                       onClick={() => {
                         const nextElev = (Number(currentToken?.elevation) || 0) - 5;
                         handleUpdateDmToken({
                           elevation: nextElev,
                           isFlying: nextElev === 0 ? false : currentToken?.isFlying
                         });
                       }}
                       className="px-2 py-1 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 rounded-lg text-xs font-bold font-mono border border-zinc-700 cursor-pointer"
                       title="Lower 5 ft"
                     >
                       -5ft
                     </button>
                     <div className="relative flex-1">
                       <input
                         type="number"
                         step={5}
                         value={currentToken?.elevation ?? 0}
                         onChange={(e) => {
                           const val = parseInt(e.target.value, 10);
                           const nextElev = isNaN(val) ? 0 : val;
                           handleUpdateDmToken({
                             elevation: nextElev,
                             isFlying: nextElev > 0 ? true : (nextElev === 0 ? false : currentToken?.isFlying)
                           });
                         }}
                         className="w-full bg-zinc-950 border border-sky-500/40 rounded-lg text-xs text-sky-300 font-bold text-center px-2 py-1 focus:outline-none focus:border-sky-400 font-mono"
                       />
                     </div>
                     <button
                       type="button"
                       onClick={() => {
                         const nextElev = (Number(currentToken?.elevation) || 0) + 5;
                         handleUpdateDmToken({
                           elevation: nextElev,
                           isFlying: nextElev > 0 ? true : currentToken?.isFlying
                         });
                       }}
                       className="px-2 py-1 bg-zinc-800 hover:bg-zinc-700 text-sky-300 rounded-lg text-xs font-bold font-mono border border-zinc-700 cursor-pointer"
                       title="Raise 5 ft"
                     >
                       +5ft
                     </button>
                   </div>

                   <div className="grid grid-cols-6 gap-1">
                     {[-10, 0, 10, 15, 30, 60].map(preset => {
                       const isCurrent = (currentToken?.elevation || 0) === preset;
                       return (
                         <button
                           key={preset}
                           type="button"
                           onClick={() => {
                             handleUpdateDmToken({
                               elevation: preset,
                               isFlying: preset > 0
                             });
                           }}
                           className={`py-0.5 rounded text-[9px] font-mono font-bold transition-all cursor-pointer border ${
                             isCurrent
                               ? 'bg-sky-500/30 text-sky-200 border-sky-400/70'
                               : 'bg-zinc-950 hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200 border-zinc-800'
                           }`}
                         >
                           {preset > 0 ? `+${preset}` : `${preset}`}
                         </button>
                       );
                     })}
                   </div>
                 </div>

                 <button 
                   onClick={() => {
                     setTokens(prev => prev.filter(t => t.id !== activeTokenMenu.id));
                     setActiveTokenMenu(null);
                   }}
                   className="w-full flex items-center gap-2 py-1.5 px-3 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 rounded-lg text-xs font-bold transition-all cursor-pointer mt-1"
                 >
                   <Trash2 className="w-3.5 h-3.5" />
                   Delete Token
                 </button>
               </div>
            )}

            {tokenMenuTab === 'conditions' && (
              <div className="space-y-2">
                <div className="flex justify-between items-center px-1">
                  <span className="text-[9px] font-mono text-zinc-400 uppercase font-bold tracking-tighter">D&D Status Conditions</span>
                  <span className="text-[9px] font-mono text-rose-400 font-bold">{(currentToken?.conditions || []).length} Active</span>
                </div>
                <div className="grid grid-cols-2 gap-1.5 max-h-56 overflow-y-auto sidebar-scrollbar pr-1">
                  {DND_CONDITIONS.map(cond => {
                    const activeConditions = currentToken?.conditions || [];
                    const isActive = activeConditions.includes(cond);
                    return (
                      <button
                        key={cond}
                        type="button"
                        onContextMenu={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          const rule = lookupDndRuleDetails(cond, "condition");
                          if (rule) setInspectedRuleEntry(rule);
                        }}
                        onClick={() => {
                          const nextConditions = isActive
                            ? activeConditions.filter(c => c !== cond)
                            : [...activeConditions, cond];
                          setTokens(prev => prev.map(t => t.id === activeTokenMenu.id ? { ...t, conditions: nextConditions } : t));
                          if (currentToken) {
                            setCombatTrackerCombatants(prev => prev.map(c =>
                              c.id === currentToken.id ||
                              (c as any).tokenId === currentToken.id ||
                              (c.name && currentToken.name && c.name.toLowerCase().trim() === currentToken.name.toLowerCase().trim())
                                ? { ...c, conditions: nextConditions }
                                : c
                            ));
                          }
                        }}
                        className={`px-2 py-1.5 rounded-lg text-left text-[11px] font-mono font-bold transition-all flex items-center justify-between border cursor-pointer ${
                          isActive 
                            ? 'bg-rose-500/20 border-rose-500/60 text-rose-200 shadow-sm' 
                            : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800'
                        }`}
                      >
                        <span className="truncate">{cond}</span>
                        {isActive && <span className="w-1.5 h-1.5 rounded-full bg-rose-400 animate-pulse shrink-0 ml-1" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {tokenMenuTab === 'auras' && (
              <div className="space-y-3">
                {/* Active Aura Status Banner */}
                {((currentToken?.auraRadius && currentToken.auraRadius > 0) || (currentToken?.auras && currentToken.auras.length > 0)) ? (
                  <div className="bg-indigo-950/40 border border-indigo-500/40 rounded-xl p-2.5 flex items-center justify-between">
                    <div className="flex items-center gap-2 overflow-hidden">
                      <div
                        className="w-4 h-4 rounded-full border border-white/50 shrink-0 shadow-sm"
                        style={{ backgroundColor: currentToken?.auraColor || 'rgba(234, 179, 8, 0.5)' }}
                      />
                      <div className="flex flex-col min-w-0">
                        <span className="text-[11px] font-bold text-indigo-200 truncate">
                          {currentToken?.auraName || 'Magical Aura'}
                        </span>
                        <span className="text-[9px] font-mono text-indigo-400">
                          Radius: {currentToken?.auraRadius || 10} ft
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        handleUpdateDmToken({
                          auraRadius: undefined,
                          auraColor: undefined,
                          auraName: undefined,
                          auraOpacity: undefined,
                          auras: []
                        });
                        toast.info(`Removed aura from ${currentToken?.name || 'token'}`);
                      }}
                      className="px-2 py-1 bg-red-500/20 hover:bg-red-500/30 text-red-300 border border-red-500/30 rounded-lg text-[10px] font-bold transition-all cursor-pointer flex items-center gap-1 shrink-0"
                      title="Remove Aura"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Clear</span>
                    </button>
                  </div>
                ) : (
                  <div className="bg-zinc-900/60 border border-zinc-800 rounded-xl p-2 text-center text-[10px] text-zinc-400 font-mono">
                    No active aura. Pick a preset or build a custom aura below.
                  </div>
                )}

                {/* Section: Preset Auras */}
                <div>
                  <div className="flex justify-between items-center px-1 mb-1.5">
                    <span className="text-[9px] font-mono text-zinc-400 uppercase font-bold tracking-tighter flex items-center gap-1">
                      <Sparkles className="w-2.5 h-2.5 text-indigo-400" />
                      Preset Magical Auras
                    </span>
                    <span className="text-[9px] font-mono text-indigo-400 font-bold">1-Click</span>
                  </div>
                  <div className="grid grid-cols-1 gap-1.5 max-h-44 overflow-y-auto sidebar-scrollbar pr-1">
                    {AURA_PRESETS.map((preset) => {
                      const isActive = currentToken?.auraName === preset.name || 
                        (currentToken?.auraRadius === preset.radius && currentToken?.auraColor === preset.color);
                      return (
                        <button
                          key={preset.name}
                          type="button"
                          onClick={() => {
                            if (isActive) {
                              handleUpdateDmToken({
                                auraRadius: undefined,
                                auraColor: undefined,
                                auraName: undefined,
                                auraOpacity: undefined,
                                auras: []
                              });
                            } else {
                              handleUpdateDmToken({
                                auraRadius: preset.radius,
                                auraColor: preset.color,
                                auraName: preset.name,
                                auraOpacity: preset.opacity ?? 0.35,
                                auras: [{
                                  radius: preset.radius,
                                  color: preset.color,
                                  opacity: preset.opacity ?? 0.35,
                                  name: preset.name,
                                  videoUrl: preset.videoUrl
                                }]
                              });
                            }
                          }}
                          className={`w-full text-left px-2 py-1.5 rounded-lg border transition-all cursor-pointer flex items-center justify-between ${
                            isActive
                              ? 'bg-indigo-500/20 border-indigo-400/70 text-indigo-200 shadow-sm'
                              : 'bg-zinc-900/90 hover:bg-zinc-850 border-zinc-800 text-zinc-300 hover:text-white'
                          }`}
                        >
                          <div className="flex items-center gap-2 overflow-hidden">
                            <div
                              className="w-3.5 h-3.5 rounded-full border border-white/40 shrink-0"
                              style={{ backgroundColor: preset.color }}
                            />
                            <span className="text-[11px] font-medium truncate">{preset.name}</span>
                          </div>
                          <span className="text-[9px] font-mono text-zinc-400 shrink-0">{preset.radius}ft</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Section: Custom Aura Builder */}
                <div className="border-t border-zinc-800/80 pt-2.5 space-y-2">
                  <div className="flex justify-between items-center px-1">
                    <span className="text-[9px] font-mono text-zinc-400 uppercase font-bold tracking-tighter">
                      Custom Aura Builder
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        handleUpdateDmToken({
                          auraRadius: customAuraRadiusInput,
                          auraColor: customAuraColorInput,
                          auraName: customAuraNameInput || 'Custom Aura',
                          auraOpacity: customAuraOpacityInput,
                          auras: [{
                            radius: customAuraRadiusInput,
                            color: customAuraColorInput,
                            opacity: customAuraOpacityInput,
                            name: customAuraNameInput || 'Custom Aura'
                          }]
                        });
                        toast.success(`Applied ${customAuraRadiusInput}ft aura to ${currentToken?.name || 'token'}`);
                      }}
                      className="px-2 py-0.5 bg-indigo-500/30 hover:bg-indigo-500/50 text-indigo-200 border border-indigo-400/50 rounded text-[9px] font-mono font-bold transition-all cursor-pointer"
                    >
                      Apply
                    </button>
                  </div>

                  {/* Custom Name */}
                  <div className="flex items-center gap-1.5">
                    <span className="text-[9px] text-zinc-400 font-mono w-11 shrink-0">Name:</span>
                    <input
                      type="text"
                      placeholder="e.g. Divine Shield"
                      value={customAuraNameInput}
                      onChange={(e) => setCustomAuraNameInput(e.target.value)}
                      className="flex-1 bg-zinc-900 border border-zinc-700 rounded px-1.5 py-0.5 text-[10px] text-zinc-200 font-mono focus:outline-none focus:border-indigo-400"
                    />
                  </div>

                  {/* Custom Radius */}
                  <div className="flex items-center gap-1.5">
                    <span className="text-[9px] text-zinc-400 font-mono w-11 shrink-0">Radius:</span>
                    <div className="flex items-center gap-1 flex-1">
                      {[5, 10, 15, 30].map((r) => (
                        <button
                          key={r}
                          type="button"
                          onClick={() => {
                            setCustomAuraRadiusInput(r);
                            if (currentToken?.auraRadius && currentToken.auraRadius > 0) {
                              handleUpdateDmToken({ auraRadius: r });
                            }
                          }}
                          className={`flex-1 py-0.5 rounded text-[9px] font-mono font-bold border transition-all cursor-pointer ${
                            (currentToken?.auraRadius ?? customAuraRadiusInput) === r
                              ? 'bg-indigo-500/30 text-indigo-200 border-indigo-400/70'
                              : 'bg-zinc-900 text-zinc-400 hover:text-white border-zinc-800'
                          }`}
                        >
                          {r}ft
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Custom Color Palette */}
                  <div className="flex items-center gap-1.5">
                    <span className="text-[9px] text-zinc-400 font-mono w-11 shrink-0">Color:</span>
                    <div className="flex items-center gap-1 flex-1">
                      {[
                        { label: 'Gold', val: 'rgba(234, 179, 8, 0.5)' },
                        { label: 'Holy', val: 'rgba(250, 204, 21, 0.5)' },
                        { label: 'Blue', val: 'rgba(56, 189, 248, 0.5)' },
                        { label: 'Purp', val: 'rgba(168, 85, 247, 0.5)' },
                        { label: 'Red', val: 'rgba(239, 68, 68, 0.5)' },
                        { label: 'Grn', val: 'rgba(34, 197, 94, 0.5)' },
                        { label: 'Wht', val: 'rgba(255, 255, 255, 0.45)' }
                      ].map((c) => (
                        <button
                          key={c.label}
                          type="button"
                          onClick={() => {
                            setCustomAuraColorInput(c.val);
                            if (currentToken?.auraRadius && currentToken.auraRadius > 0) {
                              handleUpdateDmToken({ auraColor: c.val });
                            }
                          }}
                          className={`w-4 h-4 rounded-full border transition-all cursor-pointer ${
                            (currentToken?.auraColor ?? customAuraColorInput) === c.val
                              ? 'scale-110 border-white shadow-sm'
                              : 'border-white/30 hover:border-white/70'
                          }`}
                          style={{ backgroundColor: c.val }}
                          title={c.label}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Custom Opacity */}
                  <div className="flex items-center gap-1.5">
                    <span className="text-[9px] text-zinc-400 font-mono w-11 shrink-0">Opacity:</span>
                    <input
                      type="range"
                      min={0.15}
                      max={0.7}
                      step={0.05}
                      value={currentToken?.auraOpacity ?? customAuraOpacityInput}
                      onChange={(e) => {
                        const op = parseFloat(e.target.value);
                        setCustomAuraOpacityInput(op);
                        if (currentToken?.auraRadius && currentToken.auraRadius > 0) {
                          handleUpdateDmToken({ auraOpacity: op });
                        }
                      }}
                      className="flex-1 accent-indigo-500 h-1 bg-zinc-800 rounded-lg cursor-pointer"
                    />
                    <span className="text-[9px] font-mono text-zinc-400 w-8 text-right">
                      {Math.round((currentToken?.auraOpacity ?? customAuraOpacityInput) * 100)}%
                    </span>
                  </div>
                </div>
              </div>
            )}

            {tokenMenuTab === 'bubbles' && (
              <TokenBadgesMenuTab
                tokenName={currentToken?.name || 'monster'}
                bubbles={currentToken?.bubbles}
                onUpdateBubbles={(next) => {
                  const hadPoly = (currentToken?.bubbles || []).some((b: any) => b?.id === 'poly_badge');
                  const hasPoly = (next || []).some((b: any) => b?.id === 'poly_badge');
                  if (hadPoly && !hasPoly && (currentToken as any)?.polymorphOriginal) {
                    revertDmPolymorphById(currentToken.id);
                    return;
                  }
                  handleUpdateDmToken({ bubbles: next });
                }}
              />
            )}
          </div>
        );
      })()}

      <BadgeHoverTooltip />

      {/* Close menu when clicking away (unless pinned) */}
      {activeTokenMenu && !tokenMenuPinned && (
        <div 
          className="fixed inset-0 z-[299]" 
          onClick={() => { setTokenMenuPos(null); setActiveTokenMenu(null); }}
          onContextMenu={(e) => { e.preventDefault(); setTokenMenuPos(null); setActiveTokenMenu(null); }}
        />
      )}

      {/* Global Audio Controller */}
      {(isPlayingAudio || isAudioPaused) && lastAudioUrl && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-zinc-900/95 backdrop-blur-xl border border-zinc-700/50 p-2.5 rounded-full shadow-2xl flex items-center gap-3 z-[250] animate-in slide-in-from-bottom-4">
           <div className="flex items-center gap-1.5 px-3">
             <div className={`w-1 h-3 rounded-full bg-indigo-500 ${!isAudioPaused ? 'animate-pulse' : 'opacity-50'}`} />
             <div className={`w-1 h-4 rounded-full bg-indigo-400 ${!isAudioPaused ? 'animate-pulse duration-700' : 'opacity-50'}`} />
             <div className={`w-1 h-3 rounded-full bg-indigo-500 ${!isAudioPaused ? 'animate-pulse delay-150' : 'opacity-50'}`} />
           </div>
           
           <button 
             onClick={toggleAudioPlayback}
             className="w-10 h-10 flex items-center justify-center rounded-full bg-zinc-800 hover:bg-zinc-700 text-white transition-all shadow-lg active:scale-95 border border-zinc-600"
             title={isAudioPaused ? "Play" : "Pause"}
           >
             {isAudioPaused ? (
               <svg className="w-4 h-4 ml-1" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg>
             ) : (
               <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z" /></svg>
             )}
           </button>
           
           <button 
             onClick={() => {
               audioNarration.stop();
               setLastAudioUrl(null);
             }}
             className="w-10 h-10 flex items-center justify-center rounded-full bg-zinc-800 hover:bg-red-900/50 hover:text-red-400 text-zinc-400 transition-all border border-zinc-700"
             title="Stop"
           >
             <SquareIcon className="w-4 h-4 fill-current" />
           </button>
        </div>
      )}

      {/* Campaign Builder & Scene Management Modal (Includes Battle Arena Manager Menu) */}
      {showCampaignBuilder && (
        <React.Suspense fallback={null}>
          <CampaignBuilderModal
            isOpen={showCampaignBuilder}
            onClose={() => setShowCampaignBuilder(false)}
            currentTokens={tokens}
            currentMapUrl={imageFile || ''}
            currentGridSize={gridSize}
            currentGridOpacity={gridOpacity}
            currentIsFogVisible={isFogVisible}
            currentWalls={walls}
            currentVisionConfig={visionConfig}
            currentRoomAnnotations={roomAnnotations}
            onLoadScene={handleLoadSceneFromCampaign}
            activeSceneInfo={activeSceneInfo}
            savedMaps={uploadedMaps}
            currentActiveDmNotes={activeDmNotes}
            initialTab={campaignBuilderInitialTab}
            onLaunchArenaPreview={() => {
              setShowCampaignBuilder(false);
              setShowDmArenaPreview(true);
            }}
            currentReveals={reveals}
            currentPolygonReveals={polygonReveals}
            currentCombatants={combatTrackerCombatants}
            currentCombatRound={combatTrackerRound}
            currentCombatTurnIndex={combatTrackerTurnIndex}
            currentShowCombatTracker={showCombatTracker}
            onLoadPlayInstance={handleLoadPlayInstance}
            activeDmSlot={activeMapId}
            isTutorialActive={Boolean(activeTutorialTrackId)}
            onTutorialCampaignCreated={(campId) => setTutorialCampaignId(campId)}
            tutorialPdfUploadSignal={tutorialPdfUploadSignal}
          />
        </React.Suspense>
      )}

      {/* DM Stand-Alone Battle Arena Preview & Test Mode */}
      {showDmArenaPreview && (
        <React.Suspense fallback={null}>
          <PlayerArenaMode
            isOpen={showDmArenaPreview}
            onExitArena={() => setShowDmArenaPreview(false)}
            compendiumCharacters={compendiumCharacters}
            socketRef={socketRef}
            hasLiveDmMap={Boolean(imageFile)}
            onTrigger3dDice={(rollEvent) => {
              if (typeof window !== 'undefined' && (window as any).__mistwalkerRoll3d) {
                (window as any).__mistwalkerRoll3d(rollEvent);
              }
              if (socketRef.current?.connected) {
                socketRef.current.emit('SYNC_LOCAL_DICE_ROLL', rollEvent);
              }
            }}
          />
        </React.Suspense>
      )}

      {/* Save to Campaign Modal */}
      {showSaveToCampaignModal && (
        <React.Suspense fallback={null}>
          <SaveToCampaignModal
            isOpen={showSaveToCampaignModal}
            onClose={() => setShowSaveToCampaignModal(false)}
            campaigns={campaignsList}
            currentMapUrl={imageFile || ''}
            currentMapWidth={getMapDimensions().width}
            currentMapHeight={getMapDimensions().height}
            currentMapType={mapType}
            currentMapRotation={mapRotation}
            currentTokens={tokens}
            currentGridSize={gridSize}
            currentGridOpacity={gridOpacity}
            currentGridVisible={gridVisible}
            currentGridOffsetX={gridOffsetX}
            currentGridOffsetY={gridOffsetY}
            currentIsFogVisible={isFogVisible}
            currentReveals={reveals}
            currentPolygonReveals={polygonReveals}
            currentFogResetKey={fogResetKey}
            currentWalls={walls}
            currentVisionConfig={visionConfig}
            currentRoomAnnotations={roomAnnotations}
            currentBoardAnimatedFeatures={boardAnimatedFeatures}
            currentBoardAnimatedEnabled={boardAnimatedEnabled}
            currentBoardWeatherEffect={boardWeatherEffect}
            currentScene3d={scene3d}
            activeSceneInfo={activeSceneInfo}
            activeDmNotes={activeDmNotes}
            onSceneSaved={handleSceneSaved}
          />
        </React.Suspense>
      )}

      {/* Zone & Room Hotspot Editor Modal (Zone Labeling & Data Capture) */}
      {editingZone && (() => {
        const activeCamp = campaignsList.find(c => c.campaignId === activeSceneInfo?.campaignId);
        const activeChap = activeCamp?.chapters.find(ch => ch.chapterId === activeSceneInfo?.chapterId);
        const activeChapterPdfDigest = activeChap?.pdfDigest;
        return (
          <RoomHotspotEditorModal
            isOpen={isZoneEditorOpen}
            initialAnnotation={editingZone}
            onClose={() => {
              setIsZoneEditorOpen(false);
              setEditingZone(null);
            }}
            onSave={handleSaveZone}
            onDelete={handleDeleteZone}
            onRedrawPolygon={handleStartRedrawRoomPolygon}
            chapterPdfDigest={activeChapterPdfDigest}
          />
        );
      })()}

      {/* Room Transition & Point-of-Interest Label Editor Modal */}
      <RoomLabelEditorModal
        isOpen={isLabelEditorOpen}
        initialAnnotation={editingLabelAnnotation}
        clickPosition={pendingLabelPosition}
        onClose={() => {
          setIsLabelEditorOpen(false);
          setEditingLabelAnnotation(null);
          setPendingLabelPosition(null);
        }}
        onSave={(labelAnnotation) => {
          handleSaveZone(labelAnnotation);
          setIsLabelEditorOpen(false);
          setEditingLabelAnnotation(null);
          setPendingLabelPosition(null);
        }}
        onDelete={(id) => {
          handleDeleteZone(id);
          setIsLabelEditorOpen(false);
          setEditingLabelAnnotation(null);
          setPendingLabelPosition(null);
        }}
      />

      {/* Assign Polygon Room Modal (Direct PDF Room Linking on Polygon Completion) */}
      {isAssignRoomModalOpen && pendingZonePolygonData && (() => {
        let activeCamp = campaignsList.find(c => c.campaignId === activeSceneInfo?.campaignId);
        let activeChap = activeCamp?.chapters.find(ch => ch.chapterId === activeSceneInfo?.chapterId);
        let activeChapterPdfDigest = activeChap?.pdfDigest;
        if (!activeChapterPdfDigest) {
          for (const c of campaignsList) {
            for (const ch of c.chapters) {
              if (ch.pdfDigest) {
                activeChapterPdfDigest = ch.pdfDigest;
                break;
              }
            }
            if (activeChapterPdfDigest) break;
          }
        }

        return (
          <AssignPolygonRoomModal
            isOpen={isAssignRoomModalOpen}
            onClose={handleCancelAssignPolygonRoom}
            polygonPoints={pendingZonePolygonData.pctPolyPoints}
            bounds={pendingZonePolygonData.bounds}
            chapterPdfDigest={activeChapterPdfDigest}
            existingRoomAnnotations={roomAnnotations}
            onConfirm={handleConfirmAssignPolygonRoom}
          />
        );
      })()}

      {/* Room Briefing Side-Drawer & PDF Linkage (Option 1) */}
      <RoomBriefingDrawer
        isOpen={isRoomDrawerOpen}
        room={selectedRoomAnnotation || selectedZoneForSidePanel}
        onClose={() => {
          setIsRoomDrawerOpen(false);
          setSelectedRoomAnnotation(null);
          setIsZoneSidePanelOpen(false);
          setSelectedZoneForSidePanel(null);
          setHoveredZoneId(null);
        }}
        onUpdateRoom={handleUpdateRoomAnnotation}
        onRedrawPolygon={handleStartRedrawRoomPolygon}
        onDeleteRoom={(roomId) => {
          handleDeleteZone(roomId);
          setIsRoomDrawerOpen(false);
          setSelectedRoomAnnotation(null);
        }}
        onBroadcastReadAloud={handleBroadcastRoomReadAloud}
        campaignId={activeSceneInfo?.campaignId}
        chapterId={activeSceneInfo?.chapterId}
        sceneId={activeSceneInfo?.sceneId}
        activeSessionId="current"
        campaignPdfs={loreSources.filter((s) => s.type === 'pdf').map((s) => ({ id: s.id, name: s.name, url: (s as any).url }))}
        chapterPdfDigest={(() => {
          let activeCamp = campaignsList.find(c => c.campaignId === activeSceneInfo?.campaignId);
          let activeChap = activeCamp?.chapters.find(ch => ch.chapterId === activeSceneInfo?.chapterId);
          if (activeChap?.pdfDigest) return activeChap.pdfDigest;

          const activeAnno = selectedRoomAnnotation || selectedZoneForSidePanel;
          if (activeAnno?.campaignId) {
            activeCamp = campaignsList.find(c => c.campaignId === activeAnno.campaignId);
            activeChap = activeCamp?.chapters.find(ch => ch.scenes.some(s => s.sceneId === activeAnno.sceneId) || ch.pdfDigest);
            if (activeChap?.pdfDigest) return activeChap.pdfDigest;
          }

          for (const c of campaignsList) {
            for (const ch of c.chapters) {
              if (ch.pdfDigest) return ch.pdfDigest;
            }
          }
          return null;
        })()}
        availableMonsters={compendiumMonsters}
        chapterHandouts={activeChapterHandouts.length > 0 ? activeChapterHandouts : partyHandouts}
        recipientOptions={handoutRecipientOptions}
        onPresentHandout={presentHandoutToTable}
        onRevokeHandout={revokeHandoutAccess}
        onSpawnMonsterToken={handleSpawnMonsterToken}
        liveTokens={tokens}
        liveAnimatedFeatures={boardAnimatedFeatures}
        selectedTokenId={selectedTokenIds[0] || null}
        onDeployStagedToken={handleDeployStagedToken}
        onRecallStagedToken={handleRecallStagedToken}
        onDeployStagedEffect={handleDeployStagedEffect}
        onRecallStagedEffect={handleRecallStagedEffect}
        onDeployAllInRoom={handleDeployAllInRoom}
        onRecallAllInRoom={handleRecallAllInRoom}
        onStashSelectedToken={handleStashSelectedToken}
        initialTab={drawerInitialTab}
        activeSceneTitle={activeSceneInfo?.sceneTitle}
        activeDmNotes={activeDmNotes}
        roomAnnotations={roomAnnotations}
        onSelectRoomByNumber={(targetNum) => {
          const clean = (s?: string) => (s || '').toLowerCase().replace(/^(area|room|zone)\s*/i, '').replace(/[\s\-_:]/g, '');
          const needle = clean(targetNum);
          if (!needle) return;

          const matchedOnMap = roomAnnotations.find((anno) => {
            const aNum = clean(anno.roomNumber);
            const aLabel = clean(anno.label);
            return aNum === needle || `v${aNum}` === needle || aNum === `v${needle}` || aLabel.startsWith(needle);
          });

          if (matchedOnMap) {
            setSelectedRoomAnnotation(matchedOnMap);
            setSelectedZoneForSidePanel(matchedOnMap);
            setDrawerInitialTab('room');
            setIsRoomDrawerOpen(true);
            return;
          }

          // Fallback: synthesize a virtual RoomAnnotation from the PDF digest room so the DM can still read & spawn from it even if not drawn on map yet
          let activeDigest: ChapterPdfDigest | null = null;
          const activeCamp = campaignsList.find(c => c.campaignId === activeSceneInfo?.campaignId);
          const activeChap = activeCamp?.chapters.find(ch => ch.chapterId === activeSceneInfo?.chapterId);
          if (activeChap?.pdfDigest) activeDigest = activeChap.pdfDigest;
          if (!activeDigest) {
            for (const c of campaignsList) {
              for (const ch of c.chapters) {
                if (ch.pdfDigest) { activeDigest = ch.pdfDigest; break; }
              }
              if (activeDigest) break;
            }
          }

          const digestRoom = activeDigest?.rooms?.find((r) => {
            const rNum = clean(r.roomNumber);
            return rNum === needle || `v${rNum}` === needle || rNum === `v${needle}`;
          });

          if (digestRoom) {
            const virtualRoom: RoomAnnotation = {
              id: `pdf-room-${digestRoom.roomNumber}`,
              x: 50,
              y: 50,
              bounds: { x: 50, y: 50, width: 0, height: 0 },
              label: `${digestRoom.roomNumber} - ${digestRoom.roomName}`,
              roomNumber: digestRoom.roomNumber,
              roomName: digestRoom.roomName,
              boxedText: digestRoom.boxedText || '',
              dmNotes: digestRoom.dmNotes || '',
              monsters: digestRoom.monsters || [],
              pdfSection: digestRoom.sceneTitle || activeDigest?.chapterTitle || ''
            };
            setSelectedRoomAnnotation(virtualRoom);
            setSelectedZoneForSidePanel(virtualRoom);
            setDrawerInitialTab('room');
            setIsRoomDrawerOpen(true);
          } else {
            toast.info(`Room ${targetNum} is not yet mapped on this battlemap.`);
          }
        }}
        onUpdateDigest={async (updatedDigest) => {
          let targetCamp = campaignsList.find(c => c.campaignId === activeSceneInfo?.campaignId);
          let targetChapId = activeSceneInfo?.chapterId;

          if (!targetCamp || !targetChapId) {
            for (const c of campaignsList) {
              const foundCh = c.chapters.find(ch => ch.pdfDigest?.chapterTitle === updatedDigest.chapterTitle || ch.pdfDigest);
              if (foundCh) {
                targetCamp = c;
                targetChapId = foundCh.chapterId;
                break;
              }
            }
          }

          if (!targetCamp || !targetChapId) return;

          const updatedCamp: Campaign = {
            ...targetCamp,
            updatedAt: Date.now(),
            chapters: targetCamp.chapters.map((ch) =>
              ch.chapterId === targetChapId
                ? { ...ch, pdfDigest: updatedDigest }
                : ch
            )
          };

          setCampaignsList((prev) =>
            prev.map((c) => (c.campaignId === updatedCamp.campaignId ? updatedCamp : c))
          );

          try {
            await saveCampaignDoc(updatedCamp);
          } catch (err) {
            console.error('[App] Failed to persist updated ChapterPdfDigest:', err);
          }
        }}
      />

      {/* Zone Details Side Panel (Interactivity, Lore, Read-Aloud & PDF Linkage) */}
      <ZoneDetailsSidePanel
        isOpen={isZoneSidePanelOpen && !isRoomDrawerOpen}
        zone={selectedZoneForSidePanel ? (roomAnnotations.find(a => a.id === selectedZoneForSidePanel.id) || selectedZoneForSidePanel) : null}
        onClose={() => {
          setIsZoneSidePanelOpen(false);
          setSelectedZoneForSidePanel(null);
        }}
        onEdit={(zone) => {
          setEditingZone(zone);
          setIsZoneEditorOpen(true);
        }}
        onRedrawPolygon={handleStartRedrawRoomPolygon}
        onDelete={(zoneId) => handleDeleteZone(zoneId)}
        onSendToChat={handleSendBriefingToChat}
        onBroadcastReadAloud={handleBroadcastRoomReadAloud}
        liveTokens={tokens}
        liveAnimatedFeatures={boardAnimatedFeatures}
        selectedTokenId={selectedTokenIds[0] || null}
        onDeployStagedToken={handleDeployStagedToken}
        onRecallStagedToken={handleRecallStagedToken}
        onDeployStagedEffect={handleDeployStagedEffect}
        onRecallStagedEffect={handleRecallStagedEffect}
        onDeployAllInRoom={handleDeployAllInRoom}
        onRecallAllInRoom={handleRecallAllInRoom}
        onStashSelectedToken={handleStashSelectedToken}
        onUpdateZone={handleUpdateRoomAnnotation}
        onOpenBriefing={(zone) => {
          setSelectedRoomAnnotation(zone);
          setSelectedZoneForSidePanel(zone);
          setIsZoneSidePanelOpen(false);
          setIsRoomDrawerOpen(true);
        }}
      />

      {/* Load Campaign Modal */}
      {showLoadCampaignModal && (
        <React.Suspense fallback={null}>
          <LoadCampaignModal
            isOpen={showLoadCampaignModal}
            onClose={() => setShowLoadCampaignModal(false)}
            campaigns={campaignsList}
            onLoadScene={handleLoadSceneFromCampaign}
            onOpenCampaignManager={() => setShowCampaignBuilder(true)}
            activeSceneInfo={activeSceneInfo}
            onDeleteScene={async (sceneId, campaignId, chapterId) => {
              const campaign = campaignsList.find(c => c.campaignId === campaignId);
              if (!campaign) return;
              const updatedChapters = campaign.chapters.map(chap => {
                if (chap.chapterId !== chapterId) return chap;
                return {
                  ...chap,
                  scenes: chap.scenes.filter(s => s.sceneId !== sceneId),
                  updatedAt: Date.now()
                };
              });
              await saveCampaignDoc({
                ...campaign,
                chapters: updatedChapters,
                updatedAt: Date.now()
              });
              if (activeSceneInfo?.sceneId === sceneId) {
                setActiveSceneInfo(null);
              }
              toast.success('Scene deleted successfully');
            }}
          />
        </React.Suspense>
      )}

      {/* Monster Compendium Modal */}
      {showMonsterCompendium && (
        <React.Suspense fallback={null}>
          <MonsterCompendiumModal
            isOpen={showMonsterCompendium}
            onClose={() => {
              setShowMonsterCompendium(false);
              setCompendiumInitialSearch('');
            }}
            onSpawnTokenOnMap={handleSpawnMonsterToken}
            initialSearchQuery={compendiumInitialSearch}
          />
        </React.Suspense>
      )}

      {/* Character Compendium Modal */}
      {showCharacterCompendium && (
        <React.Suspense fallback={null}>
          <CharacterCompendiumModal
            isOpen={showCharacterCompendium}
            onClose={() => {
              setShowCharacterCompendium(false);
              setCharacterCompendiumInitialSearch('');
            }}
            onSpawnTokenOnMap={handleSpawnCharacterToken}
            initialSearchQuery={characterCompendiumInitialSearch}
          />
        </React.Suspense>
      )}

      {/* Allies & Summons Compendium Modal */}
      {showAlliesCompendium && (
        <React.Suspense fallback={null}>
          <AlliesCompendiumModal
            isOpen={showAlliesCompendium}
            onClose={() => {
              setShowAlliesCompendium(false);
              setAlliesCompendiumInitialSearch('');
            }}
            onSpawnTokenOnMap={handleSpawnAllyToken}
            initialSearchQuery={alliesCompendiumInitialSearch}
          />
        </React.Suspense>
      )}

      {/* D&D Beyond Campaign & Live HP Modal */}
      {showDdbModal && (
        <React.Suspense fallback={null}>
          <DdbSyncModal
            isOpen={showDdbModal}
            onClose={() => setShowDdbModal(false)}
            initialTab="campaign"
            onCharacterImportedToCompendium={(newChar) => {
              setCompendiumCharacters(prev => {
                const idx = prev.findIndex(c => c.id === newChar.id || isDdbMatch(c.name, c.id, (c as any).ddbCharacterId, (newChar as any).ddbCharacterId, newChar.name));
                if (idx >= 0) {
                  const next = [...prev];
                  next[idx] = newChar;
                  return next;
                }
                return [...prev, newChar];
              });
            }}
          />
        </React.Suspense>
      )}

      {/* D&D AI Chatbot Modal */}
      {showDndChatbot && (
        <React.Suspense fallback={null}>
          <DndChatbotModal
            isOpen={showDndChatbot}
            onClose={() => setShowDndChatbot(false)}
            currentMapName={activeSceneInfo?.sceneTitle || (imageFile ? 'Tactical Battlemap' : 'Blank Battlemap')}
            activeCampaignTitle={campaignsList.find(c => c.campaignId === activeSceneInfo?.campaignId)?.campaignTitle}
            activeChapterTitle={
              campaignsList
                .find(c => c.campaignId === activeSceneInfo?.campaignId)
                ?.chapters?.find(ch => ch.chapterId === activeSceneInfo?.chapterId)?.chapterTitle
            }
            activeDmNotes={activeDmNotes}
            campaigns={campaignsList}
            combatantsCount={combatTrackerCombatants.length}
            activeRound={combatTrackerRound}
            chapterDigest={
              campaignsList
                .find(c => c.campaignId === activeSceneInfo?.campaignId)
                ?.chapters?.find(ch => ch.chapterId === activeSceneInfo?.chapterId)?.pdfDigest || null
            }
          />
        </React.Suspense>
      )}

      {/* Bug Report Submission Modal */}
      {isBugReportModalOpen && (
        <React.Suspense fallback={null}>
          <BugReportModal
            isOpen={isBugReportModalOpen}
            onClose={() => setIsBugReportModalOpen(false)}
            onOpenManager={() => setIsBugManagerModalOpen(true)}
            environmentInfo={{
              activeSceneTitle: activeSceneInfo?.sceneTitle,
              activeCampaignTitle: campaignsList.find(c => c.campaignId === activeSceneInfo?.campaignId)?.campaignTitle,
              mapDimensions: imageFile ? `${getMapDimensions().width}x${getMapDimensions().height}` : undefined,
              tokenCount: tokens.length,
              wallCount: walls.length,
              zoneCount: roomAnnotations.length,
              screenResolution: `${window.innerWidth}x${window.innerHeight}`,
              userAgent: navigator.userAgent,
              timestamp: Date.now()
            }}
          />
        </React.Suspense>
      )}

      {/* Bug Reports & DM Developer Notes Manager */}
      {isBugManagerModalOpen && (
        <React.Suspense fallback={null}>
          <BugReportManagerModal
            isOpen={isBugManagerModalOpen}
            onClose={() => setIsBugManagerModalOpen(false)}
            onOpenReportModal={() => setIsBugReportModalOpen(true)}
          />
        </React.Suspense>
      )}

      {/* Quota Exceeded Modal */}
      {isQuotaExceeded && (
        <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in">
          <div className="bg-zinc-900 border border-red-900 rounded-2xl p-8 max-w-lg w-full shadow-2xl text-center space-y-4">
            <AlertCircle className="w-16 h-16 text-red-500 mx-auto" />
            <h2 className="text-2xl font-bold text-white">Firestore Quota Exceeded</h2>
            <p className="text-zinc-300 text-sm leading-relaxed">
              Your project has exceeded its daily free Firestore read quota. Real-time updates and database operations are currently paused to prevent further charges on the free tier.
            </p>
            <a
              href="https://console.firebase.google.com/project/gen-lang-client-0800395076/firestore/databases/ai-studio-mistwalker20-0d1b066f-0f5c-4269-bdde-98898ca59b88/data?openUpgradeDialog=true"
              target="_blank"
              rel="noopener noreferrer"
              className="block w-full py-3 bg-red-600 hover:bg-red-500 text-white rounded-xl font-bold transition-all"
            >
              Upgrade Firestore Plan
            </a>
            <button
              onClick={() => setIsQuotaExceeded(false)}
              className="text-zinc-500 hover:text-white text-xs font-mono underline"
            >
              Dismiss (Database will remain limited)
            </button>
          </div>
        </div>
      )}

      {/* Floating Effect Context Menu (Scalability & Customization for Tactical Features) */}
      {inspectedRuleEntry && (
        <DndRuleInspectionModal
          entry={inspectedRuleEntry}
          onClose={() => setInspectedRuleEntry(null)}
          socket={socketRef.current}
          characterName="Dungeon Master"
        />
      )}

      {/* DM Combat Dice Prompt Modal when Auto Roll is OFF */}
      {pendingDmCombatRoll && (
        <CombatDicePromptModal
          pendingRoll={pendingDmCombatRoll}
          onClose={() => setPendingDmCombatRoll(null)}
          onResolveHit={handleResolveDmHit}
          onResolveDamage={handleResolveDmDamage}
          onEnableAutoRollAndContinue={handleEnableDmAutoRollAndContinue}
          onTrigger3dDice={(diceEvent) => {
            if (typeof window !== 'undefined' && (window as any).__mistwalkerRoll3d) {
              (window as any).__mistwalkerRoll3d(diceEvent);
            }
            if (socketRef.current?.connected) {
              socketRef.current.emit('SYNC_LOCAL_DICE_ROLL', diceEvent);
            }
          }}
        />
      )}

      {/* Critical Hits Revisited Table Modal (Damage Types, Injuries, Insanity) */}
      {showCriticalHitsModal && (
        <React.Suspense fallback={null}>
          <CriticalHitsReferenceModal
            isOpen={showCriticalHitsModal}
            onClose={() => setShowCriticalHitsModal(false)}
            onRoll3dDice={(diceEvent) => {
              if (typeof window !== 'undefined' && (window as any).__mistwalkerRoll3d) {
                (window as any).__mistwalkerRoll3d(diceEvent);
              }
              if (socketRef.current?.connected) {
                socketRef.current.emit('SYNC_LOCAL_DICE_ROLL', diceEvent);
              }
            }}
          />
        </React.Suspense>
      )}

      {/* Stand-Alone Player Handouts, Visual Props & Shared Journal System */}
      <HandoutsJournalModal
        isOpen={showHandoutsJournalModal}
        onClose={() => setShowHandoutsJournalModal(false)}
        role="dm"
        currentCharacterName="Dungeon Master"
        partyCharacters={compendiumCharacters}
        recipientOptions={handoutRecipientOptions}
        handouts={partyHandouts}
        quests={partyQuests}
        journalEntries={partyJournalEntries}
        activePresentation={activeHandoutPresentation}
        activeChapterId={activeSceneInfo?.chapterId}
        activeSceneId={activeSceneInfo?.sceneId}
        activeChapterTitle={currentActiveChapter?.chapterTitle || activeSceneInfo?.chapterTitle}
        activeSceneTitle={activeSceneInfo?.sceneTitle}
        onSaveHandout={addOrUpdateHandout}
        onDeleteHandout={deleteHandout}
        onPresentHandout={presentHandoutToTable}
        onRevokeHandout={revokeHandoutAccess}
        onSaveQuest={addOrUpdateQuest}
        onDeleteQuest={deleteQuest}
        onSaveJournalEntry={addOrUpdateJournalEntry}
        onDeleteJournalEntry={deleteJournalEntry}
        onSubmitRiddleGuess={submitRiddleGuess}
      />

      <HandoutSpotlightModal
        presentation={activeHandoutPresentation}
        handouts={partyHandouts}
        role="dm"
        currentCharacterName="Dungeon Master"
        recipientOptions={handoutRecipientOptions}
        onDismiss={() => presentHandoutToTable(null)}
        onPresentToPlayers={presentHandoutToTable}
        onRevokeHandout={revokeHandoutAccess}
        onUpdateHandout={addOrUpdateHandout}
        onUpdatePresentation={(patch) => {
          if (!activeHandoutPresentation) return;
          presentHandoutToTable(activeHandoutPresentation.handoutId, patch);
        }}
        onSubmitRiddleGuess={submitRiddleGuess}
      />

      {/* Stand-Alone Soundboard & Ambient Audio Mixer (Jukebox) */}
      <AudioMixerJukeboxModal
        isOpen={showAudioMixerModal}
        onClose={() => setShowAudioMixerModal(false)}
        jukeboxState={jukeboxState}
        broadcastPadsToTable={broadcastPadsToTable}
        setBroadcastPadsToTable={setBroadcastPadsToTable}
        recentPadId={recentPadId}
        onSetTrackVolume={setJukeboxTrackVolume}
        onApplyMoodPreset={applyJukeboxMoodPreset}
        onSetMasterVolume={setJukeboxMasterVolume}
        onToggleMasterMute={toggleJukeboxMasterMute}
        onTriggerPad={triggerSoundboardPad}
        onSaveMapAudioSource={addOrUpdateMapAudioSource}
        onDeleteMapAudioSource={deleteMapAudioSource}
        onAddCustomTrack={addJukeboxCustomTrack}
        onAddCustomPad={addJukeboxCustomPad}
        getViewportCenterWorldPx={() => {
          const dims = getMapDimensions();
          if (dims.width > 0 && dims.height > 0) {
            const worldX = (dimensions.width / 2 - stagePos.x) / stageScale;
            const worldY = (dimensions.height / 2 - stagePos.y) / stageScale;
            return {
              x: Math.max(40, Math.min(dims.width - 40, worldX)),
              y: Math.max(40, Math.min(dims.height - 40, worldY))
            };
          }
          return { x: 400, y: 300 };
        }}
      />

      <EffectContextMenu
        data={effectContextMenu?.data || null}
        position={effectContextMenu?.position || null}
        onClose={() => setEffectContextMenu(null)}
        onUpdateFeature={(updated) => {
          setBoardAnimatedFeatures(prev => prev.map(feat => feat.id === updated.id ? updated : feat));
          setEffectContextMenu(prev => prev ? { ...prev, data: { type: 'feature', feature: updated } } : null);
        }}
        onDeleteFeature={(id) => {
          setBoardAnimatedFeatures(prev => prev.filter(feat => feat.id !== id));
          setEffectContextMenu(null);
        }}
        onDuplicateFeature={handleDuplicateFeature}
        onStartStampingFeature={handleStartStampingFeature}
        gridSize={gridSize}
      />

      <MapLoadingSpinDial
        loadingState={mapLoadingState}
        variant="dm"
        onCancel={() => setMapLoadingState(prev => ({ ...prev, isLoading: false }))}
      />

      {activeTutorialTrackId && (() => {
        const activeTrack = getTutorialTrackById(activeTutorialTrackId);
        if (!activeTrack) return null;

        const matchedTutorialCampaign =
          campaignsList.find((c) => c.campaignId === tutorialCampaignId) ||
          campaignsList.find((c) => c.campaignTitle.trim().toLowerCase() === 'test campaign for tutorial') ||
          null;

        const handleDeleteTutorialCampaign = async () => {
          const targetId = matchedTutorialCampaign?.campaignId || tutorialCampaignId;
          if (!targetId) return;
          try {
            await deleteCampaignDoc(targetId);
            setCampaignsList((prev) => prev.filter((c) => c.campaignId !== targetId));
            if (activeSceneInfo?.campaignId === targetId) {
              setActiveSceneInfo(null);
              setImageFile(null);
              setWalls([]);
              setRoomAnnotations([]);
            }
            setTutorialCampaignId(null);
            toast.success('Removed "Test Campaign for Tutorial".');
          } catch (err) {
            console.error('Failed to delete tutorial campaign:', err);
            toast.error('Could not delete tutorial campaign — you can delete it anytime from Campaign Manager.');
          }
        };

        const doorCount = walls.filter((w) => w.type === 'door' || w.type === 'secret_door').length;
        const handleExecuteTutorialAction = (action: TutorialActionKey) => {
          switch (action) {
            case 'open_campaign_manager':
              setCampaignBuilderInitialTab('campaigns');
              setShowCampaignBuilder(true);
              break;
            case 'close_campaign_manager':
              setShowCampaignBuilder(false);
              break;
            case 'load_practice_map': {
              const practicePreset =
                PRESET_BATTLEMAPS.find((m) => m.id === 'tutorial-dungeon-prison') || PRESET_BATTLEMAPS[0];
              if (practicePreset) {
                setShowCampaignBuilder(false);
                handleSelectPresetMap(practicePreset);
                handleModeChange('creator');
              }
              break;
            }
            case 'download_tutorial_pdf': {
              const link = document.createElement('a');
              link.href = '/assets/tutorial/ironbound_cellblock_adventure.pdf';
              link.download = 'ironbound_cellblock_adventure.pdf';
              document.body.appendChild(link);
              link.click();
              document.body.removeChild(link);
              toast.success('Downloaded "ironbound_cellblock_adventure.pdf" — now click Upload PDF in Test Chapter!');
              break;
            }
            case 'auto_upload_tutorial_pdf':
              setCampaignBuilderInitialTab('campaigns');
              setShowCampaignBuilder(true);
              setTimeout(() => {
                setTutorialPdfUploadSignal((prev) => prev + 1);
              }, 150);
              break;
            case 'switch_creator_mode':
              setShowCampaignBuilder(false);
              handleModeChange('creator');
              break;
            case 'switch_run_mode':
              setShowCampaignBuilder(false);
              handleModeChange('run');
              break;
            case 'select_wall_tool':
              setShowCampaignBuilder(false);
              handleModeChange('creator');
              setActiveWallType('normal');
              setTool('wall');
              break;
            case 'select_solid_wall_type':
              setShowCampaignBuilder(false);
              handleModeChange('creator');
              setActiveWallType('normal');
              setTool('wall');
              break;
            case 'select_door_wall_type':
              setShowCampaignBuilder(false);
              handleModeChange('creator');
              setActiveWallType('door');
              setTool('wall');
              break;
            case 'select_zone_tool':
              setShowCampaignBuilder(false);
              handleModeChange('creator');
              setTool('zone');
              break;
            case 'open_chapter_guide':
              setShowCampaignBuilder(false);
              setDrawerInitialTab('flow');
              setIsRoomDrawerOpen(true);
              break;
          }
        };

        return (
          <TutorialOverlay
            activeTrack={activeTrack}
            stepIndex={activeTutorialStepIndex}
            isMinimized={isTutorialMinimized}
            completedTracks={completedTutorialTracks}
            hasTutorialCampaign={Boolean(matchedTutorialCampaign || tutorialCampaignId)}
            liveState={{
              isCampaignManagerOpen: showCampaignBuilder,
              hasActiveMap: Boolean(imageFile),
              campaignMode,
              tool,
              activeWallType,
              wallCount: walls.length,
              doorCount,
              zoneCount: roomAnnotations.length
            }}
            onStepChange={setActiveTutorialStepIndex}
            onSelectTrack={(nextId) => {
              setActiveTutorialTrackId(nextId);
              setActiveTutorialStepIndex(0);
              setIsTutorialMinimized(false);
            }}
            onCompleteTrack={handleCompleteTutorialTrack}
            onToggleMinimize={() => setIsTutorialMinimized((prev) => !prev)}
            onClose={() => {
              setActiveTutorialTrackId(null);
              setIsTutorialMinimized(false);
            }}
            onExecuteAction={handleExecuteTutorialAction}
            onDeleteTutorialCampaign={handleDeleteTutorialCampaign}
          />
        );
      })()}

      </main>
    </div>
    </>
  );
}
