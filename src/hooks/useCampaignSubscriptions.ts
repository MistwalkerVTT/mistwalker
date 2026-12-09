import { useEffect, useState } from 'react';
import {
  subscribeToActiveSession,
  subscribeToCampaigns,
  type ActiveSessionData,
  type Campaign,
} from '../lib/firebase';
import { mergePrebuiltCampaigns } from '../data/prebuilt3dCampaigns';

/**
 * Subscribes to Firestore campaigns and active session state in real time,
 * automatically enriching Firestore campaigns with prebuilt 2D/3D campaign
 * blueprints (Vecna: Eve of Ruin & Keys from the Golden Vault).
 */
export function useCampaignSubscriptions() {
  const [campaignsList, setCampaignsList] = useState<Campaign[]>([]);
  const [lastActiveSession, setLastActiveSession] = useState<ActiveSessionData | null>(null);
  const [isHydratingScene, setIsHydratingScene] = useState<boolean>(() => {
    try {
      const cached =
        localStorage.getItem('mistwalker_last_active_scene_meta') ||
        localStorage.getItem('mistwalker_last_active_scene');
      return !cached;
    } catch {
      return true;
    }
  });

  useEffect(() => {
    const unsub = subscribeToCampaigns((list) => {
      setCampaignsList(mergePrebuiltCampaigns(list));
      setIsHydratingScene(false);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    const unsub = subscribeToActiveSession((session) => {
      setLastActiveSession(session);
      setIsHydratingScene(false);
    });
    return () => unsub();
  }, []);

  return {
    campaignsList,
    setCampaignsList,
    lastActiveSession,
    setLastActiveSession,
    isHydratingScene,
    setIsHydratingScene,
  };
}
