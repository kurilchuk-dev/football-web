import { Link } from 'react-router-dom';
import type { Match } from '@/api/types';
import { TeamLogo } from '@/components/TeamLogo/TeamLogo';
import {
  DATE_TBD,
  formatMatchDate,
  formatMatchTime,
  getWinner,
  hasDate,
  hasTime,
} from '@/features/matches/utils';
import { FORM_LABELS } from '@/features/standings/constants';
import { matchPath } from '@/seo/slug';
import { getOurResult } from '../../utils';
import styles from './ResultTicket.module.css';

/** One played match of ours as a ticket: date, outcome stamp and two big scores. */
export function ResultTicket({ match }: { match: Match }) {
  const { home_team: home, away_team: away } = match;
  const outcome = getOurResult(match);
  const winner = getWinner(match);
  const sides = [
    { key: 'home', team: home, score: match.home_score },
    { key: 'away', team: away, score: match.away_score },
  ] as const;

  const when = hasDate(match)
    ? [formatMatchDate(match.date), hasTime(match) ? formatMatchTime(match.time) : null]
        .filter(Boolean)
        .join(' · ')
    : DATE_TBD;

  return (
    <article className={styles.ticket}>
      <Link
        to={matchPath(match)}
        className={styles.cover}
        aria-label={`Матч ${home.name} — ${away.name}`}
      />
      <div className={styles.head}>
        <span className={styles.when}>{when}</span>
        {outcome && (
          <span className={`${styles.stamp} ${styles[outcome]}`}>{FORM_LABELS[outcome]}</span>
        )}
      </div>

      {sides.map(({ key, team, score }) => (
        <div key={key} className={`${styles.side} ${winner && winner !== key ? styles.loser : ''}`}>
          <span className={styles.crest}>
            <TeamLogo name={team.name} logo={team.logo} />
          </span>
          <span className={styles.name}>{team.name}</span>
          <span className={styles.score}>{score}</span>
        </div>
      ))}
    </article>
  );
}
