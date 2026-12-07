import type { BusinessId } from './types';

export interface BusinessConfig {
  id: BusinessId;
  name: string;
  short: string;
  /** Which panels show on the overview for this business. */
  panels: {
    ads: boolean;
    social: boolean;
    clients: boolean;
    pipeline: boolean;
  };
}

export const BUSINESSES: BusinessConfig[] = [
  { id: 'all', name: 'Everything', short: 'All', panels: { ads: true, social: true, clients: true, pipeline: true } },
  { id: 'hbm', name: 'Home Builder Marketers', short: 'HBM', panels: { ads: true, social: true, clients: true, pipeline: true } },
  { id: 'checkpoint', name: 'CheckPoint', short: 'CheckPoint', panels: { ads: false, social: false, clients: false, pipeline: false } },
  { id: 'works', name: 'The Works Okanagan', short: 'The Works', panels: { ads: false, social: false, clients: false, pipeline: false } },
  { id: 'personal', name: 'Personal', short: 'Personal', panels: { ads: false, social: true, clients: false, pipeline: false } },
];

export const REAL_BUSINESSES = BUSINESSES.filter(b => b.id !== 'all') as (BusinessConfig & {
  id: Exclude<BusinessId, 'all'>;
})[];

export function getBusiness(id: string | undefined | null): BusinessConfig {
  return BUSINESSES.find(b => b.id === id) ?? BUSINESSES[0];
}

/** Env var suffix per business, e.g. STRIPE_SECRET_KEY_HBM. */
export function envKey(business: Exclude<BusinessId, 'all'>): string {
  return business.toUpperCase();
}
