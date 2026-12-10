// plugged.host: the seasonal theme's decorations (lib/seasonalTheme.ts, docs/features/theme.md#seasonal-themes)
import { useId } from 'react';
import { useGlobalStore } from '@/stores/global.ts';

/*
 * Flat drawings in three places: by the sidebar's logo, on a shelf over the sidebar's footer, and
 * at the end of the phone's top bar (where the sidebar is a drawer). They are pictures only:
 * hidden from screen readers, never clickable, and still unless the system allows motion
 * (app.css, "Seasonal themes"). Default draws nothing.
 */

type Slot = 'logo' | 'shelf' | 'bar';

function Pumpkin({ face = false, className }: { face?: boolean; className?: string }) {
  return (
    <svg className={className} viewBox='0 0 32 30' aria-hidden='true' focusable='false'>
      <path d='M15.2 7.5V4.2c0-1.6.9-2.9 2.4-3.4l.8 1.4c-.9.4-1.4 1.1-1.4 2.1v3.2z' fill='#65a30d' />
      <ellipse cx='10' cy='18.5' rx='8' ry='10.5' fill='#c2410c' />
      <ellipse cx='22' cy='18.5' rx='8' ry='10.5' fill='#c2410c' />
      <ellipse cx='16' cy='18.5' rx='8.5' ry='11' fill='#ea580c' />
      {face ? (
        <path
          d='M10.5 13.5l2.8 4.2H7.7zM21.5 13.5l2.8 4.2h-5.6zM8.5 21h15l-2 3.8-2.4-1.6-2.6 2-2.6-2-2.4 1.6z'
          fill='#fcd34d'
        />
      ) : (
        <path
          d='M16 8.2c-1.2 3-1.2 17.6 0 20.6M12 9c-2.6 3.4-2.6 15.6 0 19M20 9c2.6 3.4 2.6 15.6 0 19'
          stroke='#c2410c'
          strokeWidth='0.9'
          fill='none'
        />
      )}
    </svg>
  );
}

function Bat({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox='0 0 32 14' aria-hidden='true' focusable='false'>
      <path
        d='M16 3.2c-.8 0-1.4.5-1.7 1.2L13.4 2.6C11.7 4 9.4 4.4 7.2 3.7 5 3 2.5 3.8 0 7c1.8-.6 3.5-.4 4.8.8.9.8 1.4 2 1.5 3.2 1.3-1.2 3.2-1.5 4.8-.7 1.2.6 2 1.7 2.3 3l1.7-2.4c.4.3.6.4.9.4s.5-.1.9-.4l1.7 2.4c.3-1.3 1.1-2.4 2.3-3 1.6-.8 3.5-.5 4.8.7.1-1.2.6-2.4 1.5-3.2 1.3-1.2 3-1.4 4.8-.8-2.5-3.2-5-4-7.2-3.3-2.2.7-4.5.3-6.2-1.1l-.9 1.8c-.3-.7-.9-1.2-1.7-1.2z'
        fill='#574a6e'
      />
      <circle cx='15.1' cy='5.6' r='0.55' fill='#fb923c' />
      <circle cx='16.9' cy='5.6' r='0.55' fill='#fb923c' />
    </svg>
  );
}

function Snowflake({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox='0 0 24 24' aria-hidden='true' focusable='false'>
      <path
        d='M12 2v20M3.3 7l17.4 10M3.3 17l17.4-10M9.6 3.8 12 5.6l2.4-1.8M9.6 20.2 12 18.4l2.4 1.8M4 10.6l2.8-.5-.6-2.9M20 13.4l-2.8.5.6 2.9M4 13.4l2.8.5-.6 2.9M20 10.6l-2.8-.5.6-2.9'
        stroke='#e0f2fe'
        strokeWidth='1.3'
        strokeLinecap='round'
        strokeLinejoin='round'
        fill='none'
      />
    </svg>
  );
}

