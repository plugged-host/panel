// plugged.host: a location's ping on the create page's location cards, free and paid (docs/features/create-server.md)

/** A location's latency as the Pelican panel's signal meter: four bars under 40 ms, one from 150. */
function signal(ms: number): { bars: number; level: 'great' | 'good' | 'ok' | 'poor' } {
  if (ms < 40) return { bars: 4, level: 'great' };
  if (ms < 80) return { bars: 3, level: 'good' };
  if (ms < 150) return { bars: 2, level: 'ok' };
  return { bars: 1, level: 'poor' };
}

export default function Signal({ ms }: { ms: number }) {
  const { bars, level } = signal(ms);

  return (
    <span className='theme-choice-signal' data-level={level} title={`${ms} ms`} aria-label={`${ms} ms`}>
      <span className='theme-choice-signal-ms'>
        {ms}
        <span> ms</span>
      </span>
      {[1, 2, 3, 4].map((bar) => (
        <span key={bar} className='theme-choice-signal-bar' data-on={bar <= bars || undefined} aria-hidden />
      ))}
    </span>
  );
}
