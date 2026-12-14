// AUTO-GENERATED 100% 2D -> 3D Spell & VFX Parity Bridge (all 208 MistWalker 2D JB2A spells)
// Strictly read-only mirror inside Mistwalker 3D so toggling 2D <-> 3D never produces blank space.

import type { VfxArchetype3D, VfxRecipe3D } from './vfxTypes';

export interface Jb2aSpellBridgeEntry {
  id: string;
  name: string;
  label: string;
  level: number;
  school: string;
  paradigm: string;
  defaultSizeFt: number;
  color: string;
  webm: string;
  thumb: string;
  isPersistent: boolean;
  archetype: VfxArchetype3D;
  tags: string[];
}

export const JB2A_2D_SPELL_BRIDGE: Jb2aSpellBridgeEntry[] = [
  {
    "id": "fireball",
    "name": "Fireball",
    "label": "Fireball (20ft Sphere)",
    "level": 3,
    "school": "evocation",
    "paradigm": "point",
    "defaultSizeFt": 20,
    "color": "#f97316",
    "webm": "/jb2a/Library/3rd_Level/Fireball/FireballExplosion_01_Orange_800x800.webm",
    "thumb": "/jb2a/Library/3rd_Level/Fireball/FireballExplosion_01_Orange_Thumb.webp",
    "isPersistent": false,
    "archetype": "volumetric_explosion",
    "tags": [
      "fireball",
      "fire ball",
      "fire burst",
      "delayed blast fireball"
    ]
  },
  {
    "id": "fire_bolt",
    "name": "Fire Bolt",
    "label": "Fire Bolt (Ranged Spell)",
    "level": 0,
    "school": "evocation",
    "paradigm": "projectile",
    "defaultSizeFt": 5,
    "color": "#ea580c",
    "webm": "/jb2a/Library/Cantrip/Fire_Bolt/FireBolt_01_Regular_Orange_30ft_1600x400.webm",
    "thumb": "/jb2a/Library/Cantrip/Fire_Bolt/FireBolt_01_Regular_Orange_Thumb.webp",
    "isPersistent": false,
    "archetype": "homing_projectile",
    "tags": [
      "fire",
      "cantrip",
      "projectile",
      "bolt",
      "evocation"
    ]
  },
  {
    "id": "burning_hands",
    "name": "Burning Hands",
    "label": "Burning Hands (15ft Cone)",
    "level": 1,
    "school": "evocation",
    "paradigm": "cone",
    "defaultSizeFt": 15,
    "color": "#f97316",
    "webm": "/jb2a/Library/1st_Level/Burning_Hands/BurningHands_01_Regular_Orange_600x600.webm",
    "thumb": "/jb2a/Library/1st_Level/Burning_Hands/BurningHands_01_Regular_Orange_Thumb.webp",
    "isPersistent": false,
    "archetype": "volumetric_cone",
    "tags": [
      "fire",
      "cone",
      "evocation",
      "flames"
    ]
  },
  {
    "id": "cone_of_cold",
    "name": "Cone of Cold",
    "label": "Cone of Cold (60ft Cone)",
    "level": 5,
    "school": "evocation",
    "paradigm": "cone",
    "defaultSizeFt": 60,
    "color": "#38bdf8",
    "webm": "/jb2a/Library/5th_Level/Cone_Of_Cold/ConeOfCold_01_Regular_Blue_600x600.webm",
    "thumb": "/jb2a/Library/5th_Level/Cone_Of_Cold/ConeOfCold_01_Regular_Blue_Thumb.webp",
    "isPersistent": false,
    "archetype": "volumetric_cone",
    "tags": [
      "cone of cold",
      "frost cone",
      "freezing breath"
    ]
  },
  {
    "id": "ray_of_frost",
    "name": "Ray of Frost",
    "label": "Ray of Frost (Beam)",
    "level": 0,
    "school": "evocation",
    "paradigm": "projectile",
    "defaultSizeFt": 5,
    "color": "#38bdf8",
    "webm": "/jb2a/Library/Cantrip/Ray_Of_Frost/RayOfFrost_01_Regular_Blue_05ft_600x400.webm",
    "thumb": "/jb2a/Library/Cantrip/Ray_Of_Frost/RayOfFrost_01_Regular_Blue_Thumb.webp",
    "isPersistent": false,
    "archetype": "homing_projectile",
    "tags": [
      "cold",
      "cantrip",
      "ray",
      "frost",
      "evocation"
    ]
  },
  {
    "id": "lightning_bolt",
    "name": "Lightning Bolt",
    "label": "Lightning Bolt (100ft Line)",
    "level": 3,
    "school": "evocation",
    "paradigm": "line",
    "defaultSizeFt": 100,
    "color": "#3b82f6",
    "webm": "/jb2a/Library/3rd_Level/Lightning_Bolt/LightningBolt_01_Regular_Blue_4000x200.webm",
    "thumb": "/jb2a/Library/3rd_Level/Lightning_Bolt/LightningBolt_01_Regular_Blue_Thumb.webp",
    "isPersistent": false,
    "archetype": "procedural_lightning",
    "tags": [
      "lightning",
      "line",
      "evocation",
      "shock"
    ]
  },
  {
    "id": "call_lightning",
    "name": "Call Lightning",
    "label": "Call Lightning (Storm Strike)",
    "level": 3,
    "school": "conjuration",
    "paradigm": "point",
    "defaultSizeFt": 10,
    "color": "#60a5fa",
    "webm": "/jb2a/Library/3rd_Level/Call_Lightning/CallLightning_01_Blue_1000x1000.webm",
    "thumb": "/jb2a/Library/3rd_Level/Call_Lightning/CallLightning_01_Blue_Thumb.webp",
    "isPersistent": false,
    "archetype": "procedural_lightning",
    "tags": [
      "call lightning",
      "storm strike",
      "lightning storm"
    ]
  },
  {
    "id": "chain_lightning",
    "name": "Chain Lightning",
    "label": "Chain Lightning (Arcing)",
    "level": 6,
    "school": "evocation",
    "paradigm": "projectile",
    "defaultSizeFt": 10,
    "color": "#3b82f6",
    "webm": "/jb2a/Library/6th_Level/Chain_Lightning/ChainLightning_01_Regular_Blue_05ft_Primary_600x400.webm",
    "thumb": "/jb2a/Library/6th_Level/Chain_Lightning/ChainLightning_01_Regular_Blue_Primary_Thumb.webp",
    "isPersistent": false,
    "archetype": "procedural_lightning",
    "tags": [
      "lightning",
      "evocation",
      "chain"
    ]
  },
  {
    "id": "witch_bolt",
    "name": "Witch Bolt",
    "label": "Witch Bolt (Sustained Arc)",
    "level": 1,
    "school": "evocation",
    "paradigm": "projectile",
    "defaultSizeFt": 30,
    "color": "#3b82f6",
    "webm": "/jb2a/Library/1st_Level/Witch_Bolt/WitchBolt_01_Regular_Blue_05ft_600x400.webm",
    "thumb": "/jb2a/Library/1st_Level/Witch_Bolt/WitchBolt_01_Regular_Blue_Thumb.webp",
    "isPersistent": false,
    "archetype": "procedural_lightning",
    "tags": [
      "witch bolt",
      "continuous lightning"
    ]
  },
  {
    "id": "eldritch_blast",
    "name": "Eldritch Blast",
    "label": "Eldritch Blast (Force Beam)",
    "level": 0,
    "school": "evocation",
    "paradigm": "projectile",
    "defaultSizeFt": 5,
    "color": "#a855f7",
    "webm": "/jb2a/Library/Cantrip/Eldritch_Blast/EldritchBlast_01_Regular_Purple_05ft_600x400.webm",
    "thumb": "/jb2a/Library/Cantrip/Eldritch_Blast/EldritchBlast_01_Regular_Purple_Thumb.webp",
    "isPersistent": false,
    "archetype": "homing_projectile",
    "tags": [
      "eldritch blast",
      "agonizing blast",
      "eldritch bolt"
    ]
  },
  {
    "id": "magic_missile",
    "name": "Magic Missile",
    "label": "Magic Missile (Force Dart)",
    "level": 1,
    "school": "evocation",
    "paradigm": "projectile",
    "defaultSizeFt": 5,
    "color": "#c084fc",
    "webm": "/jb2a/Library/1st_Level/Magic_Missile/MagicMissile_01_Regular_Purple_05ft_01_600x400.webm",
    "thumb": "/jb2a/Library/1st_Level/Magic_Missile/MagicMissile_01_Regular_Purple_Thumb.webp",
    "isPersistent": false,
    "archetype": "homing_projectile",
    "tags": [
      "force",
      "dart",
      "evocation",
      "magic missile"
    ]
  },
  {
    "id": "shield",
    "name": "Shield",
    "label": "Shield (Abjuration Barrier)",
    "level": 1,
    "school": "abjuration",
    "paradigm": "aura",
    "defaultSizeFt": 5,
    "color": "#38bdf8",
    "webm": "/jb2a/Library/1st_Level/Shield/Shield_01_Regular_Blue_Complete_400x400.webm",
    "thumb": "/jb2a/Library/1st_Level/Shield/Shield_01_Regular_Blue_Thumb.webp",
    "isPersistent": true,
    "archetype": "fresnel_dome",
    "tags": [
      "shield",
      "arcane shield",
      "shield spell"
    ]
  },
  {
    "id": "shield_of_faith",
    "name": "Shield of Faith",
    "label": "Shield of Faith (Luminous Protective Barrier)",
    "level": 1,
    "school": "abjuration",
    "paradigm": "aura",
    "defaultSizeFt": 5,
    "color": "#facc15",
    "webm": "/jb2a/Community/JackKerouac/energy_shield_CIRCLE_02.webm",
    "thumb": "/jb2a/Community/JackKerouac/energy_shield_CIRCLE_02.webm",
    "isPersistent": true,
    "archetype": "fresnel_dome",
    "tags": [
      "shield of faith",
      "shield offaith",
      "faith shield",
      "divine shield",
      "holy shield",
      "protective ward"
    ]
  },
  {
    "id": "cure_wounds",
    "name": "Cure Wounds",
    "label": "Cure Wounds (Healing Light)",
    "level": 1,
    "school": "evocation",
    "paradigm": "point",
    "defaultSizeFt": 10,
    "color": "#10b981",
    "webm": "/jb2a/Library/1st_Level/Cure_Wounds/CureWounds_01_Blue_200x200.webm",
    "thumb": "/jb2a/Library/1st_Level/Cure_Wounds/CureWounds_01_Blue_Thumb.webp",
    "isPersistent": false,
    "archetype": "rising_heal_aura",
    "tags": [
      "healing",
      "cure wounds",
      "radiant",
      "evocation"
    ]
  },
  {
    "id": "bless",
    "name": "Bless",
    "label": "Bless (Divine Aura)",
    "level": 1,
    "school": "enchantment",
    "paradigm": "aura",
    "defaultSizeFt": 5,
    "color": "#fbbf24",
    "webm": "/jb2a/Library/1st_Level/Bless/Bless_01_Regular_Yellow_Intro_200x200.webm",
    "thumb": "/jb2a/Library/1st_Level/Bless/Bless_01_Regular_Yellow_Thumb.webp",
    "isPersistent": true,
    "archetype": "fresnel_dome",
    "tags": [
      "bless",
      "divine bless",
      "sacred bless"
    ]
  },
  {
    "id": "sacred_flame",
    "name": "Sacred Flame",
    "label": "Sacred Flame (Radiant Pillar)",
    "level": 0,
    "school": "evocation",
    "paradigm": "point",
    "defaultSizeFt": 10,
    "color": "#fbbf24",
    "webm": "/jb2a/Library/Cantrip/Sacred_Flame/SacredFlameSource_01_Regular_Yellow_400x400.webm",
    "thumb": "/jb2a/Library/Cantrip/Sacred_Flame/SacredFlameSource_01_Regular_Yellow_Thumb.webp",
    "isPersistent": false,
    "archetype": "vertical_pillar",
    "tags": [
      "radiant",
      "sacred flame",
      "cantrip",
      "evocation"
    ]
  },
  {
    "id": "guiding_bolt",
    "name": "Guiding Bolt",
    "label": "Guiding Bolt (Radiant Blast)",
    "level": 1,
    "school": "evocation",
    "paradigm": "projectile",
    "defaultSizeFt": 10,
    "color": "#fbbf24",
    "webm": "/jb2a/Library/1st_Level/Guiding_Bolt/GuidingBolt_01_Regular_BlueYellow_05ft_600x400.webm",
    "thumb": "/jb2a/Library/1st_Level/Guiding_Bolt/GuidingBolt_01_Regular_BlueYellow_Thumb.webp",
    "isPersistent": false,
    "archetype": "homing_projectile",
    "tags": [
      "radiant",
      "guiding bolt",
      "projectile",
      "evocation"
    ]
  },
  {
    "id": "scorching_ray",
    "name": "Scorching Ray",
    "label": "Scorching Ray (Fire Beam)",
    "level": 2,
    "school": "evocation",
    "paradigm": "projectile",
    "defaultSizeFt": 10,
    "color": "#ea580c",
    "webm": "/jb2a/Library/2nd_Level/Scorching_Ray/ScorchingRay_01_Regular_Orange_05ft_600x400.webm",
    "thumb": "/jb2a/Library/2nd_Level/Scorching_Ray/ScorchingRay_01_Regular_Orange_Thumb.webp",
    "isPersistent": false,
    "archetype": "homing_projectile",
    "tags": [
      "fire",
      "ray",
      "scorching ray",
      "evocation"
    ]
  },
  {
    "id": "misty_step",
    "name": "Misty Step",
    "label": "Misty Step (Arcane Blink)",
    "level": 2,
    "school": "conjuration",
    "paradigm": "point",
    "defaultSizeFt": 5,
    "color": "#818cf8",
    "webm": "/jb2a/Library/2nd_Level/Misty_Step/MistyStep_01_Regular_Blue_400x400.webm",
    "thumb": "/jb2a/Library/2nd_Level/Misty_Step/MistyStep_01_Regular_Blue_Thumb.webp",
    "isPersistent": false,
    "archetype": "two_phase_teleport",
    "tags": [
      "misty step",
      "arcane blink",
      "conjuration",
      "escape"
    ]
  },
  {
    "id": "thunder_step",
    "name": "Thunder Step",
    "label": "Concussive Thunderclap Teleport",
    "level": 3,
    "school": "conjuration",
    "paradigm": "point",
    "defaultSizeFt": 10,
    "color": "#38bdf8",
    "webm": "/jb2a/Community/JackKerouac/clouds_lightning_CIRCLE_01.webm",
    "thumb": "/jb2a/Community/JackKerouac/clouds_lightning_CIRCLE_01.webm",
    "isPersistent": false,
    "archetype": "two_phase_teleport",
    "tags": [
      "thunder step",
      "thunder teleport",
      "thunder",
      "conjuration"
    ]
  },
  {
    "id": "fey_step",
    "name": "Fey Step",
    "label": "Faerie Shimmer Misty Blink",
    "level": 2,
    "school": "conjuration",
    "paradigm": "point",
    "defaultSizeFt": 5,
    "color": "#c084fc",
    "webm": "/jb2a/Library/Generic/Creature/FairiesLoop01_01_Regular_BluePurple_600x600.webm",
    "thumb": "/jb2a/Library/2nd_Level/Misty_Step/MistyStep_01_Regular_Blue_Thumb.webp",
    "isPersistent": false,
    "archetype": "two_phase_teleport",
    "tags": [
      "fey step",
      "eladrin",
      "fey",
      "teleport",
      "blink"
    ]
  },
  {
    "id": "shadow_step",
    "name": "Shadow Step",
    "label": "Umbral Shadow Phase Blink",
    "level": 2,
    "school": "illusion",
    "paradigm": "point",
    "defaultSizeFt": 5,
    "color": "#64748b",
    "webm": "/jb2a/Library/2nd_Level/Darkness/Darkness_01_Black_600x600.webm",
    "thumb": "/jb2a/Library/2nd_Level/Darkness/Darkness_01_Black_600x600.webm",
    "isPersistent": false,
    "archetype": "two_phase_teleport",
    "tags": [
      "shadow step",
      "monk",
      "shadow",
      "teleport",
      "ninja"
    ]
  },
  {
    "id": "vortex_warp",
    "name": "Vortex Warp",
    "label": "Arcane Spatial Distortion Warp",
    "level": 2,
    "school": "transmutation",
    "paradigm": "point",
    "defaultSizeFt": 5,
    "color": "#6366f1",
    "webm": "/jb2a/Library/Generic/Portals/Portal_Bright_Yellow_H_400x400.webm",
    "thumb": "/jb2a/Library/Generic/Portals/Portal_Bright_Yellow_H_Thumb.webp",
    "isPersistent": false,
    "archetype": "volumetric_explosion",
    "tags": [
      "vortex warp",
      "teleport",
      "warp",
      "transmutation",
      "spatial"
    ]
  },
  {
    "id": "thunderwave",
    "name": "Thunderwave",
    "label": "Thunderwave (15ft Blast)",
    "level": 1,
    "school": "evocation",
    "paradigm": "point",
    "defaultSizeFt": 15,
    "color": "#60a5fa",
    "webm": "/jb2a/Library/1st_Level/Thunderwave/Thunderwave_01_Bright_Blue_BLeft_600x600.webm",
    "thumb": "/jb2a/Library/1st_Level/Thunderwave/Thunderwave_01_Bright_Blue_BLeft_Thumb.webp",
    "isPersistent": false,
    "archetype": "volumetric_explosion",
    "tags": [
      "thunder",
      "cube",
      "evocation",
      "wave"
    ]
  },
  {
    "id": "shatter",
    "name": "Shatter",
    "label": "Shatter (Resonant Blast)",
    "level": 2,
    "school": "evocation",
    "paradigm": "point",
    "defaultSizeFt": 10,
    "color": "#38bdf8",
    "webm": "/jb2a/Library/2nd_Level/Shatter/Shatter_01_Blue_400x400.webm",
    "thumb": "/jb2a/Library/2nd_Level/Shatter/Shatter_01_Blue_Thumb.webp",
    "isPersistent": false,
    "archetype": "volumetric_explosion",
    "tags": [
      "thunder",
      "shatter",
      "evocation",
      "aoe"
    ]
  },
  {
    "id": "spirit_guardians",
    "name": "Spirit Guardians",
    "label": "Spirit Guardians (15ft Orbit)",
    "level": 3,
    "school": "conjuration",
    "paradigm": "aura",
    "defaultSizeFt": 15,
    "color": "#fbbf24",
    "webm": "/jb2a/Library/3rd_Level/Spirit_Guardians/SpiritGuardians_01_Light_BlueYellow_600x600.webm",
    "thumb": "/jb2a/Library/3rd_Level/Spirit_Guardians/SpiritGuardians_01_Light_BlueYellow_Thumb.webp",
    "isPersistent": true,
    "archetype": "fresnel_dome",
    "tags": [
      "radiant",
      "aura",
      "conjuration",
      "guardians"
    ]
  },
  {
    "id": "spiritual_weapon",
    "name": "Spiritual Weapon",
    "label": "Spiritual Weapon (Spectral Mace)",
    "level": 2,
    "school": "evocation",
    "paradigm": "point",
    "defaultSizeFt": 10,
    "color": "#fbbf24",
    "webm": "/jb2a/Library/2nd_Level/Spiritual_Weapon/SpiritualWeapon_Club01_02_Spectral_Green_400x400.webm",
    "thumb": "/jb2a/Library/2nd_Level/Spiritual_Weapon/SpiritualWeapon_Club01_02_Spectral_Green_Thumb.webp",
    "isPersistent": true,
    "archetype": "ground_video_decal",
    "tags": [
      "force",
      "weapon",
      "evocation",
      "spectral"
    ]
  },
  {
    "id": "cloud_of_daggers",
    "name": "Cloud of Daggers",
    "label": "Cloud of Daggers (Spinning Blades)",
    "level": 2,
    "school": "conjuration",
    "paradigm": "point",
    "defaultSizeFt": 5,
    "color": "#94a3b8",
    "webm": "/jb2a/Library/2nd_Level/Cloud_Of_Daggers/CloudOfDaggers_01_Light_Blue_400x400.webm",
    "thumb": "/jb2a/Library/2nd_Level/Cloud_Of_Daggers/CloudOfDaggers_01_Light_Blue_Thumb.webp",
    "isPersistent": true,
    "archetype": "ground_video_decal",
    "tags": [
      "slashing",
      "daggers",
      "conjuration",
      "blades"
    ]
  },
  {
    "id": "arms_of_hadar",
    "name": "Arms of Hadar",
    "label": "Arms of Hadar (Dark Tentacles)",
    "level": 1,
    "school": "conjuration",
    "paradigm": "point",
    "defaultSizeFt": 10,
    "color": "#581c87",
    "webm": "/jb2a/Library/1st_Level/Arms_Of_Hadar/ArmsOfHadar_01_Dark_Purple_500x500.webm",
    "thumb": "/jb2a/Library/1st_Level/Arms_Of_Hadar/ArmsOfHadar_01_Dark_Purple_Thumb.webp",
    "isPersistent": false,
    "archetype": "volumetric_explosion",
    "tags": [
      "necrotic",
      "tentacles",
      "conjuration",
      "hadar"
    ]
  },
  {
    "id": "disintegrate",
    "name": "Disintegrate",
    "label": "Disintegrate (Green Ray)",
    "level": 6,
    "school": "transmutation",
    "paradigm": "projectile",
    "defaultSizeFt": 30,
    "color": "#22c55e",
    "webm": "/jb2a/Library/6th_Level/Disintegrate/Disintegrate_01_Regular_Green01_05ft_600x400.webm",
    "thumb": "/jb2a/Library/6th_Level/Disintegrate/Disintegrate_01_Regular_Green01_Thumb.webp",
    "isPersistent": false,
    "archetype": "homing_projectile",
    "tags": [
      "force",
      "disintegrate",
      "transmutation",
      "green ray"
    ]
  },
  {
    "id": "darkness",
    "name": "Darkness",
    "label": "Darkness (15ft Magical Void)",
    "level": 2,
    "school": "evocation",
    "paradigm": "point",
    "defaultSizeFt": 15,
    "color": "#09090b",
    "webm": "/jb2a/Library/2nd_Level/Darkness/Darkness_01_Black_600x600.webm",
    "thumb": "/jb2a/Library/2nd_Level/Darkness/Darkness_01_Black_Thumb.webp",
    "isPersistent": true,
    "archetype": "ground_video_decal",
    "tags": [
      "darkness",
      "void",
      "evocation",
      "shadow"
    ]
  },
  {
    "id": "fog_cloud",
    "name": "Fog Cloud",
    "label": "Fog Cloud (20ft Obscuring Fog)",
    "level": 1,
    "school": "conjuration",
    "paradigm": "point",
    "defaultSizeFt": 20,
    "color": "#cbd5e1",
    "webm": "/jb2a/Library/1st_Level/Fog_Cloud/FogCloud_01_White_800x800.webm",
    "thumb": "/jb2a/Library/1st_Level/Fog_Cloud/FogCloud_01_White_Thumb.webp",
    "isPersistent": true,
    "archetype": "ground_video_decal",
    "tags": [
      "fog",
      "cloud",
      "conjuration",
      "mist"
    ]
  },
  {
    "id": "web",
    "name": "Web",
    "label": "Web (20ft Sticky Webbing)",
    "level": 2,
    "school": "conjuration",
    "paradigm": "point",
    "defaultSizeFt": 20,
    "color": "#e2e8f0",
    "webm": "/jb2a/Library/Generic/Template/Circle/Web/002/Template_Circle_WebComplete_002_001_White_5x5_1000.webm",
    "thumb": "/jb2a/Library/Generic/Template/Circle/Web/002/Template_Circle_WebComplete_002_001_White_5x5_Thumb.webp",
    "isPersistent": true,
    "archetype": "ground_video_decal",
    "tags": [
      "web",
      "restraint",
      "conjuration"
    ]
  },
  {
    "id": "moonbeam",
    "name": "Moonbeam",
    "label": "Moonbeam (Silver Light Cylinder)",
    "level": 2,
    "school": "evocation",
    "paradigm": "point",
    "defaultSizeFt": 5,
    "color": "#e0e7ff",
    "webm": "/jb2a/Library/2nd_Level/Moonbeam/MoonbeamComplete_01_Regular_Blue_400x400.webm",
    "thumb": "/jb2a/Library/2nd_Level/Moonbeam/MoonbeamIntro_01_Regular_Blue_Thumb.webp",
    "isPersistent": true,
    "archetype": "vertical_pillar",
    "tags": [
      "radiant",
      "moonbeam",
      "cylinder",
      "evocation"
    ]
  },
  {
    "id": "whirlwind",
    "name": "Whirlwind",
    "label": "Whirlwind (10ft Vortex)",
    "level": 7,
    "school": "evocation",
    "paradigm": "point",
    "defaultSizeFt": 10,
    "color": "#94a3b8",
    "webm": "/jb2a/Library/7th_Level/Whirlwind/Whirlwind_01_BlueGrey_01_400x400.webm",
    "thumb": "/jb2a/Library/7th_Level/Whirlwind/Whirlwind_01_BlueGrey_01_Thumb.webp",
    "isPersistent": true,
    "archetype": "vertical_pillar",
    "tags": [
      "whirlwind",
      "cyclone",
      "tornado"
    ]
  },
  {
    "id": "wall_of_fire",
    "name": "Wall of Fire",
    "label": "Wall of Fire (60ft Fiery Barrier)",
    "level": 4,
    "school": "evocation",
    "paradigm": "line",
    "defaultSizeFt": 60,
    "color": "#f97316",
    "webm": "/jb2a/Library/4th_Level/Wall_Of_Fire/WallOfFire_01_Blue_100x100.webm",
    "thumb": "/jb2a/Library/4th_Level/Wall_Of_Fire/WallOfFire_01_Blue_Thumb.webp",
    "isPersistent": true,
    "archetype": "energy_beam",
    "tags": [
      "fire",
      "wall",
      "evocation",
      "barrier"
    ]
  },
  {
    "id": "template_circle_fire",
    "name": "Circle Template (Fire)",
    "label": "Fire Area (Circle)",
    "level": 1,
    "school": "evocation",
    "paradigm": "point",
    "defaultSizeFt": 20,
    "color": "#f97316",
    "webm": "/jb2a/Library/3rd_Level/Fireball/FireballExplosion_01_Orange_800x800.webm",
    "thumb": "/jb2a/Library/3rd_Level/Fireball/FireballExplosion_01_Orange_Thumb.webp",
    "isPersistent": false,
    "archetype": "volumetric_explosion",
    "tags": [
      "template",
      "fire",
      "circle"
    ]
  },
  {
    "id": "template_circle_cold",
    "name": "Circle Template (Frost)",
    "label": "Frost Area (Circle)",
    "level": 1,
    "school": "evocation",
    "paradigm": "point",
    "defaultSizeFt": 20,
    "color": "#38bdf8",
    "webm": "/jb2a/Library/5th_Level/Cone_Of_Cold/ConeOfCold_01_Regular_Blue_600x600.webm",
    "thumb": "/jb2a/Library/5th_Level/Cone_Of_Cold/ConeOfCold_01_Regular_Blue_Thumb.webp",
    "isPersistent": false,
    "archetype": "volumetric_explosion",
    "tags": [
      "template",
      "cold",
      "circle"
    ]
  },
  {
    "id": "template_circle_radiant",
    "name": "Circle Template (Radiant)",
    "label": "Radiant Area (Circle)",
    "level": 1,
    "school": "evocation",
    "paradigm": "point",
    "defaultSizeFt": 15,
    "color": "#fbbf24",
    "webm": "/jb2a/Library/3rd_Level/Spirit_Guardians/SpiritGuardians_01_Light_BlueYellow_600x600.webm",
    "thumb": "/jb2a/Library/3rd_Level/Spirit_Guardians/SpiritGuardians_01_Light_BlueYellow_Thumb.webp",
    "isPersistent": false,
    "archetype": "volumetric_explosion",
    "tags": [
      "template",
      "radiant",
      "circle"
    ]
  },
  {
    "id": "template_circle_necrotic",
    "name": "Circle Template (Necrotic)",
    "label": "Necrotic Area (Circle)",
    "level": 1,
    "school": "evocation",
    "paradigm": "point",
    "defaultSizeFt": 15,
    "color": "#581c87",
    "webm": "/jb2a/Library/1st_Level/Arms_Of_Hadar/ArmsOfHadar_01_Dark_Purple_500x500.webm",
    "thumb": "/jb2a/Library/1st_Level/Arms_Of_Hadar/ArmsOfHadar_01_Dark_Purple_Thumb.webp",
    "isPersistent": false,
    "archetype": "volumetric_explosion",
    "tags": [
      "template",
      "necrotic",
      "circle"
    ]
  },
  {
    "id": "template_cone_fire",
    "name": "Cone Template (Fire)",
    "label": "Fire Cone (15ft)",
    "level": 1,
    "school": "evocation",
    "paradigm": "cone",
    "defaultSizeFt": 15,
    "color": "#f97316",
    "webm": "/jb2a/Library/1st_Level/Burning_Hands/BurningHands_01_Regular_Orange_600x600.webm",
    "thumb": "/jb2a/Library/1st_Level/Burning_Hands/BurningHands_01_Regular_Orange_Thumb.webp",
    "isPersistent": false,
    "archetype": "volumetric_cone",
    "tags": [
      "template",
      "fire",
      "cone"
    ]
  },
  {
    "id": "template_line_lightning",
    "name": "Line Template (Lightning)",
    "label": "Lightning Line (60ft)",
    "level": 1,
    "school": "evocation",
    "paradigm": "line",
    "defaultSizeFt": 60,
    "color": "#3b82f6",
    "webm": "/jb2a/Library/3rd_Level/Lightning_Bolt/LightningBolt_01_Regular_Blue_4000x400.webm",
    "thumb": "/jb2a/Library/3rd_Level/Lightning_Bolt/LightningBolt_01_Regular_Blue_Thumb.webp",
    "isPersistent": false,
    "archetype": "procedural_lightning",
    "tags": [
      "template",
      "lightning",
      "line"
    ]
  },
  {
    "id": "attack_greatsword",
    "name": "Greatsword Slash",
    "label": "Greatsword Heavy Cleave",
    "level": 0,
    "school": "martial",
    "paradigm": "cone",
    "defaultSizeFt": 5,
    "color": "#f8fafc",
    "webm": "/jb2a/Library/Generic/Weapon_Attacks/Melee/GreatSword01_01_Regular_White_800x600.webm",
    "thumb": "/jb2a/Library/Generic/Weapon_Attacks/Melee/GreatSword01_01_Regular_White_Thumb.webp",
    "isPersistent": false,
    "archetype": "slash_ribbon",
    "tags": [
      "martial",
      "weapon",
      "melee",
      "slashing",
      "sword"
    ]
  },
  {
    "id": "attack_slash",
    "name": "Sword Slash",
    "label": "Longsword / Scimitar Slash",
    "level": 0,
    "school": "martial",
    "paradigm": "cone",
    "defaultSizeFt": 5,
    "color": "#f97316",
    "webm": "/jb2a/Library/Generic/Weapon_Attacks/Melee/GenericSlash01_01_Regular_Orange_800x600.webm",
    "thumb": "/jb2a/Library/Generic/Weapon_Attacks/Melee/GenericSlash01_01_Regular_Orange_Thumb.webp",
    "isPersistent": false,
    "archetype": "slash_ribbon",
    "tags": [
      "martial",
      "weapon",
      "melee",
      "slashing",
      "sword"
    ]
  },
  {
    "id": "attack_dagger",
    "name": "Dagger Stab / Throw",
    "label": "Dagger Strike (30ft)",
    "level": 0,
    "school": "martial",
    "paradigm": "projectile",
    "defaultSizeFt": 5,
    "color": "#e2e8f0",
    "webm": "/jb2a/Library/Generic/Weapon_Attacks/Ranged/Dagger01_01_Regular_White_30ft_1600x400.webm",
    "thumb": "/jb2a/Library/Generic/Weapon_Attacks/Ranged/Dagger01_01_Regular_White_Thumb.webp",
    "isPersistent": false,
    "archetype": "homing_projectile",
    "tags": [
      "martial",
      "weapon",
      "melee",
      "ranged",
      "piercing",
      "dagger"
    ]
  },
  {
    "id": "attack_hammer",
    "name": "Warhammer Smash",
    "label": "Warhammer / Mace Crush",
    "level": 0,
    "school": "martial",
    "paradigm": "cone",
    "defaultSizeFt": 5,
    "color": "#f1f5f9",
    "webm": "/jb2a/Library/Generic/Weapon_Attacks/Melee/Hammer01_01_Regular_White_800x600.webm",
    "thumb": "/jb2a/Library/Generic/Weapon_Attacks/Melee/Hammer01_01_Regular_White_Thumb.webp",
    "isPersistent": false,
    "archetype": "slash_ribbon",
    "tags": [
      "martial",
      "weapon",
      "melee",
      "bludgeoning",
      "hammer"
    ]
  },
  {
    "id": "attack_bow",
    "name": "Bow Arrow Shot",
    "label": "Bow Arrow Flight (30ft)",
    "level": 0,
    "school": "martial",
    "paradigm": "projectile",
    "defaultSizeFt": 5,
    "color": "#22c55e",
    "webm": "/jb2a/Library/Generic/Weapon_Attacks/Ranged/Arrow01_01_Regular_White_30ft_1600x400.webm",
    "thumb": "/jb2a/Library/Generic/Weapon_Attacks/Ranged/Arrow01_01_Regular_White_Thumb.webp",
    "isPersistent": false,
    "archetype": "homing_projectile",
    "tags": [
      "martial",
      "weapon",
      "ranged",
      "bow",
      "arrow",
      "piercing"
    ]
  },
  {
    "id": "attack_crossbow",
    "name": "Crossbow Bolt",
    "label": "Heavy Crossbow Bolt (30ft)",
    "level": 0,
    "school": "martial",
    "paradigm": "projectile",
    "defaultSizeFt": 5,
    "color": "#f59e0b",
    "webm": "/jb2a/Library/Generic/Weapon_Attacks/Ranged/Bolt01_01_Regular_Orange_Physical_30ft_1600x400.webm",
    "thumb": "/jb2a/Library/Generic/Weapon_Attacks/Ranged/Bolt01_01_Regular_Orange_Physical_Thumb.webp",
    "isPersistent": false,
    "archetype": "homing_projectile",
    "tags": [
      "martial",
      "weapon",
      "ranged",
      "crossbow",
      "bolt",
      "piercing"
    ]
  },
  {
    "id": "attack_claw",
    "name": "Creature Claw Swipe",
    "label": "Beast / Monster Claw Attack",
    "level": 0,
    "school": "martial",
    "paradigm": "cone",
    "defaultSizeFt": 5,
    "color": "#ef4444",
    "webm": "/jb2a/Library/Generic/Creature/Claws_01_Regular_Red_400x400.webm",
    "thumb": "/jb2a/Library/Generic/Creature/Claws_01_Regular_Red_Thumb.webp",
    "isPersistent": false,
    "archetype": "slash_ribbon",
    "tags": [
      "claw",
      "claws",
      "claw swipe",
      "slashing"
    ]
  },
  {
    "id": "attack_bite",
    "name": "Creature Beast Bite",
    "label": "Beast / Monster Bite Attack",
    "level": 0,
    "school": "martial",
    "paradigm": "point",
    "defaultSizeFt": 5,
    "color": "#dc2626",
    "webm": "/jb2a/Library/Generic/Creature/Bite_01_Regular_Red_400x400.webm",
    "thumb": "/jb2a/Library/Generic/Creature/Bite_01_Regular_Red_Thumb.webp",
    "isPersistent": false,
    "archetype": "slash_ribbon",
    "tags": [
      "martial",
      "monster",
      "melee",
      "piercing",
      "bite"
    ]
  },
  {
    "id": "attack_unarmed",
    "name": "Unarmed Strike",
    "label": "Martial Arts / Unarmed Punch",
    "level": 0,
    "school": "martial",
    "paradigm": "cone",
    "defaultSizeFt": 5,
    "color": "#3b82f6",
    "webm": "/jb2a/Library/Generic/Unarmed_Attacks/Unarmed_Strike/UnarmedStrike_01_Regular_Blue_Physical01_800x600.webm",
    "thumb": "/jb2a/Library/Generic/Unarmed_Attacks/Unarmed_Strike/UnarmedStrike_01_Regular_Blue_Physical01_Thumb.webp",
    "isPersistent": false,
    "archetype": "slash_ribbon",
    "tags": [
      "martial",
      "unarmed",
      "melee",
      "bludgeoning",
      "punch"
    ]
  },
  {
    "id": "divine_smite",
    "name": "Divine Smite",
    "label": "Divine & Eldritch Smite Impact",
    "level": 2,
    "school": "evocation",
    "paradigm": "point",
    "defaultSizeFt": 10,
    "color": "#f59e0b",
    "webm": "/jb2a/Library/2nd_Level/Divine_Smite/DivineSmite_01_Regular_BlueYellow_Target_400x400.webm",
    "thumb": "/jb2a/Library/2nd_Level/Divine_Smite/DivineSmite_01_Regular_BlueYellow_Target_Thumb.webp",
    "isPersistent": false,
    "archetype": "vertical_pillar",
    "tags": [
      "smite",
      "paladin",
      "radiant",
      "eldritch smite",
      "burst",
      "damage",
      "divine smite"
    ]
  },
  {
    "id": "sneak_attack",
    "name": "Sneak Attack",
    "label": "Rogue Sneak Attack / Precision Strike",
    "level": 1,
    "school": "martial",
    "paradigm": "point",
    "defaultSizeFt": 5,
    "color": "#10b981",
    "webm": "/jb2a/Library/1st_Level/Sneak_Attack/Sneak_Attack_Dark_Green_300x300.webm",
    "thumb": "/jb2a/Library/1st_Level/Sneak_Attack/Sneak_Attack_Dark_Green_Thumb.webp",
    "isPersistent": false,
    "archetype": "slash_ribbon",
    "tags": [
      "sneak attack",
      "rogue",
      "piercing",
      "dreadful strike",
      "crit",
      "precision"
    ]
  },
  {
    "id": "flurry_of_blows",
    "name": "Flurry of Blows",
    "label": "Monk Flurry of Blows Barrage",
    "level": 0,
    "school": "martial",
    "paradigm": "cone",
    "defaultSizeFt": 5,
    "color": "#3b82f6",
    "webm": "/jb2a/Library/Generic/Unarmed_Attacks/Flurry_Of_Blows/FlurryOfBlows_01_Regular_Blue_Physical01_800x600.webm",
    "thumb": "/jb2a/Library/Generic/Unarmed_Attacks/Flurry_Of_Blows/FlurryOfBlows_01_Regular_Blue_Physical01_Thumb.webp",
    "isPersistent": false,
    "archetype": "slash_ribbon",
    "tags": [
      "monk",
      "flurry of blows",
      "unarmed",
      "punch",
      "martial",
      "barrage"
    ]
  },
  {
    "id": "stunning_strike",
    "name": "Stunning Strike",
    "label": "Concussive Ki Stunning Strike",
    "level": 0,
    "school": "martial",
    "paradigm": "point",
    "defaultSizeFt": 10,
    "color": "#a855f7",
    "webm": "/jb2a/Library/Generic/Template/Circle/TemplateStunCircle_01_Regular_Purple_800x800.webm",
    "thumb": "/jb2a/Library/Generic/Template/Circle/TemplateStunCircle_01_Regular_Purple_Thumb.webp",
    "isPersistent": false,
    "archetype": "slash_ribbon",
    "tags": [
      "stunning strike",
      "stun strike",
      "ki stun"
    ]
  },
  {
    "id": "bardic_inspiration",
    "name": "Bardic Inspiration",
    "label": "Bardic Inspiration & Encouragement",
    "level": 1,
    "school": "enchantment",
    "paradigm": "point",
    "defaultSizeFt": 10,
    "color": "#10b981",
    "webm": "/jb2a/Library/1st_Level/Bardic_Inspiration/BardicInspiration_01_Regular_GreenOrange_400x400.webm",
    "thumb": "/jb2a/Library/1st_Level/Bardic_Inspiration/BardicInspiration_01_Regular_GreenOrange_Thumb.webp",
    "isPersistent": false,
    "archetype": "volumetric_explosion",
    "tags": [
      "bard",
      "inspiration",
      "bardic inspiration",
      "buff",
      "dice",
      "song"
    ]
  },
  {
    "id": "cutting_words",
    "name": "Cutting Words / Mockery",
    "label": "Sonic Musical Discord Notes",
    "level": 0,
    "school": "enchantment",
    "paradigm": "point",
    "defaultSizeFt": 10,
    "color": "#60a5fa",
    "webm": "/jb2a/Library/Generic/Music_Notation/BeamedQuavers_01_Regular_Blue_200x200.webm",
    "thumb": "/jb2a/Library/Generic/Music_Notation/BeamedQuavers_01_Regular_Blue_Thumb.webp",
    "isPersistent": false,
    "archetype": "volumetric_explosion",
    "tags": [
      "bard",
      "mockery",
      "vicious mockery",
      "cutting words",
      "music",
      "notes",
      "dissonant whispers"
    ]
  },
  {
    "id": "hunters_mark",
    "name": "Hunter's Mark",
    "label": "Hunter's Mark / Hex Quarry Lock",
    "level": 1,
    "school": "divination",
    "paradigm": "aura",
    "defaultSizeFt": 5,
    "color": "#22c55e",
    "webm": "/jb2a/Library/1st_Level/Hunters_Mark/HuntersMark_01_Regular_Green_Loop_200x200.webm",
    "thumb": "/jb2a/Library/1st_Level/Hunters_Mark/HuntersMark_01_Regular_Green_Loop_Thumb.webp",
    "isPersistent": true,
    "archetype": "fresnel_dome",
    "tags": [
      "ranger",
      "warlock",
      "hunters mark",
      "hex",
      "quarry",
      "target"
    ]
  },
  {
    "id": "toll_the_dead",
    "name": "Toll the Dead",
    "label": "Echoing Bell of the Grave",
    "level": 0,
    "school": "necromancy",
    "paradigm": "point",
    "defaultSizeFt": 10,
    "color": "#22c55e",
    "webm": "/jb2a/Library/Cantrip/Toll_The_Dead/TollTheDead_01_Regular_Green_400x400.webm",
    "thumb": "/jb2a/Library/Cantrip/Toll_The_Dead/TollTheDead_01_Regular_Green_Thumb.webp",
    "isPersistent": false,
    "archetype": "volumetric_explosion",
    "tags": [
      "cleric",
      "toll the dead",
      "bell",
      "necrotic",
      "cantrip"
    ]
  },
  {
    "id": "flaming_sphere",
    "name": "Flaming Sphere",
    "label": "Rolling 5ft Fiery Sphere",
    "level": 2,
    "school": "conjuration",
    "paradigm": "point",
    "defaultSizeFt": 5,
    "color": "#f97316",
    "webm": "/jb2a/Library/2nd_Level/Flaming_Sphere/FlamingSphere_01_Orange_200x200.webm",
    "thumb": "/jb2a/Library/2nd_Level/Flaming_Sphere/FlamingSphere_01_Orange_Thumb.webp",
    "isPersistent": true,
    "archetype": "ground_video_decal",
    "tags": [
      "flaming sphere",
      "flame sphere",
      "fire sphere"
    ]
  },
  {
    "id": "mage_hand",
    "name": "Mage Hand",
    "label": "Spectral Arcane Hand",
    "level": 0,
    "school": "conjuration",
    "paradigm": "point",
    "defaultSizeFt": 5,
    "color": "#60a5fa",
    "webm": "/jb2a/Library/5th_Level/Arcane_Hand/ArcaneHand_Human_01_Idle_Blue_400x400.webm",
    "thumb": "/jb2a/Library/5th_Level/Arcane_Hand/ArcaneHand_Human_01_Idle_Blue_Thumb.webp",
    "isPersistent": true,
    "archetype": "ground_video_decal",
    "tags": [
      "mage hand",
      "arcane hand",
      "cantrip",
      "teleport",
      "utility"
    ]
  },
  {
    "id": "wall_of_force",
    "name": "Wall of Force",
    "label": "Impenetrable Force Barrier Sphere",
    "level": 5,
    "school": "evocation",
    "paradigm": "point",
    "defaultSizeFt": 10,
    "color": "#94a3b8",
    "webm": "/jb2a/Library/5th_Level/Wall_Of_Force/WallOfForce_01_Grey_Sphere_400x400.webm",
    "thumb": "/jb2a/Library/5th_Level/Wall_Of_Force/WallOfForce_01_Grey_Sphere_Thumb.webp",
    "isPersistent": true,
    "archetype": "ground_video_decal",
    "tags": [
      "wall of force",
      "forcecage",
      "barrier",
      "force",
      "sphere"
    ]
  },
  {
    "id": "dancing_lights",
    "name": "Dancing Lights",
    "label": "Luminescent Floating Orbs",
    "level": 0,
    "school": "evocation",
    "paradigm": "point",
    "defaultSizeFt": 5,
    "color": "#38bdf8",
    "webm": "/jb2a/Library/Cantrip/Dancing_Lights/DancingLights_01_BlueYellow_200x200.webm",
    "thumb": "/jb2a/Library/Cantrip/Dancing_Lights/DancingLights_01_BlueYellow_Thumb.webp",
    "isPersistent": true,
    "archetype": "ground_video_decal",
    "tags": [
      "dancing lights",
      "dancing wisps",
      "floating orbs"
    ]
  },
  {
    "id": "healing_word",
    "name": "Healing Word",
    "label": "Restorative Emerald Life Word (60ft Single Creature)",
    "level": 1,
    "school": "evocation",
    "paradigm": "point",
    "defaultSizeFt": 10,
    "color": "#22c55e",
    "webm": "/jb2a/Library/Generic/Healing/HealingAbility_01_Green_400x400.webm",
    "thumb": "/jb2a/Library/Generic/Healing/HealingAbility_01_Green_Thumb.webp",
    "isPersistent": false,
    "archetype": "rising_heal_aura",
    "tags": [
      "healing word",
      "word of healing"
    ]
  },
  {
    "id": "aid",
    "name": "Aid / Mass Fortitude",
    "label": "Celestial Fortitude & Healing Surge",
    "level": 2,
    "school": "abjuration",
    "paradigm": "point",
    "defaultSizeFt": 10,
    "color": "#3b82f6",
    "webm": "/jb2a/Library/Generic/Healing/HealingAbility_01_Blue_400x400.webm",
    "thumb": "/jb2a/Library/Generic/Healing/HealingAbility_01_Blue_Thumb.webp",
    "isPersistent": false,
    "archetype": "rising_heal_aura",
    "tags": [
      "aid",
      "fortitude",
      "max hp"
    ]
  },
  {
    "id": "sanctuary",
    "name": "Sanctuary",
    "label": "Protective Warding Aegis Dome",
    "level": 1,
    "school": "abjuration",
    "paradigm": "aura",
    "defaultSizeFt": 5,
    "color": "#60a5fa",
    "webm": "/jb2a/Library/5th_Level/Antilife_Shell/AntilifeShell_01_Blue_Circle_400x400.webm",
    "thumb": "/jb2a/Library/5th_Level/Antilife_Shell/Antilifeshell_01_Blue_Circle_Thumb.webp",
    "isPersistent": true,
    "archetype": "fresnel_dome",
    "tags": [
      "sanctuary",
      "antilife shell",
      "sanctuary aura",
      "aegis"
    ]
  },
  {
    "id": "grease",
    "name": "Grease",
    "label": "Slick Slippery Ground Hazard",
    "level": 1,
    "school": "conjuration",
    "paradigm": "point",
    "defaultSizeFt": 10,
    "color": "#78350f",
    "webm": "/jb2a/Library/1st_Level/Grease/Grease_Dark_Brown_600x600.webm",
    "thumb": "/jb2a/Library/1st_Level/Grease/Grease_Dark_Brown_Thumb.webp",
    "isPersistent": true,
    "archetype": "ground_video_decal",
    "tags": [
      "grease",
      "artificer",
      "wizard",
      "hazard",
      "slick"
    ]
  },
  {
    "id": "sleep",
    "name": "Sleep",
    "label": "Enchanting Dream Slumber Mist",
    "level": 1,
    "school": "enchantment",
    "paradigm": "point",
    "defaultSizeFt": 20,
    "color": "#ec4899",
    "webm": "/jb2a/Library/1st_Level/Sleep/Cloud01_01_Regular_Pink_400x400.webm",
    "thumb": "/jb2a/Library/1st_Level/Sleep/Cloud01_01_Regular_Pink_Thumb.webp",
    "isPersistent": true,
    "archetype": "ground_video_decal",
    "tags": [
      "sleep",
      "slumber",
      "cloud",
      "pink",
      "enchantment"
    ]
  },
  {
    "id": "entangle",
    "name": "Entangle",
    "label": "Grasping Thorny Vines & Roots",
    "level": 1,
    "school": "conjuration",
    "paradigm": "point",
    "defaultSizeFt": 20,
    "color": "#15803d",
    "webm": "/jb2a/Library/1st_Level/Entangle/EntangleLoop02_02_Regular_Green_500x500.webm",
    "thumb": "/jb2a/Library/1st_Level/Entangle/EntangleLoop02_02_Regular_Green_Thumb.webp",
    "isPersistent": true,
    "archetype": "ground_video_decal",
    "tags": [
      "entangle",
      "druid",
      "vines",
      "roots",
      "nature",
      "restrained"
    ]
  },
  {
    "id": "ice_storm",
    "name": "Ice Storm",
    "label": "Ice Storm (Pounding Hail from Above)",
    "level": 4,
    "school": "evocation",
    "paradigm": "point",
    "defaultSizeFt": 20,
    "color": "#38bdf8",
    "webm": "/jb2a/Library/3rd_Level/Sleet_Storm/SleetStorm_01_Blue_800x800.webm",
    "thumb": "/jb2a/Library/3rd_Level/Sleet_Storm/SleetStorm_01_Blue_Thumb.webp",
    "isPersistent": false,
    "archetype": "volumetric_explosion",
    "tags": [
      "ice storm",
      "cold",
      "blizzard",
      "frost",
      "hail"
    ]
  },
  {
    "id": "black_tentacles",
    "name": "Evard's Black Tentacles",
    "label": "Writhing Dark Void Tentacles",
    "level": 4,
    "school": "conjuration",
    "paradigm": "point",
    "defaultSizeFt": 20,
    "color": "#7e22ce",
    "webm": "/jb2a/Library/4th_Level/Black_Tentacles/BlackTentacles_01_Dark_Purple_600x600.webm",
    "thumb": "/jb2a/Library/4th_Level/Black_Tentacles/BlackTentacles_01_Dark_Purple_Thumb.webp",
    "isPersistent": true,
    "archetype": "ground_video_decal",
    "tags": [
      "black tentacles",
      "arms of hadar",
      "tentacles",
      "void",
      "restrained"
    ]
  },
  {
    "id": "gust_of_wind",
    "name": "Gust of Wind",
    "label": "60ft Howling Gale-Force Wind",
    "level": 2,
    "school": "evocation",
    "paradigm": "line",
    "defaultSizeFt": 60,
    "color": "#e2e8f0",
    "webm": "/jb2a/Library/2nd_Level/Gust_Of_Wind/GustOfWind_01_White_1200x200.webm",
    "thumb": "/jb2a/Library/2nd_Level/Gust_Of_Wind/GustOfWind_01_White_Thumb.webp",
    "isPersistent": false,
    "archetype": "energy_beam",
    "tags": [
      "gust of wind",
      "zephyr strike",
      "wind",
      "line",
      "push"
    ]
  },
  {
    "id": "caustic_brew",
    "name": "Tasha's Caustic Brew",
    "label": "30ft Corrosive Green Acid Jet",
    "level": 1,
    "school": "evocation",
    "paradigm": "line",
    "defaultSizeFt": 30,
    "color": "#84cc16",
    "webm": "/jb2a/Library/Generic/Template/Line/Breath_Weapon/BreathWeapon_Acid01_Regular_Green_30ft_Line_Burst_1200x200.webm",
    "thumb": "/jb2a/Library/Generic/Template/Line/Breath_Weapon/BreathWeapon_Acid01_Regular_Green_30ft_Line_Burst_Thumb.webp",
    "isPersistent": false,
    "archetype": "energy_beam",
    "tags": [
      "caustic brew",
      "acid",
      "line",
      "artificer",
      "corrosive"
    ]
  },
  {
    "id": "hellish_rebuke",
    "name": "Hellish Rebuke",
    "label": "Reactive Hellfire Retribution Eruption",
    "level": 1,
    "school": "evocation",
    "paradigm": "cone",
    "defaultSizeFt": 15,
    "color": "#ea580c",
    "webm": "/jb2a/Library/Generic/Template/Cone/Breath_Weapon/BreathWeapon_Fire01_Regular_Orange_30ft_Cone_Burst_600x600.webm",
    "thumb": "/jb2a/Library/Generic/Template/Cone/Breath_Weapon/BreathWeapon_Fire01_Regular_Orange_30ft_Cone_Burst_Thumb.webp",
    "isPersistent": false,
    "archetype": "volumetric_cone",
    "tags": [
      "hellish rebuke",
      "fire",
      "retribution",
      "reaction",
      "tiefling",
      "warlock"
    ]
  },
  {
    "id": "dimension_door",
    "name": "Dimension Door",
    "label": "Golden Dimensional Warp Portal",
    "level": 4,
    "school": "conjuration",
    "paradigm": "point",
    "defaultSizeFt": 5,
    "color": "#eab308",
    "webm": "/jb2a/Library/Generic/Portals/Portal_Bright_Yellow_H_400x400.webm",
    "thumb": "/jb2a/Library/Generic/Portals/Portal_Bright_Yellow_H_Thumb.webp",
    "isPersistent": false,
    "archetype": "two_phase_teleport",
    "tags": [
      "dimension door",
      "dimensional portal",
      "portal"
    ]
  },
  {
    "id": "chromatic_orb",
    "name": "Chromatic Orb",
    "label": "Concentrated Elemental Energy Beam",
    "level": 1,
    "school": "evocation",
    "paradigm": "projectile",
    "defaultSizeFt": 30,
    "color": "#0284c7",
    "webm": "/jb2a/Library/Generic/Energy/EnergyBeam_01_Regular_Blue_30ft_1600x400.webm",
    "thumb": "/jb2a/Library/Generic/Energy/EnergyAttack_01_01_Regular_Blue_Thumb.webp",
    "isPersistent": false,
    "archetype": "homing_projectile",
    "tags": [
      "chromatic orb",
      "chromatic blast",
      "elemental orb",
      "energy beam"
    ]
  },
  {
    "id": "attack_greataxe",
    "name": "Greataxe Cleave",
    "label": "Two-Handed Heavy Greataxe Swing",
    "level": 0,
    "school": "martial",
    "paradigm": "cone",
    "defaultSizeFt": 10,
    "color": "#e2e8f0",
    "webm": "/jb2a/Library/Generic/Weapon_Attacks/Melee/GreatAxe01_01_Regular_White_800x600.webm",
    "thumb": "/jb2a/Library/Generic/Weapon_Attacks/Melee/GreatAxe01_01_Regular_White_Thumb.webp",
    "isPersistent": false,
    "archetype": "slash_ribbon",
    "tags": [
      "greataxe",
      "axe",
      "cleave",
      "barbarian",
      "martial",
      "heavy"
    ]
  },
  {
    "id": "attack_battleaxe",
    "name": "Battleaxe / Handaxe",
    "label": "One-Handed Axe Chop & Cleave",
    "level": 0,
    "school": "martial",
    "paradigm": "cone",
    "defaultSizeFt": 5,
    "color": "#e2e8f0",
    "webm": "/jb2a/Library/Generic/Weapon_Attacks/Melee/Group02/MeleeAttack02_BattleAxe01_01_800x600.webm",
    "thumb": "/jb2a/Library/Generic/Weapon_Attacks/Melee/Group02/MeleeAttack02_BattleAxe01_Thumb.webp",
    "isPersistent": false,
    "archetype": "slash_ribbon",
    "tags": [
      "battleaxe",
      "handaxe",
      "axe",
      "chop",
      "martial",
      "melee"
    ]
  },
  {
    "id": "attack_spear",
    "name": "Spear / Trident Thrust",
    "label": "Piercing Polearm & Spear Thrust",
    "level": 0,
    "school": "martial",
    "paradigm": "projectile",
    "defaultSizeFt": 15,
    "color": "#e2e8f0",
    "webm": "/jb2a/Library/Generic/Weapon_Attacks/Melee/Spear01_01_Regular_White_800x600.webm",
    "thumb": "/jb2a/Library/Generic/Weapon_Attacks/Melee/Spear01_01_Regular_White_Thumb.webp",
    "isPersistent": false,
    "archetype": "homing_projectile",
    "tags": [
      "spear",
      "trident",
      "javelin",
      "thrust",
      "piercing",
      "martial"
    ]
  },
  {
    "id": "attack_quarterstaff",
    "name": "Quarterstaff Strike",
    "label": "Two-Handed Staff Strike & Sweep",
    "level": 0,
    "school": "martial",
    "paradigm": "cone",
    "defaultSizeFt": 5,
    "color": "#e2e8f0",
    "webm": "/jb2a/Library/Generic/Weapon_Attacks/Melee/Quarterstaff01_01_Regular_White_800x600.webm",
    "thumb": "/jb2a/Library/Generic/Weapon_Attacks/Melee/Quarterstaff01_01_Regular_White_Thumb.webp",
    "isPersistent": false,
    "archetype": "slash_ribbon",
    "tags": [
      "quarterstaff",
      "staff",
      "bludgeoning",
      "staff strike"
    ]
  },
  {
    "id": "attack_glaive",
    "name": "Glaive / Halberd Reach",
    "label": "Long-Reach Polearm Heavy Blade Sweep",
    "level": 0,
    "school": "martial",
    "paradigm": "cone",
    "defaultSizeFt": 10,
    "color": "#e2e8f0",
    "webm": "/jb2a/Library/Generic/Weapon_Attacks/Melee/Glaive01_01_Regular_White_800x600.webm",
    "thumb": "/jb2a/Library/Generic/Weapon_Attacks/Melee/Glaive01_01_Regular_White_Thumb.webp",
    "isPersistent": false,
    "archetype": "slash_ribbon",
    "tags": [
      "glaive",
      "halberd",
      "reach",
      "polearm",
      "heavy"
    ]
  },
  {
    "id": "druidcraft",
    "name": "Druidcraft",
    "label": "Botanical Blossom & Foliage Circle",
    "level": 0,
    "school": "transmutation",
    "paradigm": "point",
    "defaultSizeFt": 10,
    "color": "#22c55e",
    "webm": "/jb2a/Library/Generic/Nature/PlantGrowthRing02_01_Regular_GreenRed_500x500.webm",
    "thumb": "/jb2a/Library/Generic/Nature/PlantGrowthRing02_01_Regular_GreenRed_Thumb.webp",
    "isPersistent": false,
    "archetype": "volumetric_explosion",
    "tags": [
      "druidcraft",
      "plant growth",
      "nature bloom",
      "botany"
    ]
  },
  {
    "id": "elementalism",
    "name": "Elementalism",
    "label": "Elemental Water, Earth & Flame Spark",
    "level": 0,
    "school": "transmutation",
    "paradigm": "point",
    "defaultSizeFt": 5,
    "color": "#06b6d4",
    "webm": "/jb2a/Library/Generic/Cast/CastWater02_01_Regular_Blue_400x400.webm",
    "thumb": "/jb2a/Library/Generic/Cast/CastWater02_01_Regular_Blue_Thumb.webp",
    "isPersistent": false,
    "archetype": "volumetric_explosion",
    "tags": [
      "elementalism",
      "elemental spark",
      "elemental cantrip"
    ]
  },
  {
    "id": "faerie_fire",
    "name": "Faerie Fire",
    "label": "Glittering Butterfly Swarm Area",
    "level": 1,
    "school": "evocation",
    "paradigm": "point",
    "defaultSizeFt": 20,
    "color": "#c084fc",
    "webm": "/jb2a/Library/Generic/Butterflies/ButterfliesComplete01_01_Regular_BluePurple_600x600.webm",
    "thumb": "/jb2a/Library/Generic/Butterflies/ButterfliesComplete01_01_Regular_BluePurple_Thumb.webp",
    "isPersistent": true,
    "archetype": "ground_video_decal",
    "tags": [
      "faerie fire",
      "faerie",
      "butterflies",
      "glitter outline"
    ]
  },
  {
    "id": "light",
    "name": "Light",
    "label": "Light (Soft Luminescent Glow)",
    "level": 0,
    "school": "evocation",
    "paradigm": "aura",
    "defaultSizeFt": 6,
    "color": "#fde047",
    "webm": "/jb2a/Library/Generic/Cast/GenericCast01_01_Regular_Yellow_400x400.webm",
    "thumb": "/jb2a/Library/Generic/Cast/GenericCast01_01_Regular_Yellow_Thumb.webp",
    "isPersistent": true,
    "archetype": "fresnel_dome",
    "tags": [
      "light",
      "illumination",
      "radiance"
    ]
  },
  {
    "id": "guidance",
    "name": "Guidance",
    "label": "Guidance (Subtle Golden Shimmer)",
    "level": 0,
    "school": "divination",
    "paradigm": "point",
    "defaultSizeFt": 5,
    "color": "#fde047",
    "webm": "/jb2a/Library/Generic/Token_Border/TokenBorderCircleSpin_02_Regular_Blue_400x400.webm",
    "thumb": "/jb2a/Library/1st_Level/Bless/Bless_01_Regular_Yellow_Thumb.webp",
    "isPersistent": false,
    "archetype": "volumetric_explosion",
    "tags": [
      "guidance",
      "divination",
      "skill check",
      "cantrip"
    ]
  },
  {
    "id": "holy_weapon",
    "name": "Holy Weapon",
    "label": "Holy Weapon (Radiant Weapon Imbue)",
    "level": 5,
    "school": "evocation",
    "paradigm": "point",
    "defaultSizeFt": 6,
    "color": "#facc15",
    "webm": "/jb2a/Library/2nd_Level/Divine_Smite/DivineSmite_01_Regular_BlueYellow_Target_400x400.webm",
    "thumb": "/jb2a/Library/2nd_Level/Divine_Smite/DivineSmite_01_Regular_BlueYellow_Target_Thumb.webp",
    "isPersistent": false,
    "archetype": "volumetric_explosion",
    "tags": [
      "holy weapon",
      "radiant",
      "concentration",
      "weapon buff"
    ]
  },
  {
    "id": "divine_word",
    "name": "Divine Word",
    "label": "Divine Word (30ft Radiant Decree)",
    "level": 7,
    "school": "evocation",
    "paradigm": "aura",
    "defaultSizeFt": 30,
    "color": "#fef08a",
    "webm": "/jb2a/Library/Generic/Explosion/Explosion_03_Regular_BlueYellow_400x400.webm",
    "thumb": "/jb2a/Library/Generic/Explosion/Explosion_03_Regular_BlueYellow_400x400.webm",
    "isPersistent": false,
    "archetype": "fresnel_dome",
    "tags": [
      "divine word",
      "cleric",
      "radiant",
      "shockwave",
      "banish",
      "stun"
    ]
  },
  {
    "id": "healing_incense",
    "name": "Devotee's Censer: Healing Incense",
    "label": "Healing Incense (10ft Green Smoke Healing Aura)",
    "level": 1,
    "school": "evocation",
    "paradigm": "aura",
    "defaultSizeFt": 10,
    "color": "#22c55e",
    "webm": "/jb2a/Community/JAA/cloudKill.webm",
    "thumb": "/jb2a/Community/JAA/cloudKill.webp",
    "isPersistent": true,
    "archetype": "rising_heal_aura",
    "tags": [
      "healing incense",
      "healing_incense",
      "incense aura",
      "green smoke"
    ]
  },
  {
    "id": "sunbeam",
    "name": "Sunbeam",
    "label": "60ft Brilliant Solar Radiant Beam",
    "level": 6,
    "school": "evocation",
    "paradigm": "line",
    "defaultSizeFt": 60,
    "color": "#fde047",
    "webm": "/jb2a/Library/3rd_Level/Lightning_Bolt/LightningBolt_01_Regular_Blue_4000x200.webm",
    "thumb": "/jb2a/Library/1st_Level/Guiding_Bolt/GuidingBolt_01_Regular_BlueYellow_Thumb.webp",
    "isPersistent": false,
    "archetype": "energy_beam",
    "tags": [
      "sunbeam",
      "solar ray",
      "sunlight beam",
      "radiant ray",
      "fire beam"
    ]
  },
  {
    "id": "bonfire",
    "name": "Create Bonfire",
    "label": "Roaring Ground Bonfire Pyre",
    "level": 0,
    "school": "conjuration",
    "paradigm": "point",
    "defaultSizeFt": 5,
    "color": "#f97316",
    "webm": "/jb2a/Library/Generic/Fire/Campfire/Bonfire_01_Regular_Orange_400x400.webm",
    "thumb": "/jb2a/Library/Generic/Fire/Campfire/Bonfire_01_Regular_Orange_Thumb.webp",
    "isPersistent": true,
    "archetype": "vertical_pillar",
    "tags": [
      "create bonfire",
      "bonfire",
      "campfire",
      "pyre"
    ]
  },
  {
    "id": "teleport",
    "name": "Teleportation Circle",
    "label": "Rune Inscribed Arcane Gate Portal",
    "level": 5,
    "school": "conjuration",
    "paradigm": "point",
    "defaultSizeFt": 10,
    "color": "#3b82f6",
    "webm": "/jb2a/Library/Generic/Energy/Teleport/Teleport01_01_Regular_Blue_500x300.webm",
    "thumb": "/jb2a/Library/Generic/Energy/Teleport/Teleport01_01_Regular_Blue_Thumb.webp",
    "isPersistent": false,
    "archetype": "two_phase_teleport",
    "tags": [
      "teleportation circle",
      "teleport",
      "teleportation",
      "vortex warp"
    ]
  },
  {
    "id": "barkskin",
    "name": "Barkskin / Swirling Foliage",
    "label": "Protective Verdant Leaves & Bark Shield",
    "level": 2,
    "school": "transmutation",
    "paradigm": "aura",
    "defaultSizeFt": 5,
    "color": "#15803d",
    "webm": "/jb2a/Library/Generic/Nature/SwirlingLeavesComplete01_01_Regular_Green_400x400.webm",
    "thumb": "/jb2a/Library/Generic/Nature/SwirlingLeavesComplete01_01_Regular_Green_Thumb.webp",
    "isPersistent": true,
    "archetype": "fresnel_dome",
    "tags": [
      "barkskin",
      "swirling leaves",
      "foliage",
      "nature armor"
    ]
  },
  {
    "id": "detect_magic",
    "name": "Detect Magic",
    "label": "Detect Magic (Sensory Arcane Pulse)",
    "level": 1,
    "school": "divination",
    "paradigm": "aura",
    "defaultSizeFt": 30,
    "color": "#38bdf8",
    "webm": "/jb2a/Library/1st_Level/Detect_Magic/DetectMagicCircle_01_Regular_Blue_1200x1200.webm",
    "thumb": "/jb2a/Library/1st_Level/Detect_Magic/DetectMagicCircle_01_Regular_Blue_Thumb.webp",
    "isPersistent": true,
    "archetype": "fresnel_dome",
    "tags": [
      "detect magic",
      "detect",
      "divination pulse",
      "arcane sensor"
    ]
  },
  {
    "id": "wind_wall",
    "name": "Wind Wall",
    "label": "Wind Wall (50ft Linear Gale)",
    "level": 3,
    "school": "evocation",
    "paradigm": "line",
    "defaultSizeFt": 50,
    "color": "#94a3b8",
    "webm": "/jb2a/Library/3rd_Level/Wind_Wall/WindWall_01_500x100.webm",
    "thumb": "/jb2a/Library/3rd_Level/Wind_Wall/WindWall_01_Thumb.webp",
    "isPersistent": true,
    "archetype": "energy_beam",
    "tags": [
      "wind wall",
      "wind",
      "gale wall"
    ]
  },
  {
    "id": "mordenkainens_mansion",
    "name": "Mordenkainen's Magnificent Mansion",
    "label": "Mordenkainen's Magnificent Mansion (Extradimensional Portal)",
    "level": 7,
    "school": "conjuration",
    "paradigm": "point",
    "defaultSizeFt": 15,
    "color": "#c084fc",
    "webm": "/jb2a/Community/JAA/MordenkainensMagnificentMansion.webm",
    "thumb": "/jb2a/Community/JAA/MordenkainensMagnificentMansion.webp",
    "isPersistent": true,
    "archetype": "ground_video_decal",
    "tags": [
      "mordenkainens magnificent mansion",
      "magnificent mansion",
      "mansion",
      "extradimensional portal"
    ]
  },
  {
    "id": "blade_barrier",
    "name": "Blade Barrier",
    "label": "Blade Barrier (Whirling Spectral Blades)",
    "level": 6,
    "school": "evocation",
    "paradigm": "line",
    "defaultSizeFt": 60,
    "color": "#e2e8f0",
    "webm": "/jb2a/Community/JAA/bladeBarrier.webm",
    "thumb": "/jb2a/Community/JAA/bladeBarrier.webp",
    "isPersistent": true,
    "archetype": "energy_beam",
    "tags": [
      "blade barrier",
      "blade",
      "wall of blades",
      "spinning blades"
    ]
  },
  {
    "id": "glyph_of_warding",
    "name": "Glyph of Warding",
    "label": "Glyph of Warding (Arcane Floor Inscription)",
    "level": 3,
    "school": "abjuration",
    "paradigm": "point",
    "defaultSizeFt": 10,
    "color": "#fbbf24",
    "webm": "/jb2a/Community/JAA/glyphOfWarding.webm",
    "thumb": "/jb2a/Community/JAA/glyphOfWarding.webp",
    "isPersistent": true,
    "archetype": "fresnel_dome",
    "tags": [
      "glyph of warding",
      "glyph",
      "warding rune",
      "arcane trap"
    ]
  },
  {
    "id": "alarm",
    "name": "Alarm",
    "label": "Alarm (Abjuration Ward Boundary)",
    "level": 1,
    "school": "abjuration",
    "paradigm": "point",
    "defaultSizeFt": 20,
    "color": "#60a5fa",
    "webm": "/jb2a/Community/JAA/alarm.webm",
    "thumb": "/jb2a/Community/JAA/alarm.webp",
    "isPersistent": true,
    "archetype": "fresnel_dome",
    "tags": [
      "alarm",
      "alarm spell",
      "ward boundary"
    ]
  },
  {
    "id": "hold_person",
    "name": "Hold Person",
    "label": "Hold Person (Spectral Binding Chains)",
    "level": 2,
    "school": "enchantment",
    "paradigm": "aura",
    "defaultSizeFt": 6,
    "color": "#fbbf24",
    "webm": "/jb2a/Community/JAA/chain1.webm",
    "thumb": "/jb2a/Community/JAA/chain1.webm",
    "isPersistent": true,
    "archetype": "fresnel_dome",
    "tags": [
      "hold person",
      "paralyze",
      "binding"
    ]
  },
  {
    "id": "hold_monster",
    "name": "Hold Monster",
    "label": "Hold Monster (Heavy Binding Chains)",
    "level": 5,
    "school": "enchantment",
    "paradigm": "aura",
    "defaultSizeFt": 10,
    "color": "#f59e0b",
    "webm": "/jb2a/Community/JAA/chain2.webm",
    "thumb": "/jb2a/Community/JAA/chain2.webm",
    "isPersistent": true,
    "archetype": "fresnel_dome",
    "tags": [
      "hold monster",
      "monster chains"
    ]
  },
  {
    "id": "arcane_eye",
    "name": "Arcane Eye",
    "label": "Arcane Eye (Hovering Divination Oculus)",
    "level": 4,
    "school": "divination",
    "paradigm": "point",
    "defaultSizeFt": 5,
    "color": "#a855f7",
    "webm": "/jb2a/Community/JAA/arcaneEye.webm",
    "thumb": "/jb2a/Community/JAA/arcaneEye.webp",
    "isPersistent": true,
    "archetype": "ground_video_decal",
    "tags": [
      "arcane eye",
      "scrying",
      "the third eye",
      "floating eye",
      "sensor"
    ]
  },
  {
    "id": "color_spray",
    "name": "Color Spray",
    "label": "Color Spray (15ft Dazzling Prismatic Cone)",
    "level": 1,
    "school": "illusion",
    "paradigm": "cone",
    "defaultSizeFt": 15,
    "color": "#ec4899",
    "webm": "/jb2a/Community/JAA/colorSpray.webm",
    "thumb": "/jb2a/Community/JAA/colorSpray.webp",
    "isPersistent": false,
    "archetype": "volumetric_cone",
    "tags": [
      "color spray",
      "colour spray",
      "prismatic cone",
      "dazzling light"
    ]
  },
  {
    "id": "circle_of_death",
    "name": "Circle of Death",
    "label": "Circle of Death (60ft Negative Energy Burst)",
    "level": 6,
    "school": "necromancy",
    "paradigm": "point",
    "defaultSizeFt": 60,
    "color": "#4c1d95",
    "webm": "/jb2a/Community/JAA/circleOfDeath.webm",
    "thumb": "/jb2a/Community/JAA/circleOfDeath.webp",
    "isPersistent": false,
    "archetype": "volumetric_explosion",
    "tags": [
      "circle of death",
      "necrotic sphere",
      "death sphere"
    ]
  },
  {
    "id": "cloudkill",
    "name": "Cloudkill",
    "label": "Cloudkill (20ft Toxic Vapor Sphere)",
    "level": 5,
    "school": "conjuration",
    "paradigm": "point",
    "defaultSizeFt": 20,
    "color": "#84cc16",
    "webm": "/jb2a/Community/JAA/cloudKill.webm",
    "thumb": "/jb2a/Community/JAA/cloudKill.webp",
    "isPersistent": true,
    "archetype": "ground_video_decal",
    "tags": [
      "cloudkill",
      "toxic cloud",
      "poison fog",
      "poison cloud"
    ]
  },
  {
    "id": "incendiary_cloud",
    "name": "Incendiary Cloud",
    "label": "Incendiary Cloud (20ft Swirling Embers & Smoke)",
    "level": 8,
    "school": "conjuration",
    "paradigm": "point",
    "defaultSizeFt": 20,
    "color": "#ea580c",
    "webm": "/jb2a/Community/JAA/IncendiaryCloud.webm",
    "thumb": "/jb2a/Community/JAA/IncendiaryCloud.webp",
    "isPersistent": true,
    "archetype": "ground_video_decal",
    "tags": [
      "incendiary cloud",
      "burning fog",
      "fire cloud",
      "smoke and embers"
    ]
  },
  {
    "id": "crusaders_mantle",
    "name": "Crusader's Mantle",
    "label": "Crusader's Mantle (30ft Radiant Holy Aura)",
    "level": 3,
    "school": "evocation",
    "paradigm": "aura",
    "defaultSizeFt": 30,
    "color": "#f59e0b",
    "webm": "/jb2a/Community/JackKerouac/lathander_symbol_CIRCLE_01.webm",
    "thumb": "/jb2a/Community/JackKerouac/lathander_symbol_CIRCLE_01.webm",
    "isPersistent": true,
    "archetype": "fresnel_dome",
    "tags": [
      "crusaders mantle",
      "crusader's mantle",
      "mantle",
      "holy radiance"
    ]
  },
  {
    "id": "aura_of_protection",
    "name": "Aura of Protection",
    "label": "Aura of Protection (10ft Paladin Ward)",
    "level": 6,
    "school": "abjuration",
    "paradigm": "aura",
    "defaultSizeFt": 10,
    "color": "#eab308",
    "webm": "/jb2a/Community/JackKerouac/lathander_symbol_CIRCLE_01.webm",
    "thumb": "/jb2a/Community/JackKerouac/lathander_symbol_CIRCLE_01.webm",
    "isPersistent": true,
    "archetype": "fresnel_dome",
    "tags": [
      "aura of protection",
      "paladin aura",
      "protection aura"
    ]
  },
  {
    "id": "aura_of_courage",
    "name": "Aura of Courage",
    "label": "Aura of Courage (10ft Fearless Paladin Ward)",
    "level": 10,
    "school": "abjuration",
    "paradigm": "aura",
    "defaultSizeFt": 10,
    "color": "#fbbf24",
    "webm": "/jb2a/Community/JackKerouac/magic_circle_CIRCLE_01.webm",
    "thumb": "/jb2a/Community/JackKerouac/magic_circle_CIRCLE_01.webm",
    "isPersistent": true,
    "archetype": "fresnel_dome",
    "tags": [
      "aura of courage",
      "courage aura",
      "fearless ward"
    ]
  },
  {
    "id": "antilife_shell",
    "name": "Antilife Shell",
    "label": "Antilife Shell (10ft Living Creature Barrier)",
    "level": 5,
    "school": "abjuration",
    "paradigm": "aura",
    "defaultSizeFt": 10,
    "color": "#38bdf8",
    "webm": "/jb2a/Library/5th_Level/Antilife_Shell/AntilifeShell_01_Blue_Circle_400x400.webm",
    "thumb": "/jb2a/Library/5th_Level/Antilife_Shell/Antilifeshell_01_Blue_Circle_Thumb.webp",
    "isPersistent": true,
    "archetype": "fresnel_dome",
    "tags": [
      "antilife shell",
      "antilife",
      "anti life",
      "barrier"
    ]
  },
  {
    "id": "twilight_sanctuary",
    "name": "Twilight Sanctuary",
    "label": "Twilight Sanctuary / Faerie Glow (30ft Twilight Sphere)",
    "level": 2,
    "school": "evocation",
    "paradigm": "aura",
    "defaultSizeFt": 30,
    "color": "#a855f7",
    "webm": "/jb2a/Library/Generic/Creature/FairiesLoop01_01_Regular_BluePurple_600x600.webm",
    "thumb": "/jb2a/Library/Generic/Creature/FairiesLoop01_01_Regular_BluePurple_600x600.webm",
    "isPersistent": true,
    "archetype": "fresnel_dome",
    "tags": [
      "twilight sanctuary",
      "twilight",
      "faerie glow",
      "fey spirits"
    ]
  },
  {
    "id": "aura_of_vitality",
    "name": "Aura of Vitality",
    "label": "Aura of Vitality (30ft Luminous Healing Radiance)",
    "level": 3,
    "school": "evocation",
    "paradigm": "aura",
    "defaultSizeFt": 30,
    "color": "#22c55e",
    "webm": "/jb2a/Library/Generic/Healing/HealingAbility_02_Regular_GreenOrange_Loop_600x600.webm",
    "thumb": "/jb2a/Library/Generic/Healing/HealingAbility_02_Regular_GreenOrange_Loop_Thumb.webp",
    "isPersistent": true,
    "archetype": "fresnel_dome",
    "tags": [
      "aura of vitality",
      "vitality aura",
      "healing radiance"
    ]
  },
  {
    "id": "aura_of_life",
    "name": "Aura of Life",
    "label": "Aura of Life (30ft Golden Preservation Ward)",
    "level": 4,
    "school": "abjuration",
    "paradigm": "aura",
    "defaultSizeFt": 30,
    "color": "#eab308",
    "webm": "/jb2a/Library/Generic/Template/Circle/Aura/AuraThemedOrbitLoopNature01_01_Regular_Green_700x700.webm",
    "thumb": "/jb2a/Library/Generic/Template/Circle/Aura/AuraThemedOrbitCompleteNature01_01_Regular_Green_Thumb.webp",
    "isPersistent": true,
    "archetype": "fresnel_dome",
    "tags": [
      "aura of life",
      "life aura",
      "preservation ward"
    ]
  },
  {
    "id": "earth_tremor",
    "name": "Earth Tremor",
    "label": "Earth Tremor (10ft Ground Shockwave)",
    "level": 1,
    "school": "evocation",
    "paradigm": "point",
    "defaultSizeFt": 10,
    "color": "#a16207",
    "webm": "/jb2a/Community/JAA/earthTremor.webm",
    "thumb": "/jb2a/Community/JAA/earthTremor.webm",
    "isPersistent": false,
    "archetype": "volumetric_explosion",
    "tags": [
      "earth tremor",
      "tremor",
      "ground fissure",
      "shockwave"
    ]
  },
  {
    "id": "destructive_wave",
    "name": "Destructive Wave",
    "label": "Destructive Wave (30ft Paladin Thunderous Burst)",
    "level": 5,
    "school": "evocation",
    "paradigm": "point",
    "defaultSizeFt": 30,
    "color": "#facc15",
    "webm": "/jb2a/Community/JAA/destructiveWave.webm",
    "thumb": "/jb2a/Community/JAA/destructiveWave.webm",
    "isPersistent": false,
    "archetype": "volumetric_explosion",
    "tags": [
      "destructive wave",
      "thunderous wave",
      "paladin wave"
    ]
  },
  {
    "id": "ensnaring_strike",
    "name": "Ensnaring Strike",
    "label": "Ensnaring Strike (Thorny Vine Grasp)",
    "level": 1,
    "school": "conjuration",
    "paradigm": "aura",
    "defaultSizeFt": 5,
    "color": "#15803d",
    "webm": "/jb2a/Community/JAA/ensnaringStrike.webm",
    "thumb": "/jb2a/Community/JAA/ensnaringStrike.webp",
    "isPersistent": true,
    "archetype": "fresnel_dome",
    "tags": [
      "ensnaring strike",
      "snaring vines",
      "thorny grasp"
    ]
  },
  {
    "id": "insect_plague",
    "name": "Insect Plague",
    "label": "Insect Plague (20ft Swarming Biting Locusts)",
    "level": 5,
    "school": "conjuration",
    "paradigm": "point",
    "defaultSizeFt": 20,
    "color": "#713f12",
    "webm": "/jb2a/Community/JAA/InsectPlague.0.webm",
    "thumb": "/jb2a/Community/JAA/InsectPlague.0.webp",
    "isPersistent": true,
    "archetype": "ground_video_decal",
    "tags": [
      "insect plague",
      "locust swarm",
      "swarming insects"
    ]
  },
  {
    "id": "tiny_hut",
    "name": "Leomund's Tiny Hut",
    "label": "Leomund's Tiny Hut (10ft Immobile Dome)",
    "level": 3,
    "school": "evocation",
    "paradigm": "point",
    "defaultSizeFt": 10,
    "color": "#0284c7",
    "webm": "/jb2a/Community/JAA/LeomundsTinyHut.0.webm",
    "thumb": "/jb2a/Community/JAA/LeomundsTinyHut.0.webp",
    "isPersistent": true,
    "archetype": "ground_video_decal",
    "tags": [
      "leomunds tiny hut",
      "tiny hut",
      "protective dome",
      "force dome"
    ]
  },
  {
    "id": "thorn_whip",
    "name": "Thorn Whip",
    "label": "Thorn Whip (30ft Barbed Vine Lash)",
    "level": 0,
    "school": "transmutation",
    "paradigm": "ray",
    "defaultSizeFt": 30,
    "color": "#16a34a",
    "webm": "/jb2a/Community/JAA/vines4.webm",
    "thumb": "/jb2a/Community/JAA/vines4.webm",
    "isPersistent": false,
    "archetype": "energy_beam",
    "tags": [
      "thorn whip",
      "vine whip",
      "grasping vine"
    ]
  },
  {
    "id": "armor_of_agathys",
    "name": "Armor of Agathys",
    "label": "Armor of Agathys (Orbiting Spectral Rime)",
    "level": 1,
    "school": "abjuration",
    "paradigm": "aura",
    "defaultSizeFt": 5,
    "color": "#38bdf8",
    "webm": "/jb2a/Community/JackKerouac/ice_shield_rotating_SQUARE_01.webm",
    "thumb": "/jb2a/Community/JackKerouac/ice_shield_rotating_SQUARE_01.webm",
    "isPersistent": true,
    "archetype": "fresnel_dome",
    "tags": [
      "armor of agathys",
      "frost shield",
      "rime armor",
      "ice shield"
    ]
  },
  {
    "id": "holy_aura",
    "name": "Holy Aura / Channel Divinity",
    "label": "Holy Aura (Radiant Solar Dawn Crest)",
    "level": 8,
    "school": "abjuration",
    "paradigm": "aura",
    "defaultSizeFt": 30,
    "color": "#fef08a",
    "webm": "/jb2a/Community/JackKerouac/lathander_symbol_CIRCLE_01.webm",
    "thumb": "/jb2a/Community/JackKerouac/lathander_symbol_CIRCLE_01.webm",
    "isPersistent": true,
    "archetype": "fresnel_dome",
    "tags": [
      "holy aura",
      "channel divinity",
      "turn undead",
      "divine aura",
      "holy crest",
      "solar aura"
    ]
  },
  {
    "id": "fly",
    "name": "Fly",
    "label": "Fly (Flapping Spectral Wings)",
    "level": 3,
    "school": "transmutation",
    "paradigm": "aura",
    "defaultSizeFt": 5,
    "color": "#e0e7ff",
    "webm": "/jb2a/Community/JackKerouac/wings_RECTANGLE_01.webm",
    "thumb": "/jb2a/Community/JackKerouac/wings_RECTANGLE_01.webm",
    "isPersistent": true,
    "archetype": "fresnel_dome",
    "tags": [
      "fly",
      "wings",
      "flight",
      "aerial wings"
    ]
  },
  {
    "id": "blight",
    "name": "Blight / Bestow Curse",
    "label": "Blight (Withering Necrotic Skull Detonation)",
    "level": 4,
    "school": "necromancy",
    "paradigm": "point",
    "defaultSizeFt": 5,
    "color": "#701a75",
    "webm": "/jb2a/Community/JackKerouac/skull_blast_CIRCLE_01.webm",
    "thumb": "/jb2a/Community/JackKerouac/skull_blast_CIRCLE_01.webm",
    "isPersistent": false,
    "archetype": "volumetric_explosion",
    "tags": [
      "blight",
      "bestow curse",
      "wither",
      "skull blast",
      "necrotic skull"
    ]
  },
  {
    "id": "warding_bond",
    "name": "Warding Bond / Arcane Runes",
    "label": "Warding Bond (Interlocking Protective Runic Seal)",
    "level": 2,
    "school": "abjuration",
    "paradigm": "aura",
    "defaultSizeFt": 5,
    "color": "#38bdf8",
    "webm": "/jb2a/Community/JackKerouac/runes_CIRCLE_02.webm",
    "thumb": "/jb2a/Community/JackKerouac/runes_CIRCLE_02.webm",
    "isPersistent": true,
    "archetype": "fresnel_dome",
    "tags": [
      "warding bond",
      "runic ward",
      "protective runes",
      "abjuration seal"
    ]
  },
  {
    "id": "magic_circle",
    "name": "Magic Circle",
    "label": "Magic Circle (10ft Arcane Containment Boundary)",
    "level": 3,
    "school": "abjuration",
    "paradigm": "point",
    "defaultSizeFt": 10,
    "color": "#6366f1",
    "webm": "/jb2a/Community/JackKerouac/magic_circle_CIRCLE_01.webm",
    "thumb": "/jb2a/Community/JackKerouac/magic_circle_CIRCLE_01.webm",
    "isPersistent": true,
    "archetype": "ground_video_decal",
    "tags": [
      "magic circle",
      "containment circle",
      "arcane barrier"
    ]
  },
  {
    "id": "counterspell",
    "name": "Counterspell / Dispel Magic",
    "label": "Counterspell (Disruptive Anti-Magic Burst)",
    "level": 3,
    "school": "abjuration",
    "paradigm": "point",
    "defaultSizeFt": 5,
    "color": "#3b82f6",
    "webm": "/jb2a/Community/JackKerouac/energy_quickburst_CIRCLE_01.webm",
    "thumb": "/jb2a/Community/JackKerouac/energy_quickburst_CIRCLE_01.webm",
    "isPersistent": false,
    "archetype": "volumetric_explosion",
    "tags": [
      "counterspell",
      "counter spell",
      "anti magic",
      "null magic"
    ]
  },
  {
    "id": "hypnotic_pattern",
    "name": "Hypnotic Pattern",
    "label": "Hypnotic Pattern (30ft Cube Spiral)",
    "level": 3,
    "school": "illusion",
    "paradigm": "point",
    "defaultSizeFt": 15,
    "color": "#c084fc",
    "webm": "/jb2a/Community/BossLoot/Spiral_Hypnotic_Purple_01_1200x1200.webm",
    "thumb": "/jb2a/Community/BossLoot/Spiral_Hypnotic_Purple_01_1200x1200.webm",
    "isPersistent": true,
    "archetype": "ground_video_decal",
    "tags": [
      "hypnotic pattern",
      "hypnotic",
      "spiral",
      "charm",
      "incapacitate",
      "illusion"
    ]
  },
  {
    "id": "sunburst",
    "name": "Sunburst",
    "label": "Sunburst (60ft Radiant Detonation)",
    "level": 8,
    "school": "evocation",
    "paradigm": "point",
    "defaultSizeFt": 60,
    "color": "#fde047",
    "webm": "/jb2a/Community/JAA/sunburst.webm",
    "thumb": "/jb2a/Community/JAA/sunburst.webm",
    "isPersistent": false,
    "archetype": "volumetric_explosion",
    "tags": [
      "sunburst",
      "sun burst",
      "radiant",
      "blinding light",
      "solar"
    ]
  },
  {
    "id": "flame_strike",
    "name": "Flame Strike",
    "label": "Flame Strike (10ft Divine Fire Pillar)",
    "level": 5,
    "school": "evocation",
    "paradigm": "point",
    "defaultSizeFt": 10,
    "color": "#f97316",
    "webm": "/jb2a/Community/BossLoot/Bubble_1_Fire_Explosion_Front_RED_ORANGE_1200x1200.webm",
    "thumb": "/jb2a/Community/BossLoot/Bubble_1_Fire_Explosion_Front_RED_ORANGE_1200x1200.webm",
    "isPersistent": false,
    "archetype": "vertical_pillar",
    "tags": [
      "flame strike",
      "flamestrike",
      "divine fire",
      "fire pillar",
      "radiant fire"
    ]
  },
  {
    "id": "hunger_of_hadar",
    "name": "Hunger of Hadar",
    "label": "Hunger of Hadar (20ft Void Vortex)",
    "level": 3,
    "school": "conjuration",
    "paradigm": "point",
    "defaultSizeFt": 20,
    "color": "#581c87",
    "webm": "/jb2a/Community/BossLoot/Vortex_Hole_1_BLUE_PURPLE_1200x1200.webm",
    "thumb": "/jb2a/Community/BossLoot/Vortex_Hole_1_BLUE_PURPLE_1200x1200.webm",
    "isPersistent": true,
    "archetype": "ground_video_decal",
    "tags": [
      "hunger of hadar",
      "hadar",
      "void sphere",
      "eldritch void",
      "blackness"
    ]
  },
  {
    "id": "finger_of_death",
    "name": "Finger of Death",
    "label": "Finger of Death (Necrotic Ray)",
    "level": 7,
    "school": "necromancy",
    "paradigm": "ray",
    "defaultSizeFt": 5,
    "color": "#22c55e",
    "webm": "/jb2a/Community/JackKerouac/disintegration_beam_RAY_01.webm",
    "thumb": "/jb2a/Community/JackKerouac/disintegration_beam_RAY_01.webm",
    "isPersistent": false,
    "archetype": "energy_beam",
    "tags": [
      "finger of death",
      "death ray",
      "necrotic beam",
      "power word kill"
    ]
  },
  {
    "id": "invisibility",
    "name": "Invisibility",
    "label": "Invisibility / Greater Invisibility",
    "level": 2,
    "school": "illusion",
    "paradigm": "aura",
    "defaultSizeFt": 5,
    "color": "#38bdf8",
    "webm": "/jb2a/Community/JAA/Rings/invisibleR.webm",
    "thumb": "/jb2a/Community/JAA/Rings/invisibleR.webm",
    "isPersistent": true,
    "archetype": "fresnel_dome",
    "tags": [
      "invisibility",
      "invisible",
      "vanish",
      "stealth"
    ]
  },
  {
    "id": "mirror_image",
    "name": "Mirror Image",
    "label": "Mirror Image (Illusionary Duplicates)",
    "level": 2,
    "school": "illusion",
    "paradigm": "aura",
    "defaultSizeFt": 5,
    "color": "#a855f7",
    "webm": "/jb2a/Library/Generic/Magic_Signs/IllusionCircleComplete_02_Regular_Purple_800x800.webm",
    "thumb": "/jb2a/Library/Generic/Magic_Signs/IllusionCircleComplete_02_Regular_Purple_800x800.webm",
    "isPersistent": true,
    "archetype": "fresnel_dome",
    "tags": [
      "mirror image",
      "duplicates",
      "illusion",
      "clones"
    ]
  },
  {
    "id": "haste",
    "name": "Haste",
    "label": "Haste (Temporal Acceleration Aura)",
    "level": 3,
    "school": "transmutation",
    "paradigm": "aura",
    "defaultSizeFt": 5,
    "color": "#38bdf8",
    "webm": "/jb2a/Library/Generic/Token_Border/TokenBorderCircleSpin_01_Regular_Blue_400x400.webm",
    "thumb": "/jb2a/Library/Generic/Token_Border/TokenBorderCircleSpin_01_Regular_Blue_Thumb.webp",
    "isPersistent": true,
    "archetype": "fresnel_dome",
    "tags": [
      "haste",
      "speed",
      "quicken",
      "transmutation"
    ]
  },
  {
    "id": "absorb_elements",
    "name": "Absorb Elements",
    "label": "Absorb Elements (Elemental Ward)",
    "level": 1,
    "school": "abjuration",
    "paradigm": "aura",
    "defaultSizeFt": 5,
    "color": "#38bdf8",
    "webm": "/jb2a/Community/JackKerouac/energy_shield_CIRCLE_01.webm",
    "thumb": "/jb2a/Community/JackKerouac/energy_shield_CIRCLE_01.webm",
    "isPersistent": false,
    "archetype": "fresnel_dome",
    "tags": [
      "absorb elements",
      "elemental shield",
      "elemental resistance",
      "reaction"
    ]
  },
  {
    "id": "mage_armor",
    "name": "Mage Armor",
    "label": "Mage Armor / Blade Ward (Protective Force)",
    "level": 1,
    "school": "abjuration",
    "paradigm": "aura",
    "defaultSizeFt": 5,
    "color": "#60a5fa",
    "webm": "/jb2a/Community/JAA/magicShield.webm",
    "thumb": "/jb2a/Community/JAA/magicShield.webm",
    "isPersistent": true,
    "archetype": "fresnel_dome",
    "tags": [
      "mage armor",
      "force armor",
      "abjuration"
    ]
  },
  {
    "id": "heat_metal",
    "name": "Heat Metal",
    "label": "Heat Metal (Searing Aura)",
    "level": 2,
    "school": "transmutation",
    "paradigm": "aura",
    "defaultSizeFt": 5,
    "color": "#f97316",
    "webm": "/jb2a/Community/BossLoot/FlameShield_1_ORANGE_LOOP_1200x1200.webm",
    "thumb": "/jb2a/Community/BossLoot/FlameShield_1_ORANGE_LOOP_1200x1200.webm",
    "isPersistent": true,
    "archetype": "fresnel_dome",
    "tags": [
      "heat metal",
      "searing",
      "burning armor",
      "red hot"
    ]
  },
  {
    "id": "booming_blade",
    "name": "Booming Blade",
    "label": "Booming Blade / Thunderous Smite",
    "level": 0,
    "school": "evocation",
    "paradigm": "point",
    "defaultSizeFt": 5,
    "color": "#38bdf8",
    "webm": "/jb2a/Community/BossLoot/Radial_Lightning_Shock_01_1200x1200.webm",
    "thumb": "/jb2a/Community/BossLoot/Radial_Lightning_Shock_01_1200x1200.webm",
    "isPersistent": false,
    "archetype": "volumetric_explosion",
    "tags": [
      "booming blade",
      "thunderous smite",
      "thunder gauntlets",
      "thunder shock",
      "sonic strike"
    ]
  },
  {
    "id": "smite_elemental",
    "name": "Branding / Wrathful Smite",
    "label": "Branding Smite / Wrathful Smite / Holy Weapon",
    "level": 2,
    "school": "evocation",
    "paradigm": "point",
    "defaultSizeFt": 5,
    "color": "#facc15",
    "webm": "/jb2a/Community/BossLoot/Mindflame_Incision_ATTACK_1_1200x1200.webm",
    "thumb": "/jb2a/Community/BossLoot/Mindflame_Incision_ATTACK_1_1200x1200.webm",
    "isPersistent": false,
    "archetype": "vertical_pillar",
    "tags": [
      "branding smite",
      "wrathful smite",
      "holy weapon",
      "searing smite",
      "banishing smite",
      "smite"
    ]
  },
  {
    "id": "restoration",
    "name": "Lesser / Greater Restoration",
    "label": "Restoration / Revivify / Healing Spirit",
    "level": 2,
    "school": "abjuration",
    "paradigm": "point",
    "defaultSizeFt": 5,
    "color": "#34d399",
    "webm": "/jb2a/Community/BossLoot/Heal_1_BLUE_GREEN_1200x1200.webm",
    "thumb": "/jb2a/Community/BossLoot/Heal_1_BLUE_GREEN_1200x1200.webm",
    "isPersistent": false,
    "archetype": "rising_heal_aura",
    "tags": [
      "lesser restoration",
      "healing spirit",
      "lay on hands",
      "cleanse"
    ]
  },
  {
    "id": "silence",
    "name": "Silence",
    "label": "Silence (20ft Sustained Soundless Dome)",
    "level": 2,
    "school": "illusion",
    "paradigm": "point",
    "defaultSizeFt": 20,
    "color": "#e2e8f0",
    "webm": "/jb2a/Community/BossLoot/Wave_1_Radial_1_WHITE_1200x1200.webm",
    "thumb": "/jb2a/Community/BossLoot/Wave_1_Radial_1_WHITE_1200x1200.webm",
    "isPersistent": true,
    "archetype": "ground_video_decal",
    "tags": [
      "silence",
      "mute",
      "quiet dome",
      "soundless"
    ]
  },
  {
    "id": "command",
    "name": "Command",
    "label": "Command (Compelling Shockwave)",
    "level": 1,
    "school": "enchantment",
    "paradigm": "point",
    "defaultSizeFt": 5,
    "color": "#f8fafc",
    "webm": "/jb2a/Community/JackKerouac/shockwave_CIRCLE_01.webm",
    "thumb": "/jb2a/Community/JackKerouac/shockwave_CIRCLE_01.webm",
    "isPersistent": false,
    "archetype": "volumetric_explosion",
    "tags": [
      "command",
      "compel",
      "grovel",
      "halt",
      "flee",
      "suggestion"
    ]
  },
  {
    "id": "silvery_barbs",
    "name": "Silvery Barbs",
    "label": "Silvery Barbs (Enchantment Disruption)",
    "level": 1,
    "school": "enchantment",
    "paradigm": "point",
    "defaultSizeFt": 5,
    "color": "#f472b6",
    "webm": "/jb2a/Library/Generic/Magic_Signs/EnchantmentCircleComplete_02_Regular_Pink_800x800.webm",
    "thumb": "/jb2a/Library/Generic/Magic_Signs/EnchantmentCircleComplete_02_Regular_Pink_800x800.webm",
    "isPersistent": false,
    "archetype": "volumetric_explosion",
    "tags": [
      "silvery barbs",
      "barbs",
      "reroll",
      "distract",
      "enchantment"
    ]
  },
  {
    "id": "polymorph",
    "name": "Polymorph",
    "label": "Polymorph (Transmutation Circle)",
    "level": 4,
    "school": "transmutation",
    "paradigm": "point",
    "defaultSizeFt": 10,
    "color": "#facc15",
    "webm": "/jb2a/Library/Generic/Magic_Signs/TransmutationCircleComplete_02_Regular_Yellow_800x800.webm",
    "thumb": "/jb2a/Library/Generic/Magic_Signs/TransmutationCircleComplete_02_Regular_Yellow_800x800.webm",
    "isPersistent": false,
    "archetype": "volumetric_explosion",
    "tags": [
      "polymorph",
      "true polymorph",
      "wild shape",
      "transform",
      "shapeshift"
    ]
  },
  {
    "id": "enlarge_reduce",
    "name": "Enlarge/Reduce",
    "label": "Enlarge/Reduce (Size Shift Pulse)",
    "level": 2,
    "school": "transmutation",
    "paradigm": "aura",
    "defaultSizeFt": 5,
    "color": "#fbbf24",
    "webm": "/jb2a/Library/TMFX/Border/Circle/BorderOutPulse_01_Circle_Normal_500.webm",
    "thumb": "/jb2a/Library/TMFX/Border/Circle/BorderOutPulse_01_Circle_Thumb.webp",
    "isPersistent": true,
    "archetype": "fresnel_dome",
    "tags": [
      "enlarge/reduce",
      "enlarge",
      "reduce",
      "activate large form",
      "large form",
      "giant might"
    ]
  },
  {
    "id": "crown_of_stars",
    "name": "Crown of Stars",
    "label": "Crown of Stars (Orbiting Starlight Motes)",
    "level": 7,
    "school": "evocation",
    "paradigm": "aura",
    "defaultSizeFt": 5,
    "color": "#fde047",
    "webm": "/jb2a/Library/Generic/Twinkling_Stars/TwinklingStars_04_Orange_100x100.webm",
    "thumb": "/jb2a/Library/Generic/Twinkling_Stars/TwinklingStars_04_Thumb.webp",
    "isPersistent": true,
    "archetype": "fresnel_dome",
    "tags": [
      "crown of stars",
      "starry wisp",
      "starlight",
      "celestial motes"
    ]
  },
  {
    "id": "frostbite",
    "name": "Frostbite",
    "label": "Frostbite (Chilling Snowflake Burst)",
    "level": 0,
    "school": "evocation",
    "paradigm": "point",
    "defaultSizeFt": 5,
    "color": "#bae6fd",
    "webm": "/jb2a/Library/Generic/Ice/SnowflakeBurst_01_Regular_BlueWhite_Burst_600x600.webm",
    "thumb": "/jb2a/Library/Generic/Ice/SnowflakeBurst_01_Regular_BlueWhite_Burst_Thumb.webp",
    "isPersistent": false,
    "archetype": "volumetric_explosion",
    "tags": [
      "frostbite",
      "frost bite",
      "chill",
      "ice knife",
      "cold snap"
    ]
  },
  {
    "id": "sleet_storm",
    "name": "Sleet Storm",
    "label": "Sleet Storm (40ft Freezing Tempest)",
    "level": 3,
    "school": "conjuration",
    "paradigm": "point",
    "defaultSizeFt": 40,
    "color": "#38bdf8",
    "webm": "/jb2a/Library/3rd_Level/Sleet_Storm/SleetStorm_01_Blue_800x800.webm",
    "thumb": "/jb2a/Library/3rd_Level/Sleet_Storm/SleetStorm_01_Blue_Thumb.webp",
    "isPersistent": true,
    "archetype": "ground_video_decal",
    "tags": [
      "sleet storm",
      "blizzard",
      "freezing rain",
      "ice storm"
    ]
  },
  {
    "id": "pass_without_trace",
    "name": "Pass without Trace",
    "label": "Pass without Trace (Veil of Shadows)",
    "level": 2,
    "school": "abjuration",
    "paradigm": "aura",
    "defaultSizeFt": 30,
    "color": "#94a3b8",
    "webm": "/jb2a/Community/JackKerouac/air_whisps_CIRCLE_01.webm",
    "thumb": "/jb2a/Community/JackKerouac/air_whisps_CIRCLE_01.webm",
    "isPersistent": true,
    "archetype": "fresnel_dome",
    "tags": [
      "pass without trace",
      "stealth aura",
      "veil",
      "shadow cloak"
    ]
  },
  {
    "id": "death_ward",
    "name": "Death Ward",
    "label": "Death Ward / Beacon of Hope (Abjuration Ring)",
    "level": 4,
    "school": "abjuration",
    "paradigm": "aura",
    "defaultSizeFt": 5,
    "color": "#60a5fa",
    "webm": "/jb2a/Library/Generic/Magic_Signs/AbjurationCircleLoop_02_Regular_Blue_800x800.webm",
    "thumb": "/jb2a/Library/Generic/Magic_Signs/AbjurationCircleLoop_02_Regular_Blue_Thumb.webp",
    "isPersistent": true,
    "archetype": "fresnel_dome",
    "tags": [
      "death ward",
      "abjuration",
      "protection"
    ]
  },
  {
    "id": "guardian_of_faith",
    "name": "Guardian of Faith",
    "label": "Guardian of Faith (Spectral Sentinel)",
    "level": 4,
    "school": "conjuration",
    "paradigm": "point",
    "defaultSizeFt": 10,
    "color": "#fde047",
    "webm": "/jb2a/Community/JAA/guardianPortrait.webm",
    "thumb": "/jb2a/Community/JAA/guardianPortrait.webm",
    "isPersistent": true,
    "archetype": "ground_video_decal",
    "tags": [
      "guardian of faith",
      "spectral guardian",
      "celestial sentinel"
    ]
  },
  {
    "id": "conjure_summon",
    "name": "Conjure Animals / Summon Beast",
    "label": "Conjuration Circle (Summon Beast / Heroes' Feast)",
    "level": 3,
    "school": "conjuration",
    "paradigm": "point",
    "defaultSizeFt": 10,
    "color": "#facc15",
    "webm": "/jb2a/Library/Generic/Magic_Signs/ConjurationCircleComplete_02_Regular_Yellow_800x800.webm",
    "thumb": "/jb2a/Library/Generic/Magic_Signs/ConjurationCircleComplete_02_Regular_Yellow_800x800.webm",
    "isPersistent": false,
    "archetype": "volumetric_explosion",
    "tags": [
      "conjure animals",
      "summon beast",
      "heroes' feast",
      "heroes feast",
      "summon",
      "conjuration"
    ]
  },
  {
    "id": "stone_shape",
    "name": "Stone Shape",
    "label": "Stone Shape (Earthen Fissure)",
    "level": 4,
    "school": "transmutation",
    "paradigm": "point",
    "defaultSizeFt": 10,
    "color": "#a8a29e",
    "webm": "/jb2a/Community/JackKerouac/earth-cracks_SQUARE_01.webm",
    "thumb": "/jb2a/Community/JackKerouac/earth-cracks_SQUARE_01.webm",
    "isPersistent": true,
    "archetype": "ground_video_decal",
    "tags": [
      "stone shape",
      "mold earth",
      "earth fissure",
      "transmute rock"
    ]
  },
  {
    "id": "minor_illusion",
    "name": "Minor Illusion",
    "label": "Minor Illusion (Arcane Sigil)",
    "level": 0,
    "school": "illusion",
    "paradigm": "point",
    "defaultSizeFt": 5,
    "color": "#c084fc",
    "webm": "/jb2a/Library/Generic/Magic_Signs/Runes/IllusionRuneComplete_01_Regular_Purple_400x400.webm",
    "thumb": "/jb2a/Library/Generic/Magic_Signs/Runes/IllusionRuneComplete_01_Regular_Purple_400x400.webm",
    "isPersistent": true,
    "archetype": "ground_video_decal",
    "tags": [
      "minor illusion",
      "silent image",
      "major image",
      "illusion"
    ]
  },
  {
    "id": "prestidigitation",
    "name": "Prestidigitation",
    "label": "Prestidigitation (Transmutation Spark)",
    "level": 0,
    "school": "transmutation",
    "paradigm": "point",
    "defaultSizeFt": 5,
    "color": "#fbbf24",
    "webm": "/jb2a/Library/Generic/Magic_Signs/Runes/TransmutationRuneComplete_01_Regular_Yellow_400x400.webm",
    "thumb": "/jb2a/Library/Generic/Magic_Signs/Runes/TransmutationRuneComplete_01_Regular_Yellow_400x400.webm",
    "isPersistent": false,
    "archetype": "volumetric_explosion",
    "tags": [
      "prestidigitation",
      "cantrip",
      "spark",
      "trinket"
    ]
  },
  {
    "id": "thaumaturgy",
    "name": "Thaumaturgy",
    "label": "Thaumaturgy (Evocation Sign)",
    "level": 0,
    "school": "transmutation",
    "paradigm": "point",
    "defaultSizeFt": 5,
    "color": "#f87171",
    "webm": "/jb2a/Library/Generic/Magic_Signs/Runes/EvocationRuneComplete_01_Regular_Red_400x400.webm",
    "thumb": "/jb2a/Library/Generic/Magic_Signs/Runes/EvocationRuneComplete_01_Regular_Red_400x400.webm",
    "isPersistent": false,
    "archetype": "volumetric_explosion",
    "tags": [
      "thaumaturgy",
      "omen",
      "booming voice",
      "tremors"
    ]
  },
  {
    "id": "message_sending",
    "name": "Message / Sending",
    "label": "Message / Sending (Divination Rune)",
    "level": 0,
    "school": "divination",
    "paradigm": "point",
    "defaultSizeFt": 5,
    "color": "#38bdf8",
    "webm": "/jb2a/Library/Generic/Magic_Signs/Runes/DivinationRuneComplete_01_Regular_Blue_400x400.webm",
    "thumb": "/jb2a/Library/Generic/Magic_Signs/Runes/DivinationRuneComplete_01_Regular_Blue_400x400.webm",
    "isPersistent": false,
    "archetype": "volumetric_explosion",
    "tags": [
      "message",
      "sending",
      "telepathy",
      "whisper",
      "divination"
    ]
  },
  {
    "id": "spare_the_dying",
    "name": "Spare the Dying",
    "label": "Spare the Dying (Stabilizing Rune)",
    "level": 0,
    "school": "necromancy",
    "paradigm": "point",
    "defaultSizeFt": 5,
    "color": "#4ade80",
    "webm": "/jb2a/Library/Generic/Magic_Signs/Runes/NecromancyRuneComplete_01_Regular_Green_400x400.webm",
    "thumb": "/jb2a/Library/Generic/Magic_Signs/Runes/NecromancyRuneComplete_01_Regular_Green_400x400.webm",
    "isPersistent": false,
    "archetype": "volumetric_explosion",
    "tags": [
      "spare the dying",
      "stabilize",
      "necromancy"
    ]
  },
  {
    "id": "zephyr_strike",
    "name": "Zephyr Strike",
    "label": "Zephyr Strike (Wind-Swept Dash)",
    "level": 1,
    "school": "transmutation",
    "paradigm": "projectile",
    "defaultSizeFt": 5,
    "color": "#e2e8f0",
    "webm": "/jb2a/Community/BossLoot/Dust_1_Burst_1_Snipe_1_WHITE_RANGE_15ft_1000x400.webm",
    "thumb": "/jb2a/Community/BossLoot/Dust_1_Burst_1_Snipe_1_WHITE_RANGE_15ft_1000x400.webm",
    "isPersistent": false,
    "archetype": "homing_projectile",
    "tags": [
      "zephyr strike",
      "step of the wind",
      "wind dash",
      "gust"
    ]
  },
  {
    "id": "lightning_launcher",
    "name": "Lightning Launcher",
    "label": "Lightning Launcher (Arcing Electric Beam)",
    "level": 0,
    "school": "evocation",
    "paradigm": "projectile",
    "defaultSizeFt": 5,
    "color": "#38bdf8",
    "webm": "/jb2a/Library/Generic/Lightning/ElectricArc01_01_Regular_Blue_1600x500.webm",
    "thumb": "/jb2a/Library/Generic/Lightning/ElectricArc_01_Regular_Blue_Thumb.webp",
    "isPersistent": false,
    "archetype": "procedural_lightning",
    "tags": [
      "lightning launcher",
      "shocking grasp",
      "electric arc",
      "artificer"
    ]
  },
  {
    "id": "rage_frenzy",
    "name": "Rage / Frenzy",
    "label": "Barbarian Rage (Crimson Fury Aura)",
    "level": 0,
    "school": "martial",
    "paradigm": "aura",
    "defaultSizeFt": 5,
    "color": "#ef4444",
    "webm": "/jb2a/Community/JAA/Rings/ragingR.webm",
    "thumb": "/jb2a/Community/JAA/Rings/ragingR.webm",
    "isPersistent": true,
    "archetype": "slash_ribbon",
    "tags": [
      "rage",
      "rage (enter)",
      "extend rage",
      "frenzy",
      "reckless attack",
      "barbarian"
    ]
  },
  {
    "id": "clouds_jaunt",
    "name": "Cloud's Jaunt",
    "label": "Cloud's Jaunt (Mist Cloud Teleport)",
    "level": 0,
    "school": "conjuration",
    "paradigm": "point",
    "defaultSizeFt": 5,
    "color": "#e2e8f0",
    "webm": "/jb2a/Community/JackKerouac/smoke_explosion_CIRCLE_01.webm",
    "thumb": "/jb2a/Community/JackKerouac/smoke_explosion_CIRCLE_01.webm",
    "isPersistent": false,
    "archetype": "volumetric_explosion",
    "tags": [
      "cloud's jaunt",
      "clouds jaunt",
      "cloud’s jaunt",
      "cloud giant",
      "smoke teleport"
    ]
  },
  {
    "id": "crimson_rite",
    "name": "Crimson Rite / Blood Curse",
    "label": "Crimson Rite (Hemocraft Blood Burst)",
    "level": 0,
    "school": "necromancy",
    "paradigm": "aura",
    "defaultSizeFt": 5,
    "color": "#dc2626",
    "webm": "/jb2a/Community/JAA/bloodDripsCircle.webm",
    "thumb": "/jb2a/Community/JAA/bloodDripsCircle.webm",
    "isPersistent": true,
    "archetype": "fresnel_dome",
    "tags": [
      "crimson rite",
      "blood curse",
      "blood curse of binding",
      "blood hunter",
      "hemocraft"
    ]
  },
  {
    "id": "prismatic_spray",
    "name": "Prismatic Spray",
    "label": "Prismatic Spray (60ft Multicolor Cone)",
    "level": 7,
    "school": "evocation",
    "paradigm": "cone",
    "defaultSizeFt": 60,
    "color": "#f472b6",
    "webm": "/jb2a/Community/JAA/prismaticSpray.webm",
    "thumb": "/jb2a/Community/JAA/prismaticSpray.webm",
    "isPersistent": false,
    "archetype": "volumetric_cone",
    "tags": [
      "prismatic spray",
      "prismatic",
      "rainbow cone"
    ]
  },
  {
    "id": "dragon_breath_fire",
    "name": "Dragon Breath (Fire Cone)",
    "label": "Dragon Breath — Fire (30ft Cone)",
    "level": 0,
    "school": "evocation",
    "paradigm": "cone",
    "defaultSizeFt": 30,
    "color": "#f97316",
    "webm": "/jb2a/Community/JAA/Breaths/dragonFireCone.webm",
    "thumb": "/jb2a/Community/JAA/Breaths/dragonFireCone.webm",
    "isPersistent": false,
    "archetype": "volumetric_cone",
    "tags": [
      "fire breath",
      "dragon breath fire",
      "red dragon",
      "gold dragon"
    ]
  },
  {
    "id": "dragon_breath_poison",
    "name": "Dragon Breath (Poison Cone)",
    "label": "Dragon Breath — Poison (30ft Cone)",
    "level": 0,
    "school": "conjuration",
    "paradigm": "cone",
    "defaultSizeFt": 30,
    "color": "#22c55e",
    "webm": "/jb2a/Community/JAA/Breaths/dragonPoisonCone.webm",
    "thumb": "/jb2a/Community/JAA/Breaths/dragonPoisonCone.webm",
    "isPersistent": false,
    "archetype": "volumetric_cone",
    "tags": [
      "poison breath",
      "dragon breath poison",
      "green dragon",
      "poison spray"
    ]
  },
  {
    "id": "dragon_breath_necrotic",
    "name": "Dragon Breath (Necrotic Cone)",
    "label": "Dragon Breath — Necrotic (30ft Cone)",
    "level": 0,
    "school": "necromancy",
    "paradigm": "cone",
    "defaultSizeFt": 30,
    "color": "#a855f7",
    "webm": "/jb2a/Community/JAA/Breaths/dragonNecroticCone.webm",
    "thumb": "/jb2a/Community/JAA/Breaths/dragonNecroticCone.webm",
    "isPersistent": false,
    "archetype": "volumetric_cone",
    "tags": [
      "necrotic breath",
      "shadow breath",
      "shadow dragon"
    ]
  },
  {
    "id": "dragon_breath_radiant",
    "name": "Dragon Breath (Radiant Cone)",
    "label": "Dragon Breath — Radiant (30ft Cone)",
    "level": 0,
    "school": "evocation",
    "paradigm": "cone",
    "defaultSizeFt": 30,
    "color": "#fde047",
    "webm": "/jb2a/Community/JAA/Breaths/dragonRadiantCone.webm",
    "thumb": "/jb2a/Community/JAA/Breaths/dragonRadiantCone.webm",
    "isPersistent": false,
    "archetype": "volumetric_cone",
    "tags": [
      "radiant breath",
      "crystal dragon",
      "celestial breath"
    ]
  },
  {
    "id": "dragon_breath_lightning",
    "name": "Dragon Breath (Lightning Line)",
    "label": "Dragon Breath — Lightning (60ft Line)",
    "level": 0,
    "school": "evocation",
    "paradigm": "line",
    "defaultSizeFt": 60,
    "color": "#3b82f6",
    "webm": "/jb2a/Community/JAA/Breaths/dragonLightningLine.webm",
    "thumb": "/jb2a/Community/JAA/Breaths/dragonLightningLine.webm",
    "isPersistent": false,
    "archetype": "procedural_lightning",
    "tags": [
      "lightning breath",
      "blue dragon",
      "bronze dragon"
    ]
  },
  {
    "id": "dragon_breath_acid",
    "name": "Dragon Breath (Acid Line)",
    "label": "Dragon Breath — Acid (60ft Line)",
    "level": 0,
    "school": "conjuration",
    "paradigm": "line",
    "defaultSizeFt": 60,
    "color": "#84cc16",
    "webm": "/jb2a/Community/JAA/Breaths/dragonAcidLine.webm",
    "thumb": "/jb2a/Community/JAA/Breaths/dragonAcidLine.webm",
    "isPersistent": false,
    "archetype": "energy_beam",
    "tags": [
      "acid breath",
      "black dragon",
      "copper dragon"
    ]
  },
  {
    "id": "fire_storm",
    "name": "Fire Storm",
    "label": "Fire Storm (Cataclysmic Flame Shockwave)",
    "level": 7,
    "school": "evocation",
    "paradigm": "point",
    "defaultSizeFt": 30,
    "color": "#ea580c",
    "webm": "/jb2a/Community/BossLoot/Shockwave_1_Fire_1_ORANGE_1200x1200.webm",
    "thumb": "/jb2a/Community/BossLoot/Shockwave_1_Fire_1_ORANGE_1200x1200.webm",
    "isPersistent": false,
    "archetype": "volumetric_explosion",
    "tags": [
      "fire storm",
      "firestorm",
      "inferno"
    ]
  },
  {
    "id": "heal",
    "name": "Heal",
    "label": "Heal (Golden 6th-Level Restoration)",
    "level": 6,
    "school": "evocation",
    "paradigm": "point",
    "defaultSizeFt": 5,
    "color": "#facc15",
    "webm": "/jb2a/Library/Generic/Healing/HealingAbility_01_Yellow_400x400.webm",
    "thumb": "/jb2a/Library/Generic/Healing/HealingAbility_01_Yellow_400x400.webm",
    "isPersistent": false,
    "archetype": "rising_heal_aura",
    "tags": [
      "heal",
      "supreme heal",
      "golden heal"
    ]
  },
  {
    "id": "revivify",
    "name": "Revivify",
    "label": "Revivify (Resurrection Surge)",
    "level": 3,
    "school": "necromancy",
    "paradigm": "point",
    "defaultSizeFt": 5,
    "color": "#c084fc",
    "webm": "/jb2a/Library/Generic/Healing/HealingAbility_01_Purple_400x400.webm",
    "thumb": "/jb2a/Library/Generic/Healing/HealingAbility_01_Purple_400x400.webm",
    "isPersistent": false,
    "archetype": "rising_heal_aura",
    "tags": [
      "revivify",
      "resurrection",
      "raise dead"
    ]
  },
  {
    "id": "mass_healing_word",
    "name": "Mass Healing Word",
    "label": "Mass Healing Word (Emerald Healing Burst)",
    "level": 3,
    "school": "evocation",
    "paradigm": "point",
    "defaultSizeFt": 30,
    "color": "#34d399",
    "webm": "/jb2a/Library/Generic/Healing/HealingAbility_02_Regular_GreenOrange_Burst_600x600.webm",
    "thumb": "/jb2a/Library/Generic/Healing/HealingAbility_02_Regular_GreenOrange_Burst_600x600.webm",
    "isPersistent": false,
    "archetype": "rising_heal_aura",
    "tags": [
      "mass healing word",
      "mass word"
    ]
  },
  {
    "id": "mass_cure_wounds",
    "name": "Mass Cure Wounds",
    "label": "Mass Cure Wounds (30ft Radiant Wave)",
    "level": 5,
    "school": "evocation",
    "paradigm": "point",
    "defaultSizeFt": 30,
    "color": "#2dd4bf",
    "webm": "/jb2a/Library/Generic/Healing/HealingAbility_03_Regular_BlueGreen_600x600.webm",
    "thumb": "/jb2a/Library/Generic/Healing/HealingAbility_03_Regular_BlueGreen_600x600.webm",
    "isPersistent": false,
    "archetype": "rising_heal_aura",
    "tags": [
      "mass cure wounds",
      "mass cure"
    ]
  },
  {
    "id": "greater_restoration",
    "name": "Greater Restoration",
    "label": "Greater Restoration (Purifying Burst)",
    "level": 5,
    "school": "abjuration",
    "paradigm": "point",
    "defaultSizeFt": 5,
    "color": "#fde047",
    "webm": "/jb2a/Community/JackKerouac/energy_quickburst_CIRCLE_04.webm",
    "thumb": "/jb2a/Community/JackKerouac/energy_quickburst_CIRCLE_04.webm",
    "isPersistent": false,
    "archetype": "rising_heal_aura",
    "tags": [
      "greater restoration",
      "purify"
    ]
  },
  {
    "id": "beacon_of_hope",
    "name": "Beacon of Hope",
    "label": "Beacon of Hope (30ft Radiant Inspiration)",
    "level": 3,
    "school": "abjuration",
    "paradigm": "aura",
    "defaultSizeFt": 30,
    "color": "#fef08a",
    "webm": "/jb2a/Community/JackKerouac/energy_quickburst_CIRCLE_06.webm",
    "thumb": "/jb2a/Community/JackKerouac/energy_quickburst_CIRCLE_06.webm",
    "isPersistent": true,
    "archetype": "fresnel_dome",
    "tags": [
      "beacon of hope",
      "hope beacon"
    ]
  },
  {
    "id": "daylight",
    "name": "Daylight",
    "label": "Daylight (60ft Blazing Sun Sphere)",
    "level": 3,
    "school": "evocation",
    "paradigm": "point",
    "defaultSizeFt": 60,
    "color": "#fef08a",
    "webm": "/jb2a/Community/JackKerouac/energy_quickburst_CIRCLE_07.webm",
    "thumb": "/jb2a/Community/JackKerouac/energy_quickburst_CIRCLE_07.webm",
    "isPersistent": true,
    "archetype": "ground_video_decal",
    "tags": [
      "daylight",
      "sun sphere"
    ]
  },
  {
    "id": "banishment",
    "name": "Banishment",
    "label": "Banishment (Planar Rift Vortex)",
    "level": 4,
    "school": "abjuration",
    "paradigm": "point",
    "defaultSizeFt": 5,
    "color": "#818cf8",
    "webm": "/jb2a/Community/JackKerouac/energy_portal_strange_CIRCLE.webm",
    "thumb": "/jb2a/Community/JackKerouac/energy_portal_strange_CIRCLE.webm",
    "isPersistent": false,
    "archetype": "volumetric_explosion",
    "tags": [
      "banishment",
      "banish",
      "planar rift"
    ]
  },
  {
    "id": "dispel_magic",
    "name": "Dispel Magic",
    "label": "Dispel Magic (Arcane Unraveling Ring)",
    "level": 3,
    "school": "abjuration",
    "paradigm": "point",
    "defaultSizeFt": 10,
    "color": "#38bdf8",
    "webm": "/jb2a/Community/BossLoot/Spell_Cast_1_CIRCLES_1_BLUE_1_1200x1200.webm",
    "thumb": "/jb2a/Community/BossLoot/Spell_Cast_1_CIRCLES_1_BLUE_1_1200x1200.webm",
    "isPersistent": false,
    "archetype": "volumetric_explosion",
    "tags": [
      "dispel magic",
      "dispel",
      "unravel"
    ]
  },
  {
    "id": "blade_ward",
    "name": "Blade Ward",
    "label": "Blade Ward (Kinetic Deflection Shield)",
    "level": 0,
    "school": "abjuration",
    "paradigm": "aura",
    "defaultSizeFt": 5,
    "color": "#94a3b8",
    "webm": "/jb2a/Community/JackKerouac/energy_shield_CIRCLE_03.webm",
    "thumb": "/jb2a/Community/JackKerouac/energy_shield_CIRCLE_03.webm",
    "isPersistent": true,
    "archetype": "fresnel_dome",
    "tags": [
      "blade ward",
      "kinetic ward"
    ]
  },
  {
    "id": "greater_invisibility",
    "name": "Greater Invisibility",
    "label": "Greater Invisibility (Spectral Phase Ring)",
    "level": 4,
    "school": "illusion",
    "paradigm": "aura",
    "defaultSizeFt": 5,
    "color": "#7dd3fc",
    "webm": "/jb2a/Library/Generic/Token_Border/TokenBorderCircleSpin_03_Regular_Blue_400x400.webm",
    "thumb": "/jb2a/Library/Generic/Token_Border/TokenBorderCircleSpin_03_Regular_Blue_400x400.webm",
    "isPersistent": true,
    "archetype": "fresnel_dome",
    "tags": [
      "greater invisibility",
      "phase cloak"
    ]
  },
  {
    "id": "second_wind",
    "name": "Second Wind",
    "label": "Second Wind (Fighter Stamina Surge)",
    "level": 0,
    "school": "martial",
    "paradigm": "point",
    "defaultSizeFt": 5,
    "color": "#22c55e",
    "webm": "/jb2a/Library/Generic/Template/Circle/Aura/AuraThemedInwardCompleteNature01_01_Regular_Green_700x700.webm",
    "thumb": "/jb2a/Library/Generic/Template/Circle/Aura/AuraThemedInwardCompleteNature01_01_Regular_Green_700x700.webm",
    "isPersistent": false,
    "archetype": "slash_ribbon",
    "tags": [
      "second wind",
      "stamina surge",
      "fighter heal"
    ]
  },
  {
    "id": "patient_defense",
    "name": "Patient Defense",
    "label": "Patient Defense (Ki Dodge Stance)",
    "level": 0,
    "school": "martial",
    "paradigm": "aura",
    "defaultSizeFt": 5,
    "color": "#cbd5e1",
    "webm": "/jb2a/Library/Generic/Template/Circle/Aura/AuraThemedInwardLoopMetal01_01_Regular_Grey_700x700.webm",
    "thumb": "/jb2a/Library/Generic/Template/Circle/Aura/AuraThemedInwardLoopMetal01_01_Regular_Grey_700x700.webm",
    "isPersistent": true,
    "archetype": "slash_ribbon",
    "tags": [
      "patient defense",
      "ki dodge",
      "monk defense"
    ]
  },
  {
    "id": "uncanny_dodge",
    "name": "Uncanny Dodge",
    "label": "Uncanny Dodge (Shadow Deflection)",
    "level": 0,
    "school": "martial",
    "paradigm": "point",
    "defaultSizeFt": 5,
    "color": "#a855f7",
    "webm": "/jb2a/Community/JackKerouac/energy_shield_CIRCLE_04.webm",
    "thumb": "/jb2a/Community/JackKerouac/energy_shield_CIRCLE_04.webm",
    "isPersistent": false,
    "archetype": "slash_ribbon",
    "tags": [
      "uncanny dodge",
      "evasion",
      "rogue dodge"
    ]
  },
  {
    "id": "cunning_action",
    "name": "Cunning Action",
    "label": "Cunning Action (Dash / Disengage / Hide)",
    "level": 0,
    "school": "martial",
    "paradigm": "point",
    "defaultSizeFt": 5,
    "color": "#94a3b8",
    "webm": "/jb2a/Library/TMFX/Border/Circle/BorderInPulse_01_Circle_Normal_500.webm",
    "thumb": "/jb2a/Library/TMFX/Border/Circle/BorderInPulse_01_Circle_Normal_500.webm",
    "isPersistent": false,
    "archetype": "slash_ribbon",
    "tags": [
      "cunning action",
      "cunning action (dash / disengage / hide)",
      "dash",
      "disengage",
      "hide"
    ]
  },
  {
    "id": "attack_rapier_sneak",
    "name": "Rapier (Sneak Attack)",
    "label": "Silent Weaver Rapier Thrust",
    "level": 0,
    "school": "martial",
    "paradigm": "cone",
    "defaultSizeFt": 10,
    "color": "#a855f7",
    "webm": "/jb2a/Community/BossLoot/Silent_Weaver_Rapier.webm",
    "thumb": "/jb2a/Community/BossLoot/Silent_Weaver_Rapier.webm",
    "isPersistent": false,
    "archetype": "slash_ribbon",
    "tags": [
      "rapier, +2 (sneak attack)",
      "rapier",
      "silent weaver"
    ]
  },
  {
    "id": "attack_shortbow_sneak",
    "name": "Shortbow (Sneak Attack)",
    "label": "Shadow Vortex Shortbow Shot",
    "level": 0,
    "school": "martial",
    "paradigm": "projectile",
    "defaultSizeFt": 5,
    "color": "#a855f7",
    "webm": "/jb2a/Community/BossLoot/Vortex_Arrow_1_30ft_1600x400.webm",
    "thumb": "/jb2a/Community/BossLoot/Vortex_Arrow_1_30ft_1600x400.webm",
    "isPersistent": false,
    "archetype": "homing_projectile",
    "tags": [
      "shortbow, +1 (sneak attack)",
      "shortbow",
      "vortex arrow"
    ]
  },
  {
    "id": "attack_longsword_magic",
    "name": "Longsword, +2",
    "label": "Eldritch Knight Longsword Slash",
    "level": 0,
    "school": "martial",
    "paradigm": "cone",
    "defaultSizeFt": 10,
    "color": "#facc15",
    "webm": "/jb2a/Library/Generic/Weapon_Attacks/Melee/Group01/MeleeAttack01_MagicSword01_01_Regular_Yellow_800x600.webm",
    "thumb": "/jb2a/Library/Generic/Weapon_Attacks/Melee/Group01/MeleeAttack01_MagicSword01_01_Regular_Yellow_800x600.webm",
    "isPersistent": false,
    "archetype": "slash_ribbon",
    "tags": [
      "longsword, +2",
      "longsword",
      "magic sword"
    ]
  },
  {
    "id": "attack_war_magic",
    "name": "War Magic Attack",
    "label": "War Magic Arcane Cleave",
    "level": 0,
    "school": "martial",
    "paradigm": "cone",
    "defaultSizeFt": 10,
    "color": "#38bdf8",
    "webm": "/jb2a/Community/BossLoot/Queens_Burden_Sword.webm",
    "thumb": "/jb2a/Community/BossLoot/Queens_Burden_Sword.webm",
    "isPersistent": false,
    "archetype": "slash_ribbon",
    "tags": [
      "war magic attack",
      "war magic",
      "eldritch strike"
    ]
  },
  {
    "id": "attack_longbow_arcane",
    "name": "Longbow, +1",
    "label": "Arcane Longbow Shot",
    "level": 0,
    "school": "martial",
    "paradigm": "projectile",
    "defaultSizeFt": 5,
    "color": "#38bdf8",
    "webm": "/jb2a/Community/BossLoot/Arrow_Arcane_Shot_Blue_1_30ft_1600x400.webm",
    "thumb": "/jb2a/Community/BossLoot/Arrow_Arcane_Shot_Blue_1_30ft_1600x400.webm",
    "isPersistent": false,
    "archetype": "homing_projectile",
    "tags": [
      "longbow, +1",
      "longbow",
      "arcane arrow"
    ]
  },
  {
    "id": "attack_mace_disruption",
    "name": "Mace of Disruption",
    "label": "Mace of Disruption (Radiant Impact)",
    "level": 0,
    "school": "martial",
    "paradigm": "cone",
    "defaultSizeFt": 10,
    "color": "#fde047",
    "webm": "/jb2a/Community/BossLoot/Greatclub_Mace_Attack.webm",
    "thumb": "/jb2a/Community/BossLoot/Greatclub_Mace_Attack.webm",
    "isPersistent": false,
    "archetype": "slash_ribbon",
    "tags": [
      "mace of disruption",
      "disruption mace"
    ]
  },
  {
    "id": "attack_devotees_censer",
    "name": "Devotee's Censer",
    "label": "Devotee's Censer (Radiant Flail Swing)",
    "level": 0,
    "school": "martial",
    "paradigm": "cone",
    "defaultSizeFt": 10,
    "color": "#facc15",
    "webm": "/jb2a/Community/BossLoot/Flail_Censer_Attack.webm",
    "thumb": "/jb2a/Community/BossLoot/Flail_Censer_Attack.webm",
    "isPersistent": false,
    "archetype": "slash_ribbon",
    "tags": [
      "devotee's censer",
      "devotees censer",
      "devotee"
    ]
  },
  {
    "id": "attack_staff_of_power",
    "name": "Staff of Power",
    "label": "Staff of Power (Arcane Force Discharge)",
    "level": 0,
    "school": "evocation",
    "paradigm": "point",
    "defaultSizeFt": 10,
    "color": "#f97316",
    "webm": "/jb2a/Community/BossLoot/Energy_1_Wipe_1_Radial_1_Smoke_1_ORANGE_1200x1200.webm",
    "thumb": "/jb2a/Community/BossLoot/Energy_1_Wipe_1_Radial_1_Smoke_1_ORANGE_1200x1200.webm",
    "isPersistent": false,
    "archetype": "slash_ribbon",
    "tags": [
      "staff of power",
      "arcane staff"
    ]
  },
  {
    "id": "attack_rod_pact_keeper",
    "name": "Rod of the Pact Keeper",
    "label": "Rod of the Pact Keeper (Eldritch Surge)",
    "level": 0,
    "school": "evocation",
    "paradigm": "point",
    "defaultSizeFt": 10,
    "color": "#a855f7",
    "webm": "/jb2a/Community/BossLoot/Explosion_2_Radial_PURPLE_1200x1200.webm",
    "thumb": "/jb2a/Community/BossLoot/Explosion_2_Radial_PURPLE_1200x1200.webm",
    "isPersistent": false,
    "archetype": "slash_ribbon",
    "tags": [
      "rod of the pact keeper, +2",
      "rod of the pact keeper",
      "pact keeper"
    ]
  },
  {
    "id": "shape_water",
    "name": "Shape Water",
    "label": "Shape Water (5ft Water Transmutation)",
    "level": 0,
    "school": "transmutation",
    "paradigm": "point",
    "defaultSizeFt": 5,
    "color": "#38bdf8",
    "webm": "/jb2a/Library/Generic/Cast/CastWater02_01_Regular_Blue_400x400.webm",
    "thumb": "/jb2a/Library/Generic/Cast/CastWater02_01_Regular_Blue_400x400.webm",
    "isPersistent": false,
    "archetype": "volumetric_explosion",
    "tags": [
      "shape water",
      "water shaping",
      "manipulate water",
      "water cantrip"
    ]
  },
  {
    "id": "thunderclap",
    "name": "Thunderclap",
    "label": "Thunderclap (5ft Centered Emanation)",
    "level": 0,
    "school": "evocation",
    "paradigm": "point",
    "defaultSizeFt": 10,
    "color": "#60a5fa",
    "webm": "/jb2a/Library/1st_Level/Thunderwave/Thunderwave_01_Bright_Blue_Center_600x600.webm",
    "thumb": "/jb2a/Library/1st_Level/Thunderwave/Thunderwave_01_Bright_Blue_Center_600x600.webm",
    "isPersistent": false,
    "archetype": "volumetric_explosion",
    "tags": [
      "thunderclap",
      "thunder clap",
      "sonic burst"
    ]
  },
  {
    "id": "speak_with_animals",
    "name": "Speak with Animals",
    "label": "Speak with Animals (Druidic Nature Attunement)",
    "level": 1,
    "school": "divination",
    "paradigm": "aura",
    "defaultSizeFt": 5,
    "color": "#22c55e",
    "webm": "/jb2a/Library/Generic/Nature/SwirlingLeavesComplete01_01_Regular_Green_400x400.webm",
    "thumb": "/jb2a/Library/Generic/Nature/SwirlingLeavesComplete01_01_Regular_Green_400x400.webm",
    "isPersistent": false,
    "archetype": "fresnel_dome",
    "tags": [
      "speak with animals",
      "animal speech",
      "beast speech",
      "speak with beasts"
    ]
  },
  {
    "id": "jump",
    "name": "Jump",
    "label": "Jump (Kinetic Wind-Burst Leap)",
    "level": 1,
    "school": "transmutation",
    "paradigm": "aura",
    "defaultSizeFt": 10,
    "color": "#38bdf8",
    "webm": "/jb2a/Community/JackKerouac/shockwave_CIRCLE_01.webm",
    "thumb": "/jb2a/Community/JackKerouac/shockwave_CIRCLE_01.webm",
    "isPersistent": true,
    "archetype": "fresnel_dome",
    "tags": [
      "jump",
      "leap",
      "spring",
      "longstrider"
    ]
  },
  {
    "id": "warding_flare",
    "name": "Warding Flare",
    "label": "Warding Flare (Blinding Solar Flash)",
    "level": 1,
    "school": "evocation",
    "paradigm": "point",
    "defaultSizeFt": 10,
    "color": "#fde047",
    "webm": "/jb2a/Community/JAA/sunburst.webm",
    "thumb": "/jb2a/Community/JAA/sunburst.webm",
    "isPersistent": false,
    "archetype": "fresnel_dome",
    "tags": [
      "warding flare",
      "improved warding flare",
      "solar flash",
      "light domain",
      "blinding flare"
    ]
  },
  {
    "id": "reactive_spell",
    "name": "Reactive Spell",
    "label": "Reactive Spell (Arcane Snap-Cast Sigil)",
    "level": 1,
    "school": "abjuration",
    "paradigm": "aura",
    "defaultSizeFt": 10,
    "color": "#818cf8",
    "webm": "/jb2a/Community/JAA/glyphOfWarding.webm",
    "thumb": "/jb2a/Community/JAA/glyphOfWarding.webm",
    "isPersistent": false,
    "archetype": "fresnel_dome",
    "tags": [
      "reactive spell",
      "war caster",
      "opportunity spell",
      "reaction spell"
    ]
  },
  {
    "id": "hidden_step",
    "name": "Hidden Step",
    "label": "Hidden Step (Fey Mist Vanish)",
    "level": 1,
    "school": "illusion",
    "paradigm": "aura",
    "defaultSizeFt": 8,
    "color": "#a78bfa",
    "webm": "/jb2a/Library/2nd_Level/Misty_Step/MistyStep_01_Regular_Blue_400x400.webm",
    "thumb": "/jb2a/Library/2nd_Level/Misty_Step/MistyStep_01_Regular_Blue_400x400.webm",
    "isPersistent": true,
    "archetype": "two_phase_teleport",
    "tags": [
      "hidden step",
      "firbolg",
      "fey vanish",
      "vanish",
      "invisible step"
    ]
  },
  {
    "id": "water_breathing",
    "name": "Water Breathing",
    "label": "Water Breathing (Aquatic Bubble Aura)",
    "level": 3,
    "school": "transmutation",
    "paradigm": "aura",
    "defaultSizeFt": 5,
    "color": "#38bdf8",
    "webm": "/jb2a/Library/Generic/Liquid/Bubble/BubbleLoop001_001_Blue_2x2_400x400.webm",
    "thumb": "/jb2a/Library/Generic/Liquid/Bubble/BubbleLoop001_001_Blue_2x2_400x400.webm",
    "isPersistent": true,
    "archetype": "fresnel_dome",
    "tags": [
      "water breathing",
      "breathe underwater",
      "aquatic aura",
      "water walk"
    ]
  },
  {
    "id": "tidal_wave",
    "name": "Tidal Wave",
    "label": "Tidal Wave (30ft Crashing Surge)",
    "level": 3,
    "school": "conjuration",
    "paradigm": "cone",
    "defaultSizeFt": 30,
    "color": "#0284c7",
    "webm": "/jb2a/Library/Generic/Liquid/WaterSplashConeLoop_01_01_Regular_Blue_600x600.webm",
    "thumb": "/jb2a/Library/Generic/Liquid/WaterSplashConeLoop_01_01_Regular_Blue_600x600.webm",
    "isPersistent": false,
    "archetype": "volumetric_cone",
    "tags": [
      "tidal wave",
      "crashing wave",
      "water wave",
      "tsunami"
    ]
  },
  {
    "id": "control_water",
    "name": "Control Water",
    "label": "Control Water (Surging Tide & Whirlpool)",
    "level": 4,
    "school": "transmutation",
    "paradigm": "point",
    "defaultSizeFt": 30,
    "color": "#0ea5e9",
    "webm": "/jb2a/Library/Generic/Liquid/WaterSplashLoop_01_01_Regular_Blue_600x600.webm",
    "thumb": "/jb2a/Library/Generic/Liquid/WaterSplashLoop_01_01_Regular_Blue_600x600.webm",
    "isPersistent": true,
    "archetype": "ground_video_decal",
    "tags": [
      "control water",
      "whirlpool",
      "part water",
      "flood",
      "watery sphere",
      "wall of water"
    ]
  },
  {
    "id": "fire_shield",
    "name": "Fire Shield",
    "label": "Fire Shield (Warm / Chill Flame Barrier)",
    "level": 4,
    "school": "evocation",
    "paradigm": "aura",
    "defaultSizeFt": 5,
    "color": "#f97316",
    "webm": "/jb2a/Community/JAA/fireShield.webm",
    "thumb": "/jb2a/Community/JAA/fireShield.webm",
    "isPersistent": true,
    "archetype": "fresnel_dome",
    "tags": [
      "fire shield",
      "warm shield",
      "chill shield",
      "flame shield"
    ]
  },
  {
    "id": "guardian_of_nature",
    "name": "Guardian of Nature",
    "label": "Guardian of Nature (Primal Beast / Great Tree Aura)",
    "level": 4,
    "school": "transmutation",
    "paradigm": "aura",
    "defaultSizeFt": 10,
    "color": "#16a34a",
    "webm": "/jb2a/Library/Generic/Template/Circle/Aura/AuraThemedOrbitLoopNature01_01_Regular_Green_700x700.webm",
    "thumb": "/jb2a/Library/Generic/Template/Circle/Aura/AuraThemedOrbitLoopNature01_01_Regular_Green_700x700.webm",
    "isPersistent": true,
    "archetype": "fresnel_dome",
    "tags": [
      "guardian of nature",
      "primal beast",
      "great tree",
      "nature guardian"
    ]
  },
  {
    "id": "conjure_minor_elementals",
    "name": "Conjure Minor Elementals",
    "label": "Conjure Minor Elementals (15ft Elemental Emanation)",
    "level": 4,
    "school": "conjuration",
    "paradigm": "aura",
    "defaultSizeFt": 15,
    "color": "#38bdf8",
    "webm": "/jb2a/Library/Generic/Template/Circle/Aura/AuraThemedOrbitLoopCold01_01_Regular_Blue_700x700.webm",
    "thumb": "/jb2a/Library/Generic/Template/Circle/Aura/AuraThemedOrbitLoopCold01_01_Regular_Blue_700x700.webm",
    "isPersistent": true,
    "archetype": "fresnel_dome",
    "tags": [
      "conjure minor elementals",
      "minor elementals",
      "elemental emanation",
      "conjure elemental"
    ]
  }
];

