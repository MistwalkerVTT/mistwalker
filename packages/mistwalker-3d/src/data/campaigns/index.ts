import type { BuiltInMini3DEntry, CampaignPack } from './types';
import { AXE_FROM_THE_GRAVE_MINIS } from './axe-from-the-grave/manifest';
import { VECNA_EVE_OF_RUIN_MINIS } from './vecna-eve-of-ruin/manifest';
import { CRIMSON_KEEP_MINIS } from './crimson-keep/manifest';

export type { AssetLicenseStatus, BuiltInMini3DEntry, CampaignPack, MiniQualityTier } from './types';
export { AXE_FROM_THE_GRAVE_MINIS } from './axe-from-the-grave/manifest';
export { VECNA_EVE_OF_RUIN_MINIS } from './vecna-eve-of-ruin/manifest';
export { CRIMSON_KEEP_MINIS } from './crimson-keep/manifest';

export const ALL_CAMPAIGN_MINIS_3D: BuiltInMini3DEntry[] = [
  ...CRIMSON_KEEP_MINIS,
  ...AXE_FROM_THE_GRAVE_MINIS,
  ...VECNA_EVE_OF_RUIN_MINIS,
];

export interface CampaignMiniSummary {
  id: string;
  name: string;
  shortName: string;
  totalMinis: number;
  exactCount: number;
  proxyCount: number;
  customCount: number;
}

export function getCampaignMiniSummaries(): CampaignMiniSummary[] {
  const summarize = (id: string, name: string, shortName: string, list: BuiltInMini3DEntry[]): CampaignMiniSummary => ({
    id,
    name,
    shortName,
    totalMinis: list.length,
    exactCount: list.filter((m) => m.quality === 'exact' || !m.quality).length,
    proxyCount: list.filter((m) => m.quality === 'proxy').length,
    customCount: list.filter((m) => m.quality === 'custom').length,
  });

  return [
    summarize('crimson-keep', 'The Crimson Keep of Lord Morvain (Original 5e SRD)', 'Crimson Keep', CRIMSON_KEEP_MINIS),
    summarize('golden-vault', 'Keys from the Golden Vault: Axe from the Grave', 'Golden Vault', AXE_FROM_THE_GRAVE_MINIS),
    summarize('vecna-eve-of-ruin', 'Vecna: Eve of Ruin (Chapters 7–11)', 'Vecna: Eve of Ruin', VECNA_EVE_OF_RUIN_MINIS),
  ];
}
