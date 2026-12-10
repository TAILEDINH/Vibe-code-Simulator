import { DistributionChannelDef, DistributionChannelId } from '../types/game';

export const DISTRIBUTION_CHANNELS: Record<
  DistributionChannelId,
  DistributionChannelDef
> = {
  personal_site: {
    id: 'personal_site',
    name: 'IndieHost Personal Site',
    description:
      'Publish on your own domain. Full revenue control, zero built-in traffic — starts at 0 users until you market it.',
    launchCost: 15,
    weeklyHostingCost: 12,
    initialUsersMin: 0,
    initialUsersMax: 0,
    minQualityScore: 0,
    minStabilityScore: 0,
    bestCategories: ['website', 'saas', 'productivity', 'digital_product'],
    discoveryBonus: 1.0,
  },
  community_hub: {
    id: 'community_hub',
    name: 'DevHive Community Showcase',
    description:
      'Share an indie maker launch post for early beta testers and honest feedback.',
    launchCost: 0,
    weeklyHostingCost: 8,
    initialUsersMin: 2,
    initialUsersMax: 7,
    minQualityScore: 30,
    minStabilityScore: 25,
    bestCategories: ['productivity', 'digital_product', 'saas', 'website'],
    discoveryBonus: 1.05,
  },
  web_game_portal: {
    id: 'web_game_portal',
    name: 'PlaySpark Web Game Portal',
    description:
      'Curated browser-game arcade. Requires decent Stability; rewards polished games with steady organic discovery.',
    launchCost: 25,
    weeklyHostingCost: 16,
    initialUsersMin: 6,
    initialUsersMax: 16,
    minQualityScore: 45,
    minStabilityScore: 45,
    bestCategories: ['browser_game'],
    discoveryBonus: 1.25,
  },
  mobile_store: {
    id: 'mobile_store',
    name: 'AppHarbor Mobile Marketplace',
    description:
      'Strict review standards (Quality 55+, Stability 55+). Unlocks broad mobile discovery and strong subscription retention.',
    launchCost: 60,
    weeklyHostingCost: 22,
    initialUsersMin: 8,
    initialUsersMax: 20,
    minQualityScore: 55,
    minStabilityScore: 55,
    bestCategories: ['mobile_app', 'productivity', 'browser_game'],
    discoveryBonus: 1.35,
  },
};

export const DISTRIBUTION_CHANNEL_LIST: DistributionChannelDef[] = [
  DISTRIBUTION_CHANNELS.personal_site,
  DISTRIBUTION_CHANNELS.community_hub,
  DISTRIBUTION_CHANNELS.web_game_portal,
  DISTRIBUTION_CHANNELS.mobile_store,
];
