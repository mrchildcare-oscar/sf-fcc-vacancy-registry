import { useEffect, useRef, useState } from 'react';
import type { CommunitySnapshot } from '../../types/registry';
import { AGE_GROUPS } from '../../lib/upcoming';
import { useLanguage } from '../../i18n/LanguageContext';

// The saved monthly snapshots, as saved. They were counted with a wider rule than the live numbers on this page
// (public_listings, including recently expired and later-opening listings), so they are never joined to them.
type Measure = 'open_spots' | 'programs_with_openings';

const LOCALE_MAP: Record<string, string> = { en: 'en-US', es: 'es-ES', 'zh-TW': 'zh-TW' };
const CHART_PX = 160;

const isOld = (s: CommunitySnapshot) => (s.counting_rule ?? 1) < 2;

export function HistoryChart({ snapshots: saved }: { snapshots: CommunitySnapshot[] }) {
  // Finished months only: the month in progress (San Francisco time) is left out.
  const thisMonth = `${new Date().toLocaleDateString('en-CA', { timeZone: 'America/Los_Angeles' }).slice(0, 7)}-01`;
  const snapshots = saved.filter(s => s.snapshot_month < thisMonth);
  const { t, language } = useLanguage();
  const locale = LOCALE_MAP[language] || 'en-US';
  const [measure, setMeasure] = useState<Measure>('open_spots');
  const [picked, setPicked] = useState<string | null>(null);
  const scroller = useRef<HTMLDivElement>(null);

  // With many months the chart scrolls sideways; start at the newest.
  useEffect(() => {
    if (scroller.current) scroller.current.scrollLeft = scroller.current.scrollWidth;
  }, [snapshots.length]);

  const date = (s: CommunitySnapshot, options: Intl.DateTimeFormatOptions) =>
    new Date(`${s.snapshot_month}T00:00:00`).toLocaleDateString(locale, options);

  if (snapshots.length < 2) {
    return (
      <section className="mb-8">
        <h2 className="mb-3 text-lg font-bold text-gray-900">{t('insights.overTime')}</h2>
        <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-6 text-sm text-gray-500">
          {t('insights.trendEmpty')}
          {snapshots.length === 1 ? ` ${t('insights.trendFirst', { month: date(snapshots[0], { month: 'short', year: 'numeric' }) })}` : ''}
        </div>
      </section>
    );
  }

  const found = snapshots.findIndex(s => s.snapshot_month === picked);
  const index = found >= 0 ? found : snapshots.length - 1;
  const month = snapshots[index];
  const previous = index > 0 ? snapshots[index - 1] : null;
  // Bars start at zero, so their heights can be compared honestly.
  const max = Math.max(1, ...snapshots.map(s => s[measure]));
  const maxAge = Math.max(1, ...snapshots.flatMap(s => AGE_GROUPS.map(g => s.spots_by_age?.[g.value] ?? 0)));

  const measures: { value: Measure; label: string }[] = [
    { value: 'open_spots', label: t('insights.trendSpots') },
    { value: 'programs_with_openings', label: t('insights.historyPrograms') },
  ];

  const change = (key: Measure) => {
    // Never subtract across the two counting rules.
    if (!previous || isOld(previous) !== isOld(month)) return null;
    const diff = month[key] - previous[key];
    const text = diff > 0 ? `▲ ${diff}` : diff < 0 ? `▼ ${-diff}` : '＝';
    return (
      <div className="mt-1 text-sm text-gray-500">
        {t('insights.historyChange', { change: text, month: date(previous, { month: 'short' }) })}
      </div>
    );
  };

  return (
    <section className="mb-8 rounded-2xl border border-gray-200 bg-white p-4 sm:p-6">
      <h2 className="text-lg font-bold text-gray-900">{t('insights.overTime')}</h2>
      {snapshots.some(isOld) && <p className="mt-1 text-sm text-gray-600">{t('insights.historyNote')}</p>}

      <div className="mt-4 grid grid-cols-2 gap-2">
        {measures.map(m => (
          <button
            key={m.value}
            type="button"
            aria-pressed={measure === m.value}
            onClick={() => setMeasure(m.value)}
            className={`min-h-12 rounded-xl border-2 px-2 py-2 text-base font-semibold leading-tight ${
              measure === m.value ? 'border-teal-700 bg-teal-700 text-white' : 'border-gray-300 bg-white text-gray-700'
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      <p className="mt-4 text-sm text-gray-600">{t('insights.historyHint')}</p>

      <div ref={scroller} className="mt-2 overflow-x-auto">
        <div className="flex gap-1">
          {snapshots.map((s, i) => (
            <button
              key={s.snapshot_month}
              type="button"
              data-month={s.snapshot_month}
              aria-pressed={i === index}
              aria-label={`${date(s, { month: 'long', year: 'numeric' })}: ${s[measure]}`}
              onClick={() => setPicked(s.snapshot_month)}
              className={`flex min-w-11 flex-1 flex-col items-center rounded-lg px-0.5 py-1 ${i === index ? 'bg-amber-100' : ''}`}
            >
              <span className="flex w-full flex-col items-center justify-end" style={{ height: CHART_PX + 20 }}>
                <span className="text-sm font-bold tabular-nums text-gray-900">{s[measure]}</span>
                <span
                  className={`w-full max-w-12 rounded-t-md ${isOld(s) ? (i === index ? 'bg-gray-600' : 'bg-gray-300') : i === index ? 'bg-teal-700' : 'bg-teal-400'}`}
                  style={{ height: (s[measure] / max) * CHART_PX }}
                />
              </span>
              <span className="w-full border-t-2 border-gray-300 pt-1 text-xs text-gray-700">
                {date(s, { month: 'short' })}
              </span>
              <span className="h-4 text-[11px] text-gray-400">
                {i === 0 || s.snapshot_month.slice(5, 7) === '01' ? s.snapshot_month.slice(0, 4) : ''}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div aria-live="polite" className="mt-3 rounded-xl border-2 border-amber-400 bg-amber-50 p-4">
        <div className="text-lg font-bold text-gray-900">{date(month, { month: 'long', year: 'numeric' })}</div>
        <div className="mt-2 grid grid-cols-2 gap-3">
          {measures.map(m => (
            <div key={m.value}>
              <div className="text-3xl font-bold tabular-nums text-gray-900">{month[m.value]}</div>
              <div className="text-sm text-gray-700">{m.label}</div>
              {change(m.value)}
            </div>
          ))}
        </div>
        {month.waitlist_only > 0 && (
          <div className="mt-2 text-sm text-gray-700">{t('insights.waitlistOnly', { count: month.waitlist_only })}</div>
        )}

        <div className="mt-4 text-sm font-semibold text-gray-900">{t('insights.byAge')}</div>
        {AGE_GROUPS.map(g => {
          const value = month.spots_by_age?.[g.value];
          if (value === undefined) return null;
          return (
            <div key={g.value} className="flex items-center gap-3 py-1">
              <div className="w-28 shrink-0 text-sm leading-tight text-gray-700">
                {t(g.labelKey)}
                <span className="block text-xs text-gray-500">{t(g.ageKey)}</span>
              </div>
              <div className="h-3 flex-1 overflow-hidden rounded-full bg-white">
                <div className="h-full rounded-full bg-teal-600" style={{ width: `${(value / maxAge) * 100}%` }} />
              </div>
              <div className="w-10 shrink-0 text-right text-base font-bold tabular-nums text-gray-900">{value}</div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
