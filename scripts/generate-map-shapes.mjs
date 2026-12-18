// Builds src/data/sfMapShapes.ts (SVG paths for the openings map on /insights).
// Run by hand when boundaries or the grouping below change: node scripts/generate-map-shapes.mjs
//
// Source: DataSF "SF Find Neighborhoods", dataset id gfpk-269f (map view pty2-tcw4), public domain.
//   https://data.sfgov.org/d/gfpk-269f
// Chosen over "Analysis Neighborhoods" (j2bu-swwd) because its 117 polygons can express the site's
// dropdown values (Crocker Amazon, Diamond Heights, Forest Hill, West Portal, ...).
import { writeFileSync } from 'node:fs';

const SOURCE = 'https://data.sfgov.org/resource/gfpk-269f.geojson?$limit=500';

// Map area (see src/lib/openingsMap.ts) -> DataSF polygon names merged into it.
const AREAS = {
  'Bayview': ['Bayview', 'Hunters Point', 'India Basin', 'Bret Harte', 'Silver Terrace', 'Apparel City', 'Produce Market'],
  'Bernal Heights': ['Bernal Heights', 'Holly Park', 'Peralta Heights', 'St. Marys Park'],
  'Castro': ['Castro', 'Eureka Valley', 'Dolores Heights', 'Upper Market', 'Corona Heights', 'Duboce Triangle'],
  'Chinatown': ['Chinatown'],
  'Crocker Amazon': ['Crocker Amazon'],
  'Diamond Heights': ['Diamond Heights'],
  'Excelsior': ['Excelsior'],
  'Financial District': ['Financial District'],
  'Forest Hill': ['Forest Hill'],
  'Glen Park': ['Glen Park', 'Fairmount'],
  'Haight-Ashbury': ['Haight Ashbury', 'Ashbury Heights', 'Cole Valley', 'Buena Vista', 'Lower Haight'],
  'Hayes Valley': ['Hayes Valley', 'Mint Hill'],
  'Ingleside': ['Ingleside', 'Ingleside Terraces'],
  'Lake Merced': ['Lakeshore', 'Merced Manor', 'Parkmerced', 'Stonestown'],
  'Marina': ['Marina', 'Cow Hollow', 'Union Street'],
  'Mission': ['Mission', 'Mission Dolores'],
  'Mission Bay': ['Mission Bay'],
  'Nob Hill': ['Nob Hill', 'Lower Nob Hill'],
  'Noe Valley': ['Noe Valley'],
  'North Beach': ['North Beach', 'Telegraph Hill', 'Fishermans Wharf', 'Northern Waterfront'],
  'Oceanview': ['Oceanview', 'Merced Heights'],
  'Outer Mission': ['Outer Mission', 'Cayuga', 'Mission Terrace'],
  'Pacific Heights': ['Pacific Heights', 'Lower Pacific Heights'],
  'Portola': ['Portola', 'University Mound'],
  'Potrero Hill': ['Potrero Hill', 'Dogpatch', 'Central Waterfront', 'Showplace Square'],
  'Richmond': ['Inner Richmond', 'Outer Richmond', 'Lake Street', 'Sutro Heights'],
  'Russian Hill': ['Russian Hill'],
  'SoMa': ['South of Market', 'South Beach', 'Rincon Hill'],
  'Sunnyside': ['Sunnyside'],
  'Sunset': ['Inner Sunset', 'Outer Sunset', 'Parkside', 'Golden Gate Heights'],
  'Tenderloin': ['Tenderloin', 'Civic Center'],
  'Visitacion Valley': ['Visitacion Valley', 'Little Hollywood', 'Sunnydale'],
  'West Portal': ['West Portal'],
  'Western Addition': ['Western Addition', 'Alamo Square', 'Anza Vista', 'Cathedral Hill', 'Japantown'],
};

