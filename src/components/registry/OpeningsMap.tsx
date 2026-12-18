import { useMemo, useRef, useState } from 'react';
import type { PublicListing } from '../../types/registry';
import { AGE_GROUPS } from '../../lib/upcoming';
import { countOpenings, type AgeFilter, type Count } from '../../lib/openingsMap';
import { AREA_SHAPES, UNASSIGNED_PATH, VIEW_BOX } from '../../data/sfMapShapes';
import { useLanguage } from '../../i18n/LanguageContext';

// Spot-count bands, light to dark. No individual homes are ever drawn.
const BANDS = [
  { min: 20, label: '20+', fill: '#134e4a', ink: '#ffffff' },
  { min: 10, label: '10–19', fill: '#0f766e', ink: '#ffffff' },
  { min: 4, label: '4–9', fill: '#2dd4bf', ink: '#042f2e' },
  { min: 1, label: '1–3', fill: '#99f6e4', ink: '#042f2e' },
  { min: 0, label: '0', fill: '#f3f4f6', ink: '#6b7280' },
];
const bandFor = (spots: number) => BANDS.find(b => spots >= b.min)!;
const NONE: Count = { programs: 0, spots: 0 };

export default function OpeningsMap({ listings }: { listings: PublicListing[] }) {
  const { t } = useLanguage();
  const [age, setAge] = useState<AgeFilter>('all');
  const [selected, setSelected] = useState<string | null>(null);
  const mapRef = useRef<HTMLDivElement>(null);
  const data = useMemo(() => countOpenings(listings, age), [listings, age]);

  const open = Object.entries(data.areas).sort((a, b) => b[1].spots - a[1].spots || a[0].localeCompare(b[0]));
  const none = AREA_SHAPES.map(s => s.id).filter(id => !data.areas[id]);
  const unplaced = Object.entries(data.unplaced);
  const picked = selected ? data.areas[selected] ?? NONE : null;
  const selectedShape = AREA_SHAPES.find(s => s.id === selected);

  const counts = (c: Count) =>
    `${t('insights.trendPrograms')}: ${c.programs} · ${t('insights.trendSpots')}: ${c.spots}`;
  const unplacedLabel = (value: string) =>
    !value ? t('insights.unlisted') : value === 'Other (not listed)' ? t('roster.other') : value;

  const ageOptions: { value: AgeFilter; label: string; sub?: string }[] = [
    { value: 'all', label: t('inquiry.filterAll') },
    ...AGE_GROUPS.map(g => ({ value: g.value, label: t(g.labelKey), sub: t(g.ageKey) })),
  ];

  return (
    <section className="mb-8 rounded-2xl border border-gray-200 bg-white p-4 sm:p-6">
      <h2 className="text-lg font-bold text-gray-900">{t('insights.mapTitle')}</h2>
      <p className="mt-1 text-sm text-gray-600">{t('insights.mapNote')}</p>

      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-5">
        {ageOptions.map(o => (
          <button
            key={o.value}
            type="button"
            aria-pressed={age === o.value}
            onClick={() => setAge(o.value)}
            className={`min-h-12 rounded-xl border-2 px-3 py-2 text-base font-semibold leading-tight ${o.value === 'all' ? 'col-span-2 sm:col-span-1' : ''} ${
              age === o.value ? 'border-teal-700 bg-teal-700 text-white' : 'border-gray-300 bg-white text-gray-700'
            }`}
          >
            {o.label}
            {o.sub ? <span className="block text-xs font-normal">{o.sub}</span> : null}
          </button>
        ))}
      </div>

      <p className="mt-4 text-sm font-medium text-gray-900">{counts(data.total)}</p>
      <p className="mt-1 text-sm text-gray-600">{t('insights.mapHint')}</p>

      <div ref={mapRef} className="mx-auto mt-3 max-w-xl scroll-mt-4">
        <svg viewBox={VIEW_BOX} className="h-auto w-full" role="img" aria-label={t('insights.mapTitle')}>
          <defs>
            <pattern id="map-hatch" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <rect width="12" height="12" fill="#ffffff" />
              <line x1="0" y1="0" x2="0" y2="12" stroke="#d1d5db" strokeWidth="4" />
            </pattern>
          </defs>
          <path d={UNASSIGNED_PATH} fill="url(#map-hatch)" />
          {AREA_SHAPES.map(s => (
            // Outline first, fill on top: merged sub-areas show one outer border, not their inner ones.
            <g key={s.id} data-area={s.id} onClick={() => setSelected(s.id)} className="cursor-pointer">
              <path d={s.d} fill="none" stroke="#4b5563" strokeWidth={5} strokeLinejoin="round" />
              <path d={s.d} fill={bandFor(data.areas[s.id]?.spots ?? 0).fill} />
            </g>
          ))}
          {selectedShape && (
            <g pointerEvents="none">
              <path d={selectedShape.d} fill="none" stroke="#f59e0b" strokeWidth={18} strokeLinejoin="round" />
              <path d={selectedShape.d} fill={bandFor(picked!.spots).fill} />
            </g>
          )}
          {AREA_SHAPES.filter(s => data.areas[s.id]).map(s => (
            <text
              key={s.id} x={s.x} y={s.y} textAnchor="middle" dominantBaseline="central" pointerEvents="none"
              fontSize={34} fontWeight={700} fill={bandFor(data.areas[s.id].spots).ink}
            >
              {data.areas[s.id].spots}
            </text>
          ))}
        </svg>
      </div>

      <div className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-gray-600">
        <span className="font-medium">{t('insights.trendSpots')}</span>
        {[...BANDS].reverse().map(b => (
          <span key={b.label} className="inline-flex items-center gap-1">
            <span className="h-3.5 w-3.5 rounded border border-gray-400" style={{ background: b.fill }} />
            {b.label}
          </span>
        ))}
        <span className="inline-flex items-center gap-1">
          <span
            className="h-3.5 w-3.5 rounded border border-gray-400"
            style={{ background: 'repeating-linear-gradient(45deg,#d1d5db 0 2px,#fff 2px 5px)' }}
          />
          {t('insights.mapUnassigned')}
        </span>
      </div>

      <div aria-live="polite">
        {selected && picked && (
          <div className="mt-3 rounded-xl border-2 border-amber-400 bg-amber-50 p-4">
            <div className="text-lg font-bold text-gray-900">{selected}</div>
            <div className="mt-2 grid grid-cols-2 gap-3">
              <div>
                <div className="text-3xl font-bold tabular-nums text-gray-900">{picked.programs}</div>
                <div className="text-sm text-gray-700">{t('insights.trendPrograms')}</div>
              </div>
              <div>
                <div className="text-3xl font-bold tabular-nums text-gray-900">{picked.spots}</div>
                <div className="text-sm text-gray-700">{t('insights.trendSpots')}</div>
              </div>
            </div>
          </div>
        )}
      </div>

      <ul className="mt-5 divide-y divide-gray-200 border-y border-gray-200">
        {open.map(([id, c]) => (
          <li key={id}>
            <button
              type="button"
              aria-pressed={selected === id}
              onClick={() => {
                setSelected(id);
                mapRef.current?.scrollIntoView({ behavior: 'smooth' });
              }}
              className={`block min-h-14 w-full px-2 py-2 text-left ${selected === id ? 'bg-amber-50' : ''}`}
            >
              <span className="block text-base font-semibold text-gray-900">{id}</span>
              <span className="block text-sm text-gray-600">{counts(c)}</span>
            </button>
          </li>
        ))}
      </ul>

      {unplaced.length > 0 && (
        <div className="mt-4">
          <h3 className="text-sm font-semibold text-gray-900">{t('insights.mapNotOnMap')}</h3>
          <ul className="mt-1 text-sm text-gray-600">
            {unplaced.map(([value, c]) => (
              <li key={value} className="py-1">
                <span className="font-medium text-gray-800">{unplacedLabel(value)}</span>: {counts(c)}
              </li>
            ))}
          </ul>
        </div>
      )}

      <p className="mt-3 border-t border-gray-200 pt-3 text-sm font-semibold text-gray-900">
        {t('insights.mapTotal')}: {counts(data.total)}
      </p>

      {none.length > 0 && (
        <p className="mt-3 text-sm text-gray-600">
          <span className="font-medium">{t('insights.mapNone')}</span> {none.join(', ')}
        </p>
      )}
      <p className="mt-3 text-xs text-gray-400">
        <a href="https://data.sfgov.org/d/gfpk-269f" target="_blank" rel="noopener noreferrer" className="underline">
          {t('insights.mapSource')}
        </a>
      </p>
    </section>
  );
}
