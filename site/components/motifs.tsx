import type { ReactNode } from 'react';
import type { Entry } from '@/lib/catalog';
import classes from './motifs.module.css';

/**
 * The drawings of the site: small Mantine interfaces on a 300x190 card, in the manner of the
 * README's banner. The hero's wall shows one per group; an entry without a preview gets its
 * group's drawing, varied by its id.
 */

const C = {
  blue: '#228be6',
  sky: '#74c0fc',
  cyan: '#15aabf',
  teal: '#12b886',
  green: '#40c057',
  yellow: '#fab005',
  orange: '#fd7e14',
  red: '#fa5252',
  pink: '#e64980',
  grape: '#be4bdb',
  violet: '#7950f2',
  indigo: '#4c6ef5',
};
const ACCENTS = [C.blue, C.violet, C.teal, C.orange, C.pink, C.indigo, C.cyan];

const LINE = 'var(--m-line)';
const SOFT = 'var(--m-soft)';
const SURFACE = 'var(--m-surface)';
const STRONG = 'var(--m-strong)';

export interface Rng {
  /** A number in [min, max). */
  n: (min: number, max: number) => number;
  of: <T>(list: readonly T[]) => T;
}

/** The same drawing for the same seed, on the server and in every browser. */
export function rng(seed: string): Rng {
  let state = 2166136261;
  for (const char of seed) {
    state = Math.imul(state ^ char.codePointAt(0)!, 16777619);
  }
  const next = () => {
    state = (state + 0x6d2b79f5) | 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
  return {
    n: (min, max) => Math.round((min + next() * (max - min)) * 10) / 10,
    of: (list) => list[Math.floor(next() * list.length)],
  };
}

const range = (count: number) => Array.from({ length: count }, (_, index) => index);

function Bar({ x, y, w, h = 9, c = LINE, className }: { x: number; y: number; w: number; h?: number; c?: string; className?: string }) {
  return <rect x={x} y={y} width={w} height={h} rx={h / 2} fill={c} className={className} />;
}

const DRAWINGS = {
  table: (r, first = Math.floor(r.n(0, 7))) => (
    <>
      <path d="M0 18A18 18 0 0 1 18 0H282A18 18 0 0 1 300 18V44H0Z" fill={SOFT} />
      <Bar x={24} y={18} w={52} c={STRONG} />
      <Bar x={118} y={18} w={48} c={STRONG} />
      <Bar x={214} y={18} w={48} c={STRONG} />
      {range(4).map((row) => {
        const color = ACCENTS[(first + row * 2) % ACCENTS.length];
        const y = 60 + row * 31;
        return (
          <g key={row} className={classes.row} style={{ '--i': row }}>
            <circle cx={33} cy={y + 9} r={9} fill={color} opacity={0.75} />
            <Bar x={52} y={y + 4} w={r.n(30, 48)} />
            <Bar x={118} y={y + 4} w={r.n(36, 74)} />
            <rect x={212} y={y - 1} width={64} height={20} rx={10} fill={color} opacity={0.22} />
          </g>
        );
      })}
    </>
  ),
  filters: (r, start = Math.floor(r.n(0, 7))) => (
    <>
      {range(4).map((row) => {
        const color = ACCENTS[(start + row * 2) % ACCENTS.length];
        const y = 22 + row * 39;
        const first = r.n(56, 84);
        return (
          <g key={row} className={classes.row} style={{ '--i': row }}>
            <rect x={22 + (row % 2) * 22} y={y} width={first} height={28} rx={8} fill={SOFT} />
            <Bar x={34 + (row % 2) * 22} y={y + 10} w={first - 24} c={STRONG} />
            <rect x={30 + first + (row % 2) * 22} y={y} width={40} height={28} rx={8} fill={color} opacity={0.24} />
            <rect x={78 + first + (row % 2) * 22} y={y} width={r.n(70, 96)} height={28} rx={8} fill="none" stroke={LINE} strokeWidth={2} />
          </g>
        );
      })}
    </>
  ),
  rings: (r) => (
    <g transform="translate(150 95) rotate(-90)" fill="none" strokeWidth={15} strokeLinecap="round">
      {[C.blue, C.grape, C.yellow].map((color, ring) => (
        <g key={color} stroke={color}>
          <circle r={70 - ring * 20} opacity={0.18} />
          <circle
            r={70 - ring * 20}
            pathLength={100}
            strokeDasharray={`${r.n(42, 82)} 100`}
            className={classes.ring}
          />
        </g>
      ))}
    </g>
  ),
  gantt: (r) => (
    <>
      {range(6).map((column) => (
        <path key={column} d={`M${35 + column * 46} 16V174`} stroke={SOFT} strokeWidth={2} />
      ))}
      {range(5).map((row) => (
        <g key={row} className={classes.row} style={{ '--i': row }}>
          <Bar x={22 + row * 34 + r.n(0, 14)} y={22 + row * 31} w={r.n(66, 112)} h={19} c={ACCENTS[row]} />
        </g>
      ))}
    </>
  ),
  map: (r) => (
    <>
      <path d="M0 122C60 96 96 150 158 122S250 60 300 84V172A18 18 0 0 1 282 190H18A18 18 0 0 1 0 172Z" fill={C.sky} opacity={0.35} />
      <path d={`M-0 ${r.n(40, 70)}L300 ${r.n(100, 140)}M${r.n(60, 90)} 0L${r.n(90, 130)} 190M${r.n(200, 240)} 0L${r.n(170, 210)} 190`} stroke={LINE} strokeWidth={9} fill="none" />
      <path d="M150 34a27 27 0 0 1 27 27c0 20-27 45-27 45s-27-25-27-45a27 27 0 0 1 27-27Z" fill={C.red} className={classes.pop} />
      <circle cx={150} cy={61} r={10} fill={SURFACE} />
    </>
  ),
  calendar: (r) => (
    <>
      <path d="M0 18A18 18 0 0 1 18 0H282A18 18 0 0 1 300 18V38H0Z" fill={C.blue} />
      <Bar x={22} y={15} w={74} c="#fff" />
      {range(28).map((cell) => (
        <rect key={cell} x={20 + (cell % 7) * 38} y={52 + Math.floor(cell / 7) * 32} width={32} height={26} rx={6} fill={SOFT} />
      ))}
      {range(4).map((row) => (
        <Bar key={row} x={20 + Math.floor(r.n(0, 4)) * 38} y={58 + row * 32} w={r.of([32, 70, 108])} h={14} c={r.of(ACCENTS)} />
      ))}
    </>
  ),
  controls: (r) => (
    <>
      {range(3).map((row) => (
        <g key={row} transform={`translate(28 ${26 + row * 50})`}>
          <rect width={66} height={36} rx={18} fill={[C.blue, STRONG, C.teal][row]} />
          <circle cx={row === 1 ? 18 : 48} cy={18} r={12.5} fill="#fff" className={row === 1 ? classes.knobOff : classes.knob} />
          <Bar x={90} y={13} w={r.n(88, 152)} h={11} />
        </g>
      ))}
    </>
  ),
  slider: (r) => {
    const at = r.n(110, 210);
    return (
      <>
        <Bar x={26} y={34} w={92} c={STRONG} />
        <Bar x={26} y={72} w={248} h={10} />
        <Bar x={26} y={72} w={at - 26} h={10} c={C.blue} />
        <circle cx={at} cy={77} r={16} fill={SURFACE} stroke={C.blue} strokeWidth={6} className={classes.pop} />
        <rect x={26} y={118} width={248} height={44} rx={12} fill={SOFT} />
        <rect x={31} y={123} width={80} height={34} rx={9} fill={SURFACE} stroke={LINE} strokeWidth={2} />
        <Bar x={47} y={135} w={48} c={STRONG} />
        <Bar x={134} y={135} w={40} />
        <Bar x={210} y={135} w={40} />
      </>
    );
  },
  wave: (r) => (
    <>
      <circle cx={56} cy={78} r={32} fill={C.blue} />
      <path d="M47 62v32l26-16Z" fill="#fff" />
      {range(15).map((bar) => {
        const h = r.n(16, 92) * (0.55 + 0.45 * Math.sin((bar + 1) / 5));
        return (
          <rect
            key={bar}
            x={106 + bar * 11.6}
            y={78 - h / 2}
            width={6.4}
            height={h}
            rx={3.2}
            fill={bar < 9 ? C.blue : C.sky}
            opacity={bar < 9 ? 1 : 0.55}
            className={classes.wave}
            style={{ '--i': bar }}
          />
        );
      })}
      <Bar x={28} y={146} w={170} h={11} />
    </>
  ),
  gallery: (r) => (
    <>
      <rect x={24} y={22} width={252} height={112} rx={12} fill={r.of([C.indigo, C.violet, C.blue])} opacity={0.85} />
      <circle cx={r.n(180, 226)} cy={62} r={19} fill={C.yellow} />
      <path d="M24 122 88 74 142 112 190 84 276 128V122A12 12 0 0 1 264 134H36A12 12 0 0 1 24 122Z" fill="#fff" opacity={0.45} />
      {range(5).map((thumb) => (
        <rect key={thumb} x={24 + thumb * 52} y={146} width={44} height={26} rx={6} fill={thumb === 1 ? C.blue : LINE} />
      ))}
    </>
  ),
  page: (r) => (
    <>
      <rect x={92} y={16} width={116} height={158} rx={8} fill={SOFT} />
      <Bar x={108} y={34} w={58} c={C.red} h={11} />
      {range(7).map((line) => (
        <Bar key={line} x={108} y={58 + line * 15} w={r.n(48, 84)} h={6} />
      ))}
      <rect x={28} y={40} width={48} height={64} rx={6} fill={SOFT} />
      <rect x={224} y={40} width={48} height={64} rx={6} fill={SOFT} />
    </>
  ),
  windows: (r) => (
    <>
      <g>
        <rect x={24} y={22} width={176} height={112} rx={12} fill={SOFT} stroke={LINE} strokeWidth={2} />
        {[C.red, C.yellow, C.green].map((color, dot) => (
          <circle key={color} cx={42 + dot * 15} cy={39} r={5} fill={color} />
        ))}
        <Bar x={40} y={62} w={r.n(70, 100)} />
        <Bar x={40} y={82} w={r.n(40, 60)} />
      </g>
      <g className={classes.slide}>
        <rect x={104} y={64} width={172} height={106} rx={12} fill={SURFACE} stroke={C.blue} strokeWidth={3} />
        <path d="M104 76a12 12 0 0 1 12-12H264a12 12 0 0 1 12 12V90H104Z" fill={C.blue} />
        <Bar x={120} y={106} w={r.n(90, 134)} />
        <Bar x={120} y={126} w={r.n(60, 90)} />
        <Bar x={120} y={146} w={44} c={C.sky} h={13} />
      </g>
    </>
  ),
  status: (r) => (
    <>
      <circle cx={62} cy={62} r={27} fill="none" stroke={C.teal} strokeOpacity={0.18} strokeWidth={11} />
      <circle cx={62} cy={62} r={27} fill="none" stroke={C.teal} strokeWidth={11} strokeLinecap="round" pathLength={100} strokeDasharray="32 100" className={classes.spin} />
      <Bar x={112} y={42} w={r.n(100, 150)} c={STRONG} />
      <Bar x={112} y={64} w={r.n(64, 110)} />
      {[C.blue, C.yellow].map((color, row) => (
        <g key={color}>
          <Bar x={28} y={116 + row * 28} w={244} h={12} />
          <Bar x={28} y={116 + row * 28} w={r.n(80, 210)} h={12} c={color} className={classes.grow} />
        </g>
      ))}
    </>
  ),
  effects: (r) => (
    <>
      {[C.blue, C.violet, C.pink, C.orange, C.green].map((color, index) => (
        <circle
          key={color}
          cx={62 + index * 44}
          cy={82}
          r={37}
          fill={color}
          stroke={SURFACE}
          strokeWidth={5}
          className={classes.bob}
          style={{ '--i': index }}
        />
      ))}
      <Bar x={28} y={146} w={r.n(120, 210)} h={11} />
    </>
  ),
  code: (r) => (
    <>
      <path d="M0 18A18 18 0 0 1 18 0H282A18 18 0 0 1 300 18V34H0Z" fill={SOFT} />
      {[C.red, C.yellow, C.green].map((color, dot) => (
        <circle key={color} cx={22 + dot * 15} cy={17} r={5} fill={color} />
      ))}
      {range(6).map((line) => {
        const indent = 24 + [0, 18, 36, 36, 18, 0][line];
        const first = r.n(26, 62);
        return (
          <g key={line} className={classes.row} style={{ '--i': line }}>
            <Bar x={indent} y={51 + line * 21} w={first} c={r.of([C.violet, C.blue, C.pink, C.teal])} />
            <Bar x={indent + first + 9} y={51 + line * 21} w={r.n(38, 104)} />
          </g>
        );
      })}
    </>
  ),
  files: (r) => (
    <>
      <rect x={18} y={18} width={104} height={154} rx={10} fill={SOFT} />
      {range(6).map((line) => (
        <g key={line}>
          <rect x={30 + (line % 3 ? 14 : 0)} y={32 + line * 22} width={12} height={12} rx={3.5} fill={line % 3 ? C.sky : C.yellow} />
          <Bar x={48 + (line % 3 ? 14 : 0)} y={34 + line * 22} w={r.n(24, 42)} h={8} c={STRONG} />
        </g>
      ))}
      {range(6).map((line) => (
        <Bar key={line} x={138 + (line % 3) * 13} y={32 + line * 22} w={r.n(50, 108)} c={line % 2 ? LINE : r.of([C.blue, C.violet, C.teal])} />
      ))}
    </>
  ),
  docs: (r) => (
    <>
      <path d="M0 18A18 18 0 0 1 18 0H84V190H18A18 18 0 0 1 0 172Z" fill={SOFT} />
      {range(6).map((line) => (
        <Bar key={line} x={18} y={26 + line * 24} w={r.n(30, 50)} h={8} c={line === 2 ? C.blue : STRONG} />
      ))}
      <Bar x={106} y={24} w={r.n(90, 140)} h={16} c={STRONG} />
      <Bar x={106} y={56} w={168} />
      <Bar x={106} y={74} w={r.n(100, 150)} />
      <rect x={106} y={98} width={168} height={70} rx={10} fill={r.of([C.blue, C.teal, C.violet])} opacity={0.18} />
      <Bar x={122} y={116} w={60} c={C.blue} />
      <Bar x={122} y={138} w={r.n(76, 120)} />
    </>
  ),
  layers: (r) => (
    <>
      {[C.sky, C.blue, C.indigo].map((color, layer) => (
        <g key={color} className={classes.bob} style={{ '--i': layer }}>
          <path
            d={`M150 ${106 - layer * 36}l104 36-104 36L46 ${142 - layer * 36}Z`}
            fill={color}
            stroke={SURFACE}
            strokeWidth={4}
            strokeLinejoin="round"
          />
        </g>
      ))}
      <Bar x={22} y={22} w={r.n(40, 60)} />
      <Bar x={22} y={40} w={r.n(24, 40)} />
    </>
  ),
  dashboard: (r) => {
    const points = range(7).map((index) => `${24 + index * 42} ${r.n(94, 146)}`);
    const color = r.of(ACCENTS);
    return (
      <>
        {range(3).map((tile) => (
          <g key={tile}>
            <rect x={22 + tile * 88} y={20} width={80} height={44} rx={10} fill={SOFT} />
            <Bar x={34 + tile * 88} y={32} w={26} h={7} />
            <Bar x={34 + tile * 88} y={45} w={r.n(32, 54)} h={9} c={[C.blue, C.teal, C.orange][tile]} />
          </g>
        ))}
        <path d={`M${points.join('L')}V170H24Z`} fill={color} opacity={0.18} />
        <path d={`M${points.join('L')}`} fill="none" stroke={color} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" pathLength={100} className={classes.trace} />
      </>
    );
  },
  site: (r) => {
    const color = r.of(ACCENTS);
    return (
      <>
        <Bar x={22} y={18} w={34} h={12} c={color} />
        {range(3).map((link) => (
          <Bar key={link} x={176 + link * 36} y={20} w={26} h={8} />
        ))}
        <Bar x={22} y={56} w={r.n(108, 134)} h={16} c={STRONG} />
        <Bar x={22} y={80} w={r.n(70, 104)} h={16} c={STRONG} />
        <rect x={22} y={112} width={70} height={24} rx={8} fill={color} />
        <rect x={172} y={50} width={104} height={92} rx={14} fill={color} opacity={0.22} />
        <circle cx={224} cy={96} r={r.n(18, 32)} fill={color} opacity={0.8} className={classes.pop} />
        <Bar x={22} y={158} w={r.n(150, 230)} h={8} />
      </>
    );
  },
  palette: (r) => (
    <>
      {range(18).map((cell) => (
        <rect
          key={cell}
          x={24 + (cell % 6) * 43}
          y={22 + Math.floor(cell / 6) * 38}
          width={35}
          height={30}
          rx={8}
          fill={[C.blue, C.violet, C.pink, C.orange, C.yellow, C.teal][cell % 6]}
          opacity={[1, 0.65, 0.32][Math.floor(cell / 6)]}
          className={classes.bob}
          style={{ '--i': cell % 6 }}
        />
      ))}
      <Bar x={24} y={148} w={r.n(100, 200)} h={11} />
    </>
  ),
  play: () => (
    <>
      <rect x={20} y={18} width={260} height={124} rx={12} fill={C.blue} opacity={0.16} />
      <circle cx={150} cy={80} r={34} fill={C.red} className={classes.pop} />
      <path d="M140 63v34l28-17Z" fill="#fff" />
      <Bar x={20} y={158} w={260} />
      <Bar x={20} y={158} w={98} c={C.red} className={classes.grow} />
    </>
  ),
  links: (r) => (
    <>
      {range(4).map((row) => (
        <g key={row} className={classes.row} style={{ '--i': row }}>
          <rect x={24} y={22 + row * 38} width={28} height={28} rx={8} fill={ACCENTS[row]} opacity={0.85} />
          <Bar x={66} y={24 + row * 38} w={r.n(80, 140)} c={STRONG} />
          <Bar x={66} y={40 + row * 38} w={r.n(120, 200)} h={7} />
        </g>
      ))}
    </>
  ),
} satisfies Record<string, (random: Rng) => ReactNode>;

export type MotifName = keyof typeof DRAWINGS;

/** One drawing alone, for a card that is itself the white surface. */
export function Motif({ name, seed, className }: { name: MotifName; seed: string; className?: string }) {
  return (
    <svg viewBox="0 0 300 190" className={className} aria-hidden focusable="false">
      {DRAWINGS[name](rng(seed))}
    </svg>
  );
}

/** What an entry's own words say it is comes before its group. */
const BY_WORD: [RegExp, MotifName][] = [
  [/gantt/, 'gantt'],
  [/\bmaps?\b/, 'map'],
  [/schedul|calendar/, 'calendar'],
  [/filter/, 'filters'],
  [/lightbox/, 'gallery'],
  [/\bdoc-?viewer\b/, 'page'],
  [/analytics|dashboard|uptime/, 'dashboard'],
  [/tweaker|theme/, 'palette'],
];

const BY_GROUP: Record<string, MotifName[]> = {
  'Data and Tables': ['table'],
  'Charts, Maps and Schedules': ['rings'],
  'Inputs and Selection': ['slider', 'controls'],
  'Media and Documents': ['gallery', 'page', 'wave'],
  'Layout and Overlays': ['windows'],
  'Status and Feedback': ['status'],
  'Effects and Animation': ['effects'],
  Official: ['code', 'files'],
  'Next.js': ['site', 'code'],
  'Documentation Sites': ['docs'],
  'Vite, React Router and TanStack Start': ['files', 'code', 'controls'],
  'Full Stack and Desktop': ['layers', 'windows'],
  'Open Source': ['dashboard', 'table', 'site'],
  'Non Open Source': ['site', 'dashboard'],
};

const BY_KIND: Record<Entry['kind'], MotifName[]> = {
  library: ['controls'],
  template: ['code'],
  app: ['site'],
  tool: ['palette', 'links'],
  video: ['play'],
  resource: ['links'],
};

function motifOf(entry: Entry, random: Rng): MotifName {
  const text = `${entry.id} ${entry.kind === 'template' ? '' : entry.description}`.toLowerCase();
  const word = entry.kind === 'template' ? undefined : BY_WORD.find(([pattern]) => pattern.test(text));
  return word?.[1] ?? random.of(BY_GROUP[entry.group ?? ''] ?? BY_KIND[entry.kind]);
}

/** The far end of each group's gradient; all start from the banner's navy. */
const LIGHT: Record<string, string> = {
  'Data and Tables': '#1c7ed6',
  'Charts, Maps and Schedules': '#0c8599',
  'Inputs and Selection': '#3b5bdb',
  'Media and Documents': '#862e9c',
  'Layout and Overlays': '#087f5b',
  'Status and Feedback': '#2b8a3e',
  'Effects and Animation': '#6741d9',
  Official: '#1c7ed6',
  'Next.js': '#495a75',
  'Documentation Sites': '#0b7285',
  'Vite, React Router and TanStack Start': '#6741d9',
  'Full Stack and Desktop': '#364fc7',
  'Open Source': '#087f5b',
  'Non Open Source': '#3b5bdb',
  tool: '#c2560c',
  resource: '#0c8599',
  video: '#c92a2a',
};

/** The picture of an entry that has none: its drawing on a tilted wall of cards. */
export function Artwork({ entry }: { entry: Entry }) {
  const random = rng(entry.id);
  const name = motifOf(entry, random);
  const tilt = random.n(-13, -6);
  const scale = random.n(1.42, 1.62);
  const x = random.n(190, 250);
  const y = random.n(46, 78);
  const angle = random.n(150, 176);
  const neighbours = [
    [-330, random.n(-70, 10)],
    [0, -212],
    [0, 212],
    [330, random.n(-40, 70)],
    [330, 212 + random.n(-20, 40)],
  ];
  const to = LIGHT[entry.group ?? ''] ?? LIGHT[entry.kind] ?? '#1c7ed6';
  return (
    <div className={classes.artwork} style={{ '--to': to, '--angle': `${angle}deg` }}>
      <svg viewBox="0 0 800 420" preserveAspectRatio="xMidYMid slice" aria-hidden focusable="false">
        <g transform={`translate(${x} ${y}) rotate(${tilt} 150 95) scale(${scale})`}>
          {neighbours.map(([left, top], index) => (
            <g key={index} transform={`translate(${left} ${top})`}>
              <rect y={7} width={300} height={190} rx={18} fill="#06142b" opacity={0.35} />
              <rect width={300} height={190} rx={18} fill={SURFACE} opacity={0.92} />
              <Bar x={26} y={index === 1 ? 128 : 30} w={random.n(90, 200)} h={11} />
              <Bar x={26} y={index === 1 ? 152 : 56} w={random.n(60, 150)} h={11} />
            </g>
          ))}
          <rect y={9} width={300} height={190} rx={18} fill="#06142b" opacity={0.45} />
          <rect width={300} height={190} rx={18} fill={SURFACE} />
          {DRAWINGS[name](random)}
        </g>
      </svg>
    </div>
  );
}