// Drawn hatched: no dropdown value clearly covers these.
const UNASSIGNED = [
  'Aquatic Park / Ft. Mason', 'Balboa Terrace', 'Candlestick Point SRA', 'Clarendon Heights', 'Downtown / Union Square',
  'Forest Knolls', 'Golden Gate Park', 'Laguna Honda', 'Laurel Heights / Jordan Park', 'Lincoln Park / Ft. Miley',
  'Lone Mountain', 'McLaren Park', 'Midtown Terrace', 'Miraloma Park', 'Monterey Heights', 'Mt. Davidson Manor',
  'Panhandle', 'Parnassus Heights', 'Polk Gulch', 'Presidio Heights', 'Presidio National Park', 'Presidio Terrace',
  'Seacliff', 'Sherwood Forest', 'St. Francis Wood', 'Westwood Highlands', 'Westwood Park',
];
// Not drawn: offshore, would shrink the rest of the city on a phone, and no dropdown value.
const OMITTED = ['Treasure Island', 'Yerba Buena Island'];

const { features } = await (await fetch(SOURCE)).json();
const known = new Set([...Object.values(AREAS).flat(), ...UNASSIGNED, ...OMITTED]);
const names = features.map(f => f.properties.name);
const missing = names.filter(n => !known.has(n));
const absent = [...known].filter(n => !names.includes(n));
if (missing.length || absent.length) throw new Error(`Grouping out of date. Unlisted: ${missing}. Not in source: ${absent}`);

const rings = f => (f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates).map(p => p[0]);
const drawn = features.filter(f => !OMITTED.includes(f.properties.name));
const all = drawn.flatMap(rings).flat();
const lons = all.map(p => p[0]), lats = all.map(p => p[1]);
const minLon = Math.min(...lons), maxLon = Math.max(...lons), minLat = Math.min(...lats), maxLat = Math.max(...lats);
const k = Math.cos(((minLat + maxLat) / 2) * Math.PI / 180);
const W = 1000, PAD = 8;
const scale = (W - PAD * 2) / ((maxLon - minLon) * k);
const H = Math.ceil((maxLat - minLat) * scale + PAD * 2);
const project = ([lon, lat]) => [PAD + (lon - minLon) * k * scale, PAD + (maxLat - lat) * scale];

// Douglas-Peucker
function simplify(pts, tol) {
  if (pts.length < 3) return pts;
  const [ax, ay] = pts[0], [bx, by] = pts[pts.length - 1];
  const len = Math.hypot(bx - ax, by - ay);
  let max = 0, at = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const [x, y] = pts[i];
    const d = len ? Math.abs((by - ay) * x - (bx - ax) * y + bx * ay - by * ax) / len : Math.hypot(x - ax, y - ay);
    if (d > max) { max = d; at = i; }
  }
  if (max <= tol) return [pts[0], pts[pts.length - 1]];
  return [...simplify(pts.slice(0, at + 1), tol).slice(0, -1), ...simplify(pts.slice(at), tol)];
}

// Signed area and centroid of a ring.
function centroid(pts) {
  let a = 0, x = 0, y = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const c = pts[i][0] * pts[i + 1][1] - pts[i + 1][0] * pts[i][1];
    a += c; x += (pts[i][0] + pts[i + 1][0]) * c; y += (pts[i][1] + pts[i + 1][1]) * c;
  }
  return { area: Math.abs(a / 2), x: x / (3 * a), y: y / (3 * a) };
}

function shape(polyNames) {
  const projected = drawn.filter(f => polyNames.includes(f.properties.name)).flatMap(rings).map(r => r.map(project));
  const d = projected
    .map(r => simplify(r, 1))
    .filter(r => r.length > 3)
    .map(r => 'M' + r.slice(0, -1).map(p => p.map(Math.round).join(' ')).join('L') + 'Z')
    .join('');
  const biggest = projected.map(centroid).sort((a, b) => b.area - a.area)[0];
  return { d, x: Math.round(biggest.x), y: Math.round(biggest.y) };
}

const areas = Object.entries(AREAS).map(([id, polys]) => ({ id, ...shape(polys) }));
writeFileSync(new URL('../src/data/sfMapShapes.ts', import.meta.url), `// GENERATED by scripts/generate-map-shapes.mjs - do not edit by hand.
// Boundaries: DataSF "SF Find Neighborhoods", dataset gfpk-269f, https://data.sfgov.org/d/gfpk-269f
export const VIEW_BOX = '0 0 ${W} ${H}';
export const UNASSIGNED_PATH = '${shape(UNASSIGNED).d}';
export const AREA_SHAPES: { id: string; d: string; x: number; y: number }[] = ${JSON.stringify(areas)};
`);
console.log(`${areas.length} areas, viewBox 0 0 ${W} ${H}`);
