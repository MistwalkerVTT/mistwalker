import React, { useEffect, useState } from 'react';
import {
  X,
  Compass,
  Sparkles,
  Waves,
  CloudLightning,
  CloudRain,
  Eye,
  Lock,
  Layers,
  ScrollText,
  ChevronLeft,
  ChevronRight,
  ShieldAlert,
  Sliders,
  CheckCircle2,
} from 'lucide-react';

export interface OsmortonDmTutorialModalProps {
  isOpen: boolean;
  onClose: (dontShowAgain: boolean) => void;
  activeSceneTitle?: string | null;
  onOpenShaderStudio?: () => void;
}

type TabId = 'quickstart' | 'act0' | 'act1' | 'act2' | 'act3' | 'act4' | 'act5';

interface TrayRow {
  room: string;
  tokens: string;
  effects: string;
  when: string;
}

interface ActGuide {
  id: Exclude<TabId, 'quickstart'>;
  shortLabel: string;
  title: string;
  subtitle: string;
  seaChop: string;
  lightning: string;
  rain: string;
  visionWeather: string;
  animationNotes: string;
  trays: TrayRow[];
  hazardsOrDoors?: string[];
  prompts: string[];
}

const ACT_GUIDES: ActGuide[] = [
  {
    id: 'act0',
    shortLabel: 'Act 0',
    title: 'Act 0 — Cinematic Opener: The Osmorton at Sea',
    subtitle: 'Display this splash screen while introducing the voyage',
    seaChop: '1.5x Choppy',
    lightning: '45% Distant',
    rain: '35% Drizzle',
    visionWeather: 'Splash Screen • Fog Overlay',
    animationNotes:
      'Automatic WebGL2 storm-sea swells with distant sheet lightning, light rain streaks, flickering stern/cabin/bow lanterns, brooding clouds, and a dark oil slick shimmering ahead.',
    trays: [],
    prompts: [
      'Audio Jukebox: Start calm ocean or nautical tavern ambience.',
      'Story Beats / TTS (Male NPC / Narrator): Read "Adventure Introduction — All Aboard" aloud.',
      'Handouts: Click "Present to Party" on "Crew of The Osmorton" so players have all 7 crew names. Keep "DM Cheat Card" open privately for yourself only.',
      'When the party steps aboard, switch scenes to Act I.',
    ],
  },
  {
    id: 'act1',
    shortLabel: 'Act I',
    title: 'Act I — All Aboard & The Debris Rescue',
    subtitle: 'Days 1–2 Morning • Calm before the storm',
    seaChop: '0.7x Calm',
    lightning: 'Off',
    rain: 'Off',
    visionWeather: 'Bright Daylight • Shared Vision • Clear',
    animationNotes:
      'Glassy calm swells, warm sunlit deck breeze across Main Deck & Quarterdeck, port-side breaching whale spray shimmer, brass compass glint, subtle starboard oil slick shimmer, and cozy below-deck lanterns. Tip: nudge Sea Chop up to 1.1x in Map Animation Studio when Day 2 Morning hits.',
    trays: [
      {
        room: 'M1',
        tokens: 'Rum ("Rumble") (2x2), Bracken Merryweather (+ any newly joined Osmorton heroes)',
        effects: '—',
        when: 'Deploy at start (party passenger cabins).',
      },
      {
        room: 'Q1',
        tokens: 'Kalinas (HP 58, AC 15)',
        effects: '—',
        when: 'Deploy during Day 1 crew introductions.',
      },
      {
        room: 'Q2',
        tokens: 'Alana (HP 22, AC 13)',
        effects: '—',
        when: 'Deploy during Day 1 (walks down with rerouting charts).',
      },
      {
        room: 'L2',
        tokens: 'Farsi (HP 24, AC 12)',
        effects: '—',
        when: 'Deploy when Kalinas escorts the party below deck.',
      },
      {
        room: 'L3',
        tokens: 'Thomas (HP 44, AC 14)',
        effects: '—',
        when: 'Deploy when Thomas treats Farsi\'s stove burn.',
      },
      {
        room: 'M2',
        tokens: 'Daniella, William, Gunnar, Survivor [HIDDEN, HP 12]',
        effects: 'Breaching Whale Mist (port), Drifting Black Oil Slick (stbd)',
        when: 'Deploy crew + Whale Mist on Day 1. On Day 2 Morning, deploy Oil Slick and click the Eye icon on Survivor when hauled aboard.',
      },
    ],
    prompts: [
      'Day 1: Let the party explore the decks, spot breaching whales, and play cards in L2 over Farsi\'s dinner.',
      'Day 2 Morning: Interrupt breakfast with Daniella screaming "Man overboard!" Read Story Beat "The Man Amongst the Debris".',
      'The Bite & Eruption: Unhide Survivor on M2. He bites Thomas\'s cheek, Kalinas impales him, a PC finishes him, then 1 minute later his skull erupts (TTS: Fiend/Dark Entity). One ready PC gets an attack vs AC 17 on the fleeing 3-inch parasite.',
      'Secret Tracker: Daniella (swam in oil), Thomas (bitten), and 1 PC (blood spray) are now INFECTED. Switch to Act II for Day 2 Lunch.',
    ],
  },
  {
    id: 'act2',
    shortLabel: 'Act II',
    title: 'Act II — Missing Gunnar & Secret Search',
    subtitle: 'Day 2 Lunch • Paranoia & Individual Line of Sight',
    seaChop: '1.3x Reef Chop',
    lightning: 'Off',
    rain: 'Off',
    visionWeather: 'Bright Light • INDIVIDUAL Vision ON • Clear',
    animationNotes:
      'Skies cool to an overcast slate tint as the ship navigates shallow reefs. Faster port-side reef chop, creeping Fore Hold shadows (H3), and faster agitated lantern flicker in the Hold, Mess Hall, and Lower Hallway.',
    trays: [
      {
        room: 'M1',
        tokens: 'Party PCs (Rum, Harri, Oraan, Yelfir)',
        effects: '—',
        when: 'Deploy at start or move into L2 for lunch.',
      },
      {
        room: 'L2',
        tokens: 'Kalinas, Daniella, Alana, Farsi, William',
        effects: 'Tampered Liquor Cabinet (green toxic glow)',
        when: 'Deploy crew for lunch. Deploy Liquor Cabinet FX if someone inspects it or follows Secret Note #5.',
      },
      {
        room: 'L3',
        tokens: 'Thomas',
        effects: 'Hall Lantern (Thomas Fears Fire) (intense flickering torch)',
        when: 'Deploy when Thomas flees lunch after his numb, pus-soaked bandage is noticed.',
      },
      {
        room: 'H3',
        tokens: 'Gunnar [HIDDEN, HP 16]',
        effects: 'Fore Hold Shadows (Gunnar) (creeping fog)',
        when: 'Unlock the Hold bulkhead door (L icon), deploy Hold Shadows, then unhide Gunnar behind the barrels.',
      },
    ],
    hazardsOrDoors: [
      'Individual Vision is ON: Players only see their own token\'s line of sight—splitting up across decks truly isolates them.',
      'Locked Hold Door (between H1 & H2): Click the red "L" icon to unlock when a crew member uses their key.',
    ],
    prompts: [
      'Lunch Clues: Thomas asks for extra fish (infected eat only meat) and flees to L3. William notices Gunnar is missing (DC 13 Int recalls seeing him on deck 1 hour ago).',
      'Private Handouts (Critical): Open Handouts -> privately target "Secret Note #1 — Confidential" (INFECTED) to ONE player, and Notes #2–#6 privately to the rest. Remind them: no out-of-character sharing!',
      'Search Order: Run searches top-to-bottom (Main Deck -> Lower Deck -> Hold) so groups can whisper and the infected PC gets a chance to act.',
      'Once Gunnar is found bitten in H3, the NPC calls an emergency meeting in L2 -> Switch to Act III.',
    ],
  },
  {
    id: 'act3',
    shortLabel: 'Act III',
    title: 'Act III — Thomas Exposed: Parasitic Combat',
    subtitle: 'Day 2 Afternoon • Building squall & Mess Hall ambush',
    seaChop: '1.6x Squall',
    lightning: '36% Distant',
    rain: '18% Light',
    visionWeather: 'Dim Light • Shared Vision • Clear',
    animationNotes:
      'Dusk storm tint settles over the sea with rising squall swells on both rails, occasional distant sheet lightning, light rain streaks, agitated Mess Hall lantern flicker, and a subtle crimson pulse in L2.',
    trays: [
      {
        room: 'M1',
        tokens: 'Party PCs (Rum, Harri, Oraan, Yelfir)',
        effects: '—',
        when: 'Move party into L2 for the crew meeting.',
      },
      {
        room: 'L2 (Crew)',
        tokens: 'Kalinas, Daniella, Alana, Farsi, William, Gunnar',
        effects: '—',
        when: 'Deploy crew first as Kalinas reviews the evidence.',
      },
      {
        room: 'L2 (Monsters)',
        tokens: 'Thomas (Inf) [HP 44], Spined Devil [HP 22], Ooze 1–4 [HP 22 ea]',
        effects: 'Infected Blood Ooze Pool (L2), Thomas Split-Jaw Eruption',
        when: 'Deploy all monsters and both crimson FX the moment Thomas snaps!',
      },
    ],
    hazardsOrDoors: [
      'After Combat: Move Gunnar into L4 Holding Cell and click the L4 door icon to LOCK it.',
    ],
    prompts: [
      'Insight DCs: DC 14 catches Thomas lying about the hallway lantern glare (fear of fire). DC 16 catches Daniella lying about the liquor cabinet.',
      'The Reveal: Read Story Beat "Infection Detection & Parasitic Combat" (TTS: Fiend/Dark Entity), switch Audio Jukebox to Boss Combat, and roll initiative.',
      'APL Scaling: APL 5–6 uses the 4 staged Lesser Infected Blood Oozes (HP 22, DC 10 Con). For APL 7–8, swap to Infected Blood Oozes (HP 45, DC 12 Con).',
      'Thomas Reminders: Infectious Vomit (20-ft line, DC 12 Dex, 4d6 necrotic) & Volatile Death (5-ft burst on death, DC 12 Dex, 1d10 necrotic).',
      'Aftermath: Lock Gunnar in L4 and Present "Captain Drustan\'s Emergency Ship Rules" handout -> Switch to Act IV.',
    ],
  },
  {
    id: 'act4',
    shortLabel: 'Act IV',
    title: 'Act IV — Nighttime Sahuagin Assault',
    subtitle: 'Day 2 Night • Full Midnight Tempest & Shark Waters',
    seaChop: '2.2x Tempest',
    lightning: '92% Full Storm',
    rain: '68% Gale',
    visionWeather: 'Night (Ambient OFF, Dim) • Fog of War • Rain Overlay',
    animationNotes:
      'Peak storm showcase! Heavy foaming whitecap swells, dramatic irregular double-strike lightning flashing across the ocean and wet decks, driving diagonal rain + board Rain overlay, deep midnight tint, bright amber storm lanterns, and churning black oil shimmer along both rails.',
    trays: [
      {
        room: 'M1',
        tokens: 'Party PCs (Rum, Harri, Oraan, Yelfir)',
        effects: '—',
        when: 'Deploy at start (everyone awakens to hull impacts).',
      },
      {
        room: 'Q1 / Q2 / L4',
        tokens: 'Kalinas (Q1), Alana (Q2), Gunnar (L4 locked)',
        effects: '—',
        when: 'Deploy at their night stations.',
      },
      {
        room: 'M2',
        tokens: 'Daniella, Farsi, William, Sahuagin 1–6 [HP 22], Priestess 1–2 [HP 33]',
        effects: 'Sahuagin Black Oil Slick (Port), Sahuagin Black Oil Slick (Stbd)',
        when: 'Click "Deploy All" on M2 when the oil-covered sahuagin scramble over both rails!',
      },
    ],
    hazardsOrDoors: [
      'Shark-Infested Black Waters (Port & Starboard Hazard Zones on M2): Already live! DC 12 Str (Athletics) to climb back up or take 2d6 piercing shark bite + black oil exposure.',
    ],
    prompts: [
      'Audio Jukebox: Switch to Storm / Naval Combat music.',
      'No Peaceful Option: Before the party can parley with the terrified sahuagin, infected Daniella fires her crossbow into one\'s chest to force combat.',
      'APL Scaling: Staged tray is APL 5 (6x Sahuagin, 2x Priestess). APL 6: +1 Water Weird. APL 7: 4x Sahuagin, 1x Priestess, 1x Baron. APL 8: 4x Sahuagin, 2x Priestess, 1x Baron.',
      'Chaos Hook: Sahuagin try to grapple and toss crew into the Shark Hazard Zones. Let infected PCs/NPCs use the storm chaos to try separating someone -> Switch to Act V.',
    ],
  },
  {
    id: 'act5',
    shortLabel: 'Act V',
    title: 'Act V — Poison Reveal & Drustan\'s Last Stand',
    subtitle: 'Days 3–4 Climax • Haunted Sea Fog & Final Showdown',
    seaChop: '1.4x Deep Swells',
    lightning: '28% Distant',
    rain: '14% Mist',
    visionWeather: 'Dim Overcast • Shared Vision • Fog Overlay',
    animationNotes:
      'Heavy, ominous open-ocean swells off the shipping lanes, cold sea-fog tint, rolling mist banks across Main Deck, Quarterdeck, and the center channel, occasional distant storm flashes, warm Quarterdeck Helm lantern, eerie emerald Mess Hall glow, and flickering Holding Cell lantern.',
    trays: [
      {
        room: 'M1',
        tokens: 'Party PCs (Rum, Harri, Oraan, Yelfir)',
        effects: '—',
        when: 'Deploy at start of Day 3.',
      },
      {
        room: 'L2',
        tokens: 'Alana, Farsi, William, Daniella (Inf) [HP 44], Ooze 1–2 [HIDDEN, HP 22]',
        effects: 'Daniella\'s Poison Haze (L2) (emerald toxic)',
        when: 'Deploy crew for Day 3 Dinner. Deploy Daniella (Inf) + Poison Haze when she reveals the poison. Unhide Ooze 1–2 in the final battle if needed.',
      },
      {
        room: 'L4',
        tokens: 'Gunnar (Inf) [HP 44]',
        effects: 'Infected Gunnar Breakout (L4) (crimson arcane)',
        when: 'Deploy when Gunnar breaks out or joins the final battle.',
      },
      {
        room: 'Q1',
        tokens: 'Kalinas',
        effects: 'Drustan\'s Last Stand Helm Beacon (bright amber torch)',
        when: 'Deploy on Day 4 Morning when Kalinas retreats to the wheel and threatens to scuttle the ship.',
      },
    ],
    prompts: [
      'Day 3 Afternoon: Present "The Uncharted Lonely Island" handout when Kalinas proposes marooning the infected (his secret test—Daniella eagerly piles blame on suspects).',
      'Day 3 Dinner: Read "Daniella\'s Interference" (TTS: Female NPC). Deploy Daniella (Inf) & Poison Haze in L2. Anyone who ate is poisoned (dead in 1 week without cleansing magic, a priest, or Vileblood Antidote).',
      'Day 4 Morning: Read "Drustan\'s Last Stand". Deploy Kalinas & Helm Beacon in Q1. When it looks like he will sink the ship, tell all infected PCs their minds snap to survival instincts -> Roll Initiative!',
      'Epilogue: Arrival at Tergaron (don\'t forget the jerky-eating townsfolk hook!). Rewards: APL 5: 1,000 gp & 4,000 XP | APL 6: 1,200 gp + +1 weapon & 5,000 XP | APL 7: 2,000 gp + +1 weapon & 6,000 XP | APL 8: 2,500 gp + +1 armor & 7,500 XP.',
    ],
  },
];

