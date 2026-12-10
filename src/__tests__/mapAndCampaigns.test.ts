import { describe, it, expect } from 'vitest';
import { getOptimizedBattlemapUrl } from '../lib/mapOptimizer';
import { isWallOccluding, isPointInPolygon } from '../lib/visionEngine';
import { mergePrebuiltCampaigns } from '../data/prebuilt3dCampaigns';
import { DEMO_GV_CAMPAIGN } from '../data/demoCampaignGv';

describe('getOptimizedBattlemapUrl', () => {
  const sampleCampaignMap = '/assets/dungeon3d/campaigns/base_map_veor_ch7_tomb.jpg';

  it('routes campaign 3D maps through /api/map-optimized at tier-appropriate max dimensions', () => {
    expect(getOptimizedBattlemapUrl(sampleCampaignMap, { performanceMode: 'performance' })).toBe(
      `/api/map-optimized?url=${encodeURIComponent(sampleCampaignMap)}&max=2048`
    );
    expect(getOptimizedBattlemapUrl(sampleCampaignMap, { performanceMode: 'balanced' })).toBe(
      `/api/map-optimized?url=${encodeURIComponent(sampleCampaignMap)}&max=2560`
    );
    expect(getOptimizedBattlemapUrl(sampleCampaignMap, { performanceMode: 'ultra' })).toBe(
      `/api/map-optimized?url=${encodeURIComponent(sampleCampaignMap)}&max=4096`
    );
    expect(getOptimizedBattlemapUrl(sampleCampaignMap, { preserveExactDimensions: true })).toBe(
      `/api/map-optimized?url=${encodeURIComponent(sampleCampaignMap)}&max=4096`
    );
  });

  it('only downscales /uploads/ maps when hasTrueDimensions is true and not ultra', () => {
    const uploadUrl = '/uploads/custom_dungeon.png';
    expect(getOptimizedBattlemapUrl(uploadUrl, { performanceMode: 'balanced', hasTrueDimensions: true })).toBe(
      `/api/map-optimized?url=${encodeURIComponent(uploadUrl)}&max=2560`
    );
    expect(getOptimizedBattlemapUrl(uploadUrl, { performanceMode: 'balanced', hasTrueDimensions: false })).toBe(
      uploadUrl
    );
    expect(getOptimizedBattlemapUrl(uploadUrl, { performanceMode: 'ultra', hasTrueDimensions: true })).toBe(
      uploadUrl
    );
  });

  it('leaves external URLs, videos, and already-optimized URLs untouched', () => {
    expect(getOptimizedBattlemapUrl('https://example.com/map.png')).toBe('https://example.com/map.png');
    expect(getOptimizedBattlemapUrl('/uploads/animated_map.mp4')).toBe('/uploads/animated_map.mp4');
    const alreadyOpt = '/api/map-optimized?url=%2Fuploads%2Fa.png&max=2048';
    expect(getOptimizedBattlemapUrl(alreadyOpt)).toBe(alreadyOpt);
  });
});

describe('Vision & Wall Occlusion', () => {
  it('blocks sight for normal walls and closed/locked doors, and allows sight for open doors', () => {
    expect(isWallOccluding({ id: 'w1', wallType: 'normal' })).toBe(true);
    expect(isWallOccluding({ id: 'd1', wallType: 'door', doorState: 'closed' })).toBe(true);
    expect(isWallOccluding({ id: 'd2', wallType: 'door', doorState: 'locked' })).toBe(true);
    expect(isWallOccluding({ id: 'd3', wallType: 'door', doorState: 'open' })).toBe(false);
    expect(isWallOccluding({ id: 's1', wallType: 'secret_door', doorState: 'closed' })).toBe(true);
    expect(isWallOccluding({ id: 's2', wallType: 'secret_door', doorState: 'open' })).toBe(false);
  });

  it('detects points inside and outside room polygons accurately', () => {
    const square = [10, 10, 50, 10, 50, 50, 10, 50];
    expect(isPointInPolygon(25, 25, square)).toBe(true);
    expect(isPointInPolygon(5, 25, square)).toBe(false);
    expect(isPointInPolygon(60, 60, square)).toBe(false);
  });
});

describe('mergePrebuiltCampaigns', () => {
  it('prepends prebuilt Golden Vault campaign and preserves user-saved chapters', () => {
    const customCampaign = {
      campaignId: 'custom-camp-1',
      campaignTitle: 'Homebrew Skies',
      description: 'Custom campaign',
      createdAt: 1700000005000,
      chapters: [],
    };
    const merged = mergePrebuiltCampaigns([customCampaign]);
    expect(merged.some((c) => c.campaignId === DEMO_GV_CAMPAIGN.campaignId)).toBe(true);
    expect(merged.some((c) => c.campaignId === 'custom-camp-1')).toBe(true);
  });

  it('preserves Firestore-saved scenes when merging existing campaign by ID', () => {
    const savedGv = {
      ...DEMO_GV_CAMPAIGN,
      chapters: [
        {
          chapterId: 'custom-chap',
          chapterTitle: 'DM Custom Chapter',
          orderIndex: 99,
          scenes: [],
        },
      ],
    };
    const merged = mergePrebuiltCampaigns([savedGv]);
    const gv = merged.find((c) => c.campaignId === DEMO_GV_CAMPAIGN.campaignId);
    expect(gv).toBeDefined();
    expect(gv!.chapters.some((ch) => ch.chapterId === 'custom-chap')).toBe(true);
    expect(gv!.chapters.some((ch) => ch.chapterId === DEMO_GV_CAMPAIGN.chapters[0].chapterId)).toBe(true);
  });
});
