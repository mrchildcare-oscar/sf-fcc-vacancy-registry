// Counts for the neighborhood openings map on /insights. Supply only: what homes report as open today.
import type { PublicListing } from '../types/registry';
import { AGE_GROUPS, isOpenNow } from './upcoming';

export type AgeFilter = 'all' | (typeof AGE_GROUPS)[number]['value'];

// Listing neighborhood value -> map area (ids match src/data/sfMapShapes.ts). Inner/Outer Sunset and Richmond are
// merged, as the listings filter already does, so homes saved as just "Sunset" or "Richmond" are not lost.
const SAME_NAME = [
  'Bayview', 'Bernal Heights', 'Castro', 'Chinatown', 'Crocker Amazon', 'Diamond Heights', 'Excelsior',
  'Financial District', 'Forest Hill', 'Glen Park', 'Haight-Ashbury', 'Hayes Valley', 'Ingleside', 'Lake Merced',
  'Marina', 'Mission', 'Mission Bay', 'Nob Hill', 'Noe Valley', 'North Beach', 'Oceanview', 'Outer Mission',
  'Pacific Heights', 'Portola', 'Potrero Hill', 'Russian Hill', 'SoMa', 'Sunnyside', 'Tenderloin',
  'Visitacion Valley', 'West Portal', 'Western Addition', 'Richmond', 'Sunset',
];
export const AREA_BY_VALUE: Record<string, string> = {
  ...Object.fromEntries(SAME_NAME.map(n => [n, n])),
  'Inner Richmond': 'Richmond',
  'Outer Richmond': 'Richmond',
  'Inner Sunset': 'Sunset',
  'Outer Sunset': 'Sunset',
};

export interface Count { programs: number; spots: number }
export interface OpeningsByArea {
  areas: Record<string, Count>;
  /** Open listings that cannot be placed, keyed by their neighborhood value ('' = none given). */
  unplaced: Record<string, Count>;
  total: Count;
}

const isExpired = (l: PublicListing, now: Date) => !!l.expires_at && new Date(l.expires_at) <= now;

/** The one definition of "open" on /insights: not expired, open today, at least one spot. */
export function openNowListings(listings: PublicListing[], now: Date = new Date()): PublicListing[] {
  return listings.filter(l => !isExpired(l, now) && isOpenNow(l, now) && l.total_spots_available > 0);
}

/** Unexpired listings with a waitlist and no spots. */
export function countWaitlistOnly(listings: PublicListing[], now: Date = new Date()): number {
  return listings.filter(l => !isExpired(l, now) && !(l.total_spots_available > 0) && l.waitlist_available).length;
}

/** Spots in unexpired listings that open after today. Not part of any "open" total. */
export function countLaterSpots(listings: PublicListing[], now: Date = new Date()): number {
  return listings.filter(l => !isExpired(l, now) && !isOpenNow(l, now)).reduce((n, l) => n + (l.total_spots_available || 0), 0);
}

export function countOpenings(listings: PublicListing[], age: AgeFilter, now: Date = new Date()): OpeningsByArea {
  const result: OpeningsByArea = { areas: {}, unplaced: {}, total: { programs: 0, spots: 0 } };
  const group = AGE_GROUPS.find(g => g.value === age);
  for (const l of openNowListings(listings, now)) {
    const spots = group ? l[group.spots] || 0 : l.total_spots_available;
    if (spots <= 0) continue;
    const value = (l.neighborhood || '').trim();
    const area = AREA_BY_VALUE[value];
    const bucket = area ? result.areas : result.unplaced;
    const count = (bucket[area ?? value] ??= { programs: 0, spots: 0 });
    for (const c of [count, result.total]) {
      c.programs += 1;
      c.spots += spots;
    }
  }
  return result;
}