const BRIDGE_BY_ID = new Map<string, Jb2aSpellBridgeEntry>();
const BRIDGE_BY_ALIAS = new Map<string, Jb2aSpellBridgeEntry>();

for (const entry of JB2A_2D_SPELL_BRIDGE) {
  BRIDGE_BY_ID.set(entry.id.toLowerCase(), entry);
  BRIDGE_BY_ALIAS.set(entry.name.toLowerCase(), entry);
  BRIDGE_BY_ALIAS.set(entry.id.replace(/_/g, ' ').toLowerCase(), entry);
  for (const tag of entry.tags) {
    const t = tag.toLowerCase().trim();
    if (t.length >= 3 && !BRIDGE_BY_ALIAS.has(t)) {
      BRIDGE_BY_ALIAS.set(t, entry);
    }
  }
}

export function findJb2aBridgeEntry(key: string): Jb2aSpellBridgeEntry | undefined {
  const k = key.toLowerCase().trim();
  const direct = BRIDGE_BY_ID.get(k) || BRIDGE_BY_ALIAS.get(k);
  if (direct) return direct;
  const clean = k.replace(/\([^)]*\)/g, '').replace(/,\s*\+\d+/g, '').trim();
  return BRIDGE_BY_ID.get(clean) || BRIDGE_BY_ALIAS.get(clean);
}

export function buildVfxRecipeFromJb2aBridge(entry: Jb2aSpellBridgeEntry): VfxRecipe3D {
  const isAttack = entry.school === 'martial' || entry.id.startsWith('attack_');
  return {
    id: entry.id,
    label: entry.label,
    archetype: entry.archetype,
    primaryColor: entry.color,
    secondaryColor: entry.color,
    coreColor: '#ffffff',
    defaultSizeFt: entry.defaultSizeFt,
    durationMs: entry.isPersistent ? 2400 : entry.archetype === 'homing_projectile' ? 850 : 1350,
    isPersistent: entry.isPersistent,
    videoUrl: entry.webm || undefined,
    particleCount: entry.isPersistent ? 70 : 120,
    lightIntensity: isAttack ? 2.4 : 4.2,
    casterAnim: isAttack ? 'melee_lunge' : entry.paradigm === 'aura' ? 'buff_pulse' : 'spell_cast',
    targetRecoil: entry.paradigm !== 'aura',
    aliases: [entry.name.toLowerCase(), entry.id.replace(/_/g, ' '), ...entry.tags],
  };
}
