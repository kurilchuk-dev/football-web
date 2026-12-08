import type { Match, StandingRow, Team } from '@/api/types';
import { isPlayed, kickoffKey } from '@/features/matches/utils';

type FormResult = StandingRow['form'][number];

export function isOurMatch(match: Match): boolean {
  return Boolean(match.home_team.is_our_team || match.away_team.is_our_team);
}

/** The soonest not-yet-played match of our team (matches without a date come last). */
export function getNextMatch(upcoming: Match[]): Match | undefined {
  return upcoming
    .filter((match) => isOurMatch(match) && !isPlayed(match))
    .sort((a, b) => kickoffKey(a).localeCompare(kickoffKey(b)))[0];
}

/** Our latest played matches, newest first (a played match without a date counts as the oldest). */
export function getRecentResults(results: Match[], count = 3): Match[] {
  const key = (match: Match) => (match.date ? kickoffKey(match) : '');
  return results
    .filter((match) => isOurMatch(match) && isPlayed(match))
    .sort((a, b) => key(b).localeCompare(key(a)))
    .slice(0, count);
}

/** The other side of a match of our team. */
export function getOpponent(match: Match): Team {
  return match.home_team.is_our_team ? match.away_team : match.home_team;
}

/** W/D/L from the point of view of our team; null if unplayed or we did not play. */
export function getOurResult(match: Match): FormResult | null {
  if (!isPlayed(match) || !isOurMatch(match)) return null;
  const home = match.home_score as number;
  const away = match.away_score as number;
  if (home === away) return 'D';
  const weWon = match.home_team.is_our_team ? home > away : away > home;
  return weWon ? 'W' : 'L';
}

export interface Countdown {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  /** The start time has already passed. */
  finished: boolean;
}

export function getCountdown(targetIso: string, nowMs: number): Countdown {
  const diff = new Date(targetIso).getTime() - nowMs;
  if (diff <= 0) return { days: 0, hours: 0, minutes: 0, seconds: 0, finished: true };
  const totalSeconds = Math.floor(diff / 1000);
  return {
    days: Math.floor(totalSeconds / 86400),
    hours: Math.floor((totalSeconds % 86400) / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60,
    finished: false,
  };
}

export function getOurRow(rows: StandingRow[]): StandingRow | undefined {
  return rows.find((row) => row.team.is_our_team);
}

export type RaceMetric = 'points' | 'goals_for';

/**
 * The leaders of the home page race. By points it is the top of the table as the API orders it;
 * by goals every team competes, and equal scorers keep their table order.
 */
export function getRaceRows(rows: StandingRow[], metric: RaceMetric, limit = 8): StandingRow[] {
  const ordered = metric === 'points' ? rows : [...rows].sort((a, b) => b.goals_for - a.goals_for);
  return ordered.slice(0, limit);
}
