import { useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import type { StandingRow } from '@/api/types';
import text from '@/components/PageText/PageText.module.css';
import { Skeleton } from '@/components/Skeleton/Skeleton';
import { TeamLogo } from '@/components/TeamLogo/TeamLogo';
import { useStandings } from '@/features/standings/api';
import { getRaceRows, type RaceMetric } from '../../utils';
import { Section, SectionNote } from '../Section/Section';
import styles from './PointsRace.module.css';

const METRICS: Record<RaceMetric, { tab: string; title: [string, string]; unit: string }> = {
  points: { tab: 'Очки', title: ['Гонка', 'за очками'], unit: 'очки' },
  goals_for: { tab: 'Голи', title: ['Хто більше', 'забиває'], unit: 'забиті голи' },
};

/** The first eight teams as bars, by points (the table order) or by goals scored. */
export function PointsRace() {
  const { data, isPending } = useStandings();

  return (
    <Section title="Турнірна таблиця">
      {isPending ? (
        <Skeleton className={styles.skeleton} />
      ) : !data ? (
        <SectionNote>Не вдалося завантажити таблицю.</SectionNote>
      ) : data.length === 0 ? (
        <SectionNote>Таблиця поки порожня</SectionNote>
      ) : (
        <Race standings={data} />
      )}
    </Section>
  );
}

function Race({ standings }: { standings: StandingRow[] }) {
  const [metric, setMetric] = useState<RaceMetric>('points');
  const rows = getRaceRows(standings, metric);
  const max = Math.max(1, ...rows.map((row) => row[metric]));
  const { listRef, rememberPlaces } = useSlidingRows(metric);
  const { title, unit } = METRICS[metric];

  return (
    <div className={`${styles.card} ${metric === 'goals_for' ? styles.goals : ''}`}>
      <div className={styles.head}>
        <h3 className={styles.title}>
          <span>{title[0]}</span> <span>{title[1]}</span>
        </h3>
        <div className={styles.switch} role="group" aria-label="Показник">
          {(Object.keys(METRICS) as RaceMetric[]).map((key) => (
            <button
              key={key}
              type="button"
              className={styles.tab}
              aria-pressed={metric === key}
              onClick={() => {
                rememberPlaces();
                setMetric(key);
              }}
            >
              {METRICS[key].tab}
            </button>
          ))}
        </div>
      </div>

      <ol ref={listRef} className={styles.list}>
        {rows.map((row, index) => (
          <li key={row.team.id} data-team={row.team.id} className={styles.row}>
            <span className={styles.place}>{metric === 'points' ? row.position : index + 1}</span>
            <span className={styles.crest}>
              <TeamLogo name={row.team.name} logo={row.team.logo} />
            </span>
            <span className={styles.team}>
              <span className={styles.name}>{row.team.name}</span>
              <span className={styles.track} aria-hidden="true">
                <span className={styles.bar} style={{ width: `${(row[metric] / max) * 100}%` }} />
              </span>
            </span>
            <span className={styles.value}>
              <span className={text.hidden}>{unit}: </span>
              {row[metric]}
            </span>
          </li>
        ))}
      </ol>

      <Link to="/standings" className={styles.all}>
        Уся таблиця <span aria-hidden="true">→</span>
      </Link>
    </div>
  );
}

/**
 * Rows slide from their old places to the new ones when the order is switched. Call
 * `rememberPlaces` right before switching: the layout or the data may have changed since the last
 * time, so the old places are measured at that moment.
 */
function useSlidingRows(order: string) {
  const listRef = useRef<HTMLOListElement>(null);
  const places = useRef(new Map<string, Place>());

  const rememberPlaces = () => {
    places.current = new Map(
      getRows(listRef.current).map((row) => [row.dataset.team as string, getPlace(row)]),
    );
  };

  useLayoutEffect(() => {
    const previous = places.current;
    const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (still || previous.size === 0) return;

    for (const row of getRows(listRef.current)) {
      if (!row.animate) continue;
      const place = getPlace(row);
      const old = previous.get(row.dataset.team as string);
      row.animate(
        old
          ? [{ transform: `translate(${old.x - place.x}px, ${old.y - place.y}px)` }, {}]
          : [{ opacity: 0 }, {}],
        { duration: 500, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)' },
      );
    }
  }, [order]);

  return { listRef, rememberPlaces };
}

type Place = { x: number; y: number };

const getRows = (list: HTMLElement | null) => [
  ...(list?.querySelectorAll<HTMLElement>('[data-team]') ?? []),
];

const getPlace = (row: HTMLElement): Place => ({ x: row.offsetLeft, y: row.offsetTop });