// a fir in two greens (the shaded half darker), a gold garland, baubles and a five-point star
function Tree({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox='0 0 24 30' aria-hidden='true' focusable='false'>
      <path d='M10.6 25.5h2.8V30h-2.8z' fill='#7c4a1e' />
      <path d='M12 3 4.5 13h3L3 20h4L1.5 26h21L17 20h4l-4.5-7h3z' fill='#22a352' />
      <path d='M12 3v23h10.5L17 20h4l-4.5-7h3z' fill='#15803d' />
      <path
        d='M7.2 12.6c3 1.6 6.6 1.6 9.8-.4M5.4 19.6c4.2 2.2 9 2.2 13.4-.4'
        stroke='#fcd34d'
        strokeWidth='0.8'
        strokeLinecap='round'
        fill='none'
      />
      <circle cx='12.2' cy='9.4' r='0.9' fill='#ef4444' />
      <circle cx='9' cy='15.6' r='1.1' fill='#ef4444' />
      <circle cx='15.4' cy='16' r='1.1' fill='#f8fafc' />
      <circle cx='7.6' cy='23.2' r='1.1' fill='#fbbf24' />
      <circle cx='12.4' cy='22.8' r='1.1' fill='#ef4444' />
      <circle cx='17' cy='23.4' r='1.1' fill='#f8fafc' />
      <path d='M12 .2l.65 1.81 1.92.06-1.52 1.17.54 1.84L12 4l-1.59 1.08.54-1.84-1.52-1.17 1.92-.06z' fill='#fbbf24' />
    </svg>
  );
}

// a box with a darker lid, a ribbon and a two-loop bow
function Present({ box, lid, ribbon, className }: { box: string; lid: string; ribbon: string; className?: string }) {
  return (
    <svg className={className} viewBox='0 0 20 20' aria-hidden='true' focusable='false'>
      <path d='M2.5 8.5h15V20h-15z' fill={box} />
      <path d='M1.5 5.5h17v3.5h-17z' fill={lid} />
      <path d='M8.75 5.5h2.5V20h-2.5z' fill={ribbon} />
      <path
        d='M10 5.5C8.6 3.2 5.6 2 5.4 3.6c-.2 1.5 2.6 1.9 4.6 1.9zM10 5.5c1.4-2.3 4.4-3.5 4.6-1.9.2 1.5-2.6 1.9-4.6 1.9z'
        fill={ribbon}
      />
      <circle cx='10' cy='5.4' r='1' fill={ribbon} />
    </svg>
  );
}

function Halloween({ slot }: { slot: Slot }) {
  switch (slot) {
    case 'logo':
      return (
        <>
          <Bat className='theme-season-bat theme-season-logo-start' />
          <Bat className='theme-season-bat theme-season-bat-second theme-season-logo-start-second' />
          <Pumpkin face className='theme-season-logo-end' />
        </>
      );
    case 'shelf':
      return (
        <>
          <Pumpkin className='theme-season-small' />
          <Pumpkin face />
          <Pumpkin className='theme-season-small' />
        </>
      );
    case 'bar':
      return <Pumpkin face />;
  }
}

function Christmas({ slot }: { slot: Slot }) {
  switch (slot) {
    case 'logo':
      return (
        <>
          <Snowflake className='theme-season-flake theme-season-logo-start' />
          <Snowflake className='theme-season-flake theme-season-flake-second theme-season-small theme-season-logo-start-second' />
          <Snowflake className='theme-season-flake theme-season-logo-end' />
        </>
      );
    case 'shelf':
      return (
        <>
          <Present box='#dc2626' lid='#b91c1c' ribbon='#fde68a' className='theme-season-small' />
          <Tree />
          <Present box='#16a34a' lid='#15803d' ribbon='#f8fafc' className='theme-season-small' />
        </>
      );
    case 'bar':
      return <Tree />;
  }
}

