import { describe, expect, it } from 'vitest';
import { AREA_BY_VALUE, countOpenings } from './openingsMap';
import { AREA_SHAPES } from '../data/sfMapShapes';
import { SF_NEIGHBORHOODS, type PublicListing } from '../types/registry';

const now = new Date(2026, 11, 17);
const listing = (over: Partial<PublicListing>) =>
  ({
    neighborhood: 'Portola', available_date: '2026-12-01', expires_at: '2027-01-30T00:00:00Z',
    total_spots_available: 2, infant_spots: 2, toddler_spots: 0, preschool_spots: 0, school_age_spots: 0,
    ...over,
  }) as PublicListing;

describe('openings map', () => {
  it('has a shape for every dropdown neighborhood', () => {
    const shapes = AREA_SHAPES.map(s => s.id);
    for (const value of SF_NEIGHBORHOODS.filter(n => n !== 'Other (not listed)')) {
      expect(shapes, value).toContain(AREA_BY_VALUE[value]);
    }
    expect(new Set(Object.values(AREA_BY_VALUE))).toEqual(new Set(shapes));
  });

  it('leaves out future-dated, expired and empty listings', () => {
    const r = countOpenings(
      [listing({}), listing({ available_date: '2027-03-01' }), listing({ expires_at: '2026-12-01T00:00:00Z' }),
        listing({ total_spots_available: 0, infant_spots: 0 })],
      'all', now,
    );
    expect(r.total).toEqual({ programs: 1, spots: 2 });
  });

  it('filters by age and keeps unplaceable listings in the total', () => {
    const list = [
      listing({ neighborhood: 'Outer Sunset' }),
      listing({ neighborhood: 'Sunset' }),
      listing({ neighborhood: null as unknown as string }),
      listing({ neighborhood: 'South San Francisco', infant_spots: 0, toddler_spots: 2 }),
    ];
    const all = countOpenings(list, 'all', now);
    expect(all.areas).toEqual({ Sunset: { programs: 2, spots: 4 } });
    expect(Object.keys(all.unplaced).sort()).toEqual(['', 'South San Francisco']);
    expect(all.total).toEqual({ programs: 4, spots: 8 });
    expect(countOpenings(list, 'toddler', now).total).toEqual({ programs: 1, spots: 2 });
  });
});