const TAB_ORDER: TabId[] = ['quickstart', 'act0', 'act1', 'act2', 'act3', 'act4', 'act5'];

function detectActTabFromSceneTitle(sceneTitle?: string | null): TabId {
  if (!sceneTitle) return 'quickstart';
  if (/act\s*0\b|opener/i.test(sceneTitle)) return 'act0';
  if (/act\s*i\b|all\s*aboard|debris/i.test(sceneTitle)) return 'act1';
  if (/act\s*ii\b|missing\s*gunnar|secret\s*search/i.test(sceneTitle)) return 'act2';
  if (/act\s*iii\b|thomas\s*exposed|parasitic/i.test(sceneTitle)) return 'act3';
  if (/act\s*iv\b|sahuagin/i.test(sceneTitle)) return 'act4';
  if (/act\s*v\b|last\s*stand|poison\s*reveal/i.test(sceneTitle)) return 'act5';
  return 'quickstart';
}

export const OsmortonDmTutorialModal: React.FC<OsmortonDmTutorialModalProps> = ({
  isOpen,
  onClose,
  activeSceneTitle,
  onOpenShaderStudio,
}) => {
  const [activeTab, setActiveTab] = useState<TabId>('quickstart');
  const [dontShowAgain, setDontShowAgain] = useState(true);

  useEffect(() => {
    if (!isOpen) return;
    // If Trevor has already seen the welcome once, jump straight to his current Act tab
    try {
      const seen = localStorage.getItem('mistwalker_osmorton_dm_tutorial_seen_v1');
      if (seen === '1') {
        setActiveTab(detectActTabFromSceneTitle(activeSceneTitle));
      } else {
        setActiveTab('quickstart');
      }
    } catch {
      setActiveTab('quickstart');
    }
  }, [isOpen, activeSceneTitle]);

  if (!isOpen) return null;

  const currentIdx = TAB_ORDER.indexOf(activeTab);
  const currentAct = ACT_GUIDES.find((a) => a.id === activeTab) || null;
  const detectedAct = detectActTabFromSceneTitle(activeSceneTitle);

  return (
    <div
      className="fixed inset-0 z-[120] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      onPointerDown={(e) => e.stopPropagation()}
      onWheel={(e) => e.stopPropagation()}
    >
      <div className="w-full max-w-4xl max-h-[88vh] bg-zinc-950 border border-amber-500/40 rounded-2xl shadow-[0_24px_80px_rgba(0,0,0,0.9)] flex flex-col overflow-hidden text-zinc-100">
        {/* Top Greeting Banner */}
        <div className="px-5 py-4 bg-gradient-to-r from-amber-950/70 via-zinc-900 to-sky-950/50 border-b border-amber-500/25 flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-xl bg-amber-500/15 border border-amber-400/40 text-amber-300 shrink-0 mt-0.5">
              <Compass className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider bg-red-500/20 border border-red-400/50 text-red-200 flex items-center gap-1">
                  <ShieldAlert className="w-3 h-3" />
                  DM Eyes Only
                </span>
                <span className="text-xs font-mono text-amber-300/90">
                  Aboard the Osmorton • Interactive Run Guide
                </span>
              </div>
              <h2 className="mt-1.5 text-sm sm:text-base font-semibold text-amber-100 leading-snug">
                &ldquo;Hey Trevor, I had AI pull together this quick tutorial on the specific effects and how to best run this campaign. For your eyes only!&rdquo;
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onClose(dontShowAgain)}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors shrink-0"
            title="Close DM Tutorial"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="px-4 py-2 bg-zinc-900/80 border-b border-zinc-800 flex items-center gap-1.5 overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab('quickstart')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all border ${
              activeTab === 'quickstart'
                ? 'bg-amber-500/20 border-amber-400/70 text-amber-200'
                : 'bg-zinc-950/60 border-zinc-800 text-zinc-400 hover:text-zinc-200 hover:border-zinc-700'
            }`}
          >
            Quick Start &amp; Controls
          </button>
          {ACT_GUIDES.map((act) => {
            const isSelected = activeTab === act.id;
            const isLiveAct = detectedAct === act.id;
            return (
              <button
                key={act.id}
                type="button"
                onClick={() => setActiveTab(act.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all border flex items-center gap-1.5 ${
                  isSelected
                    ? 'bg-sky-500/20 border-sky-400/70 text-sky-100'
                    : 'bg-zinc-950/60 border-zinc-800 text-zinc-400 hover:text-zinc-200 hover:border-zinc-700'
                }`}
              >
                <span>{act.shortLabel}</span>
                {isLiveAct && (
                  <span
                    className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"
                    title="Currently active scene"
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {activeTab === 'quickstart' ? (
            <>
              {/* Where Everything Lives */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <div className="p-3.5 rounded-xl bg-zinc-900/70 border border-zinc-800 space-y-1.5">
                  <div className="flex items-center gap-2 text-xs font-bold text-sky-300">
                    <Sparkles className="w-4 h-4" />
                    <span>Automatic Per-Act Animations</span>
                  </div>
                  <p className="text-xs text-zinc-300 leading-relaxed">
                    Switching from Act 0 to Act V automatically shifts ocean chop, foaming waves, sheet lightning, rain, mood tint, and ship lanterns on both DM and Player views.
                  </p>
                </div>

                <div className="p-3.5 rounded-xl bg-zinc-900/70 border border-zinc-800 space-y-1.5">
                  <div className="flex items-center gap-2 text-xs font-bold text-cyan-300">
                    <Sliders className="w-4 h-4" />
                    <span>Live Map Animation Studio</span>
                  </div>
                  <p className="text-xs text-zinc-300 leading-relaxed">
                    Click the <span className="font-mono text-sky-200">Studio</span> pill at the top-right to adjust Sea Chop, Lightning, and Storm Rain live mid-scene—synced straight to Player View.
                  </p>
                </div>

                <div className="p-3.5 rounded-xl bg-zinc-900/70 border border-zinc-800 space-y-1.5">
                  <div className="flex items-center gap-2 text-xs font-bold text-amber-300">
                    <Layers className="w-4 h-4" />
                    <span>Room Zone Trays</span>
                  </div>
                  <p className="text-xs text-zinc-300 leading-relaxed">
                    All crew NPCs, monsters, and cue FX start tucked inside Room Zones (e.g. <span className="font-mono text-amber-200">M2</span>, <span className="font-mono text-amber-200">L2</span>, <span className="font-mono text-amber-200">H3</span>). Click any zone to deploy one token or hit Deploy All.
                  </p>
                </div>

                <div className="p-3.5 rounded-xl bg-zinc-900/70 border border-zinc-800 space-y-1.5">
                  <div className="flex items-center gap-2 text-xs font-bold text-emerald-300">
                    <Eye className="w-4 h-4" />
                    <span>Hidden Surprise Tokens</span>
                  </div>
                  <p className="text-xs text-zinc-300 leading-relaxed">
                    Tokens marked HIDDEN (like the Act I Survivor, Act II Gunnar, and Act V backup Oozes) stay invisible to players until you click the Eye icon to reveal them.
                  </p>
                </div>

                <div className="p-3.5 rounded-xl bg-zinc-900/70 border border-zinc-800 space-y-1.5">
                  <div className="flex items-center gap-2 text-xs font-bold text-rose-300">
                    <Lock className="w-4 h-4" />
                    <span>Locked Doors &amp; Hazards</span>
                  </div>
                  <p className="text-xs text-zinc-300 leading-relaxed">
                    Click the red <span className="font-mono text-rose-200">L</span> door icon on the Hold bulkhead or L4 Holding Cell to lock/unlock. Act IV Shark Hazard Zones are already live along M2 rails.
                  </p>
                </div>

                <div className="p-3.5 rounded-xl bg-zinc-900/70 border border-zinc-800 space-y-1.5">
                  <div className="flex items-center gap-2 text-xs font-bold text-violet-300">
                    <ScrollText className="w-4 h-4" />
                    <span>Public &amp; Private Handouts</span>
                  </div>
                  <p className="text-xs text-zinc-300 leading-relaxed">
                    Use Present to Party for Crew Roster, Ship Rules, and Lonely Island. In Act II, use Private Target to deal Secret Notes #1–#6 individually. Never share the DM Cheat Card.
                  </p>
                </div>
              </div>

              {/* Master Animation Progression Table */}
              <div className="rounded-xl border border-zinc-800 overflow-hidden bg-zinc-900/40">
                <div className="px-4 py-2.5 bg-zinc-900/90 border-b border-zinc-800 flex items-center justify-between">
                  <span className="text-xs font-bold text-sky-200 uppercase tracking-wider">
                    Voyage Animation Progression (Auto-Loaded Per Scene)
                  </span>
                  {onOpenShaderStudio && (
                    <button
                      type="button"
                      onClick={() => {
                        onOpenShaderStudio();
                        onClose(dontShowAgain);
                      }}
                      className="text-[11px] font-mono text-sky-300 hover:text-sky-100 underline"
                    >
                      Open Studio Sliders
                    </button>
                  )}
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-zinc-950/60 text-[10px] uppercase tracking-wider text-zinc-400">
                      <tr>
                        <th className="px-3 py-2">Scene</th>
                        <th className="px-3 py-2">Sea Chop</th>
                        <th className="px-3 py-2">Lightning</th>
                        <th className="px-3 py-2">Rain</th>
                        <th className="px-3 py-2">Key Atmosphere</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-800/70 text-zinc-300">
                      {ACT_GUIDES.map((act) => (
                        <tr
                          key={act.id}
                          onClick={() => setActiveTab(act.id)}
                          className="hover:bg-sky-500/10 cursor-pointer transition-colors"
                        >
                          <td className="px-3 py-2 font-semibold text-sky-200 whitespace-nowrap">
                            {act.shortLabel}
                          </td>
                          <td className="px-3 py-2 whitespace-nowrap">{act.seaChop}</td>
                          <td className="px-3 py-2 whitespace-nowrap">{act.lightning}</td>
                          <td className="px-3 py-2 whitespace-nowrap">{act.rain}</td>
                          <td className="px-3 py-2 text-zinc-400">{act.subtitle}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Four-Deck Quick Key */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-[11px]">
                <div className="p-2.5 rounded-lg bg-zinc-900/60 border border-zinc-800">
                  <div className="font-bold text-amber-300">Top-Left: Hold</div>
                  <div className="text-zinc-400 mt-0.5">H1 Aft • H2 Stairs (Locked) • H3 Fore (Gunnar)</div>
                </div>
                <div className="p-2.5 rounded-lg bg-zinc-900/60 border border-zinc-800">
                  <div className="font-bold text-orange-300">Top-Right: Lower Deck</div>
                  <div className="text-zinc-400 mt-0.5">L1 Bunks • L2 Mess • L3 Med • L4 Cell • L5 Officers</div>
                </div>
                <div className="p-2.5 rounded-lg bg-zinc-900/60 border border-zinc-800">
                  <div className="font-bold text-sky-300">Bottom-Left: Main Deck</div>
                  <div className="text-zinc-400 mt-0.5">M1 Aft Cabin • M2 Open Deck • M3 Fore Cabin</div>
                </div>
                <div className="p-2.5 rounded-lg bg-zinc-900/60 border border-zinc-800">
                  <div className="font-bold text-teal-300">Bottom-Right: Quarterdeck</div>
                  <div className="text-zinc-400 mt-0.5">Q1 Aft Helm (Kalinas) • Q2 Bow Lookout (Alana)</div>
                </div>
              </div>
            </>
          ) : currentAct ? (
            <>
              {/* Act Header + Animation Badges */}
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div>
                    <h3 className="text-base font-bold text-white">{currentAct.title}</h3>
                    <p className="text-xs text-zinc-400">{currentAct.subtitle}</p>
                  </div>
                  <div className="flex flex-wrap gap-1.5 text-[10px] font-mono">
                    <span className="px-2 py-1 rounded-md bg-cyan-500/15 border border-cyan-400/40 text-cyan-200 flex items-center gap-1">
                      <Waves className="w-3 h-3" /> {currentAct.seaChop}
                    </span>
                    <span className="px-2 py-1 rounded-md bg-sky-500/15 border border-sky-400/40 text-sky-200 flex items-center gap-1">
                      <CloudLightning className="w-3 h-3" /> {currentAct.lightning}
                    </span>
                    <span className="px-2 py-1 rounded-md bg-indigo-500/15 border border-indigo-400/40 text-indigo-200 flex items-center gap-1">
                      <CloudRain className="w-3 h-3" /> {currentAct.rain}
                    </span>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-sky-950/35 border border-sky-500/30 text-xs text-sky-100/90 leading-relaxed">
                  <span className="font-semibold text-sky-300">Animations &amp; Atmosphere ({currentAct.visionWeather}): </span>
                  {currentAct.animationNotes}
                </div>
              </div>

              {/* Room Zone Trays */}
              {currentAct.trays.length > 0 && (
                <div className="rounded-xl border border-zinc-800 overflow-hidden bg-zinc-900/40">
                  <div className="px-4 py-2 bg-zinc-900/90 border-b border-zinc-800 text-xs font-bold text-amber-200 uppercase tracking-wider flex items-center gap-2">
                    <Layers className="w-3.5 h-3.5 text-amber-400" />
                    <span>Room Zone Trays — Staged Enemies, Crew &amp; FX</span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-zinc-950/60 text-[10px] uppercase tracking-wider text-zinc-400">
                        <tr>
                          <th className="px-3 py-2 w-24">Room</th>
                          <th className="px-3 py-2">Staged Tokens</th>
                          <th className="px-3 py-2">Staged FX</th>
                          <th className="px-3 py-2">When to Deploy</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-800/70 text-zinc-200">
                        {currentAct.trays.map((row) => (
                          <tr key={row.room} className="align-top">
                            <td className="px-3 py-2.5 font-mono font-bold text-amber-300 whitespace-nowrap">
                              {row.room}
                            </td>
                            <td className="px-3 py-2.5">{row.tokens}</td>
                            <td className="px-3 py-2.5 text-cyan-200/90">{row.effects}</td>
                            <td className="px-3 py-2.5 text-zinc-300">{row.when}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Special Hazards or Doors */}
              {currentAct.hazardsOrDoors && currentAct.hazardsOrDoors.length > 0 && (
                <div className="p-3 rounded-xl bg-rose-950/30 border border-rose-500/35 space-y-1.5">
                  <div className="text-xs font-bold text-rose-200 flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-rose-400" />
                    <span>Interactive Doors, Vision &amp; Hazards</span>
                  </div>
                  <ul className="list-disc list-inside text-xs text-rose-100/90 space-y-1">
                    {currentAct.hazardsOrDoors.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* DM Run Prompts */}
              <div className="p-3.5 rounded-xl bg-zinc-900/70 border border-zinc-800 space-y-2">
                <div className="text-xs font-bold text-emerald-300 uppercase tracking-wider flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Step-by-Step DM Prompts</span>
                </div>
                <ol className="list-decimal list-inside space-y-1.5 text-xs text-zinc-200 leading-relaxed">
                  {currentAct.prompts.map((prompt, idx) => (
                    <li key={idx}>{prompt}</li>
                  ))}
                </ol>
              </div>
            </>
          ) : null}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 bg-zinc-900/90 border-t border-zinc-800 flex items-center justify-between gap-3 flex-wrap">
          <label className="flex items-center gap-2 text-xs text-zinc-400 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={dontShowAgain}
              onChange={(e) => setDontShowAgain(e.target.checked)}
              className="rounded border-zinc-600 bg-zinc-950 accent-amber-500"
            />
            <span>Don&apos;t auto-open next time (reopen anytime via DM Guide button)</span>
          </label>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={currentIdx <= 0}
              onClick={() => setActiveTab(TAB_ORDER[Math.max(0, currentIdx - 1)])}
              className="px-2.5 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 disabled:opacity-40 text-xs font-medium text-zinc-200 flex items-center gap-1 transition-colors"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Prev</span>
            </button>
            {currentIdx < TAB_ORDER.length - 1 ? (
              <button
                type="button"
                onClick={() => setActiveTab(TAB_ORDER[currentIdx + 1])}
                className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-xs font-semibold text-white flex items-center gap-1 transition-colors"
              >
                <span>Next Act</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => onClose(dontShowAgain)}
              className="px-4 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-bold transition-colors"
            >
              Got It — Ready to Run
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