/*
 * GTA VI: a neon sunset coast. Original drawings, no game artwork or logos: a striped sunset sun
 * (amber into hot pink) and palm trees with teal fronds on coral trunks, bright enough to read on
 * the dark sidebar. useId keeps each sun's gradient and stripe mask its own.
 */
function SunsetSun({ className }: { className?: string }) {
  const id = useId().replace(/[^\w-]/g, '');
  const sky = `theme-gta6-sun-${id}`;
  const cut = `theme-gta6-cut-${id}`;

  return (
    <svg className={className} viewBox='0 0 32 32' aria-hidden='true' focusable='false'>
      <defs>
        <linearGradient id={sky} x1='0' y1='0' x2='0' y2='1'>
          <stop offset='0%' stopColor='#ffd166' />
          <stop offset='50%' stopColor='#ff8a5b' />
          <stop offset='100%' stopColor='#ff4cb9' />
        </linearGradient>
        <mask id={cut}>
          <rect width='32' height='32' fill='#fff' />
          <path d='M0 18.6h32v1.1H0zM0 22h32v1.5H0zM0 25.5h32v2H0z' fill='#000' />
        </mask>
      </defs>
      <circle cx='16' cy='16' r='13' fill={`url(#${sky})`} mask={`url(#${cut})`} />
    </svg>
  );
}

function PalmTree({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox='0 0 32 34' aria-hidden='true' focusable='false'>
      <path d='M15 33.6c.4-6.6-.5-13-3.3-19.4l1.9-.8c3 6.6 3.9 13.4 3.4 20.2z' fill='#fb7185' />
      <path d='M12.8 13.6C9 12.4 4.6 13.6 1.6 17.8c3.4-1.8 6.8-2 10.2-1z' fill='#14b8a6' />
      <path d='M12.8 13.6C10.6 9.6 6.4 7.8 2.2 8.6c3.6 1.2 6.6 3.4 8.6 6z' fill='#2dd4bf' />
      <path d='M12.8 13.6c.2-4.6 2.6-8.4 6.4-10.2-1.8 3.2-3 6.6-4.6 10.8z' fill='#5eead4' />
      <path d='M12.8 13.6c3.4-3 8.4-3.8 12.6-1.8-3.8.2-7.4 1.6-10.6 3.8z' fill='#2dd4bf' />
      <path d='M12.8 13.6c4.6.2 8.8 2.8 10.8 7.2-3-2.4-6.6-3.6-10.4-3.6z' fill='#14b8a6' />
      <circle cx='12.4' cy='15' r='1' fill='#fbbf24' />
      <circle cx='14.1' cy='14.8' r='1' fill='#f59e0b' />
    </svg>
  );
}

function Gta6({ slot }: { slot: Slot }) {
  switch (slot) {
    case 'logo':
      return (
        <>
          <PalmTree className='theme-season-palm theme-season-logo-start' />
          <PalmTree className='theme-season-palm theme-season-palm-second theme-season-small theme-season-logo-start-second' />
          <SunsetSun className='theme-season-logo-end' />
        </>
      );
    case 'shelf':
      return (
        <>
          <PalmTree className='theme-season-small theme-season-palm-second' />
          <SunsetSun />
          <PalmTree className='theme-season-palm' />
        </>
      );
    case 'bar':
      return <SunsetSun />;
  }
}

export default function SeasonalDecor({ slot }: { slot: Slot }) {
  const season = useGlobalStore((state) => state.settings.app?.seasonalTheme);

  if (season !== 'halloween' && season !== 'christmas' && season !== 'gta6') {
    return null;
  }

  return (
    <span className={`theme-season theme-season-${slot}`} aria-hidden='true'>
      {season === 'halloween' ? (
        <Halloween slot={slot} />
      ) : season === 'christmas' ? (
        <Christmas slot={slot} />
      ) : (
        <Gta6 slot={slot} />
      )}
    </span>
  );
}
