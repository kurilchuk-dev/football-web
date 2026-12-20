import type { Team } from '@/api/types';
import type { PollResults } from './api';

export interface PollRow {
  team: Team;
  votes: number;
  /** Whole percent of all votes. */
  percent: number;
}

/** Every team with its votes, the most supported first (equal votes: by name). */
export function getPollRows(teams: Team[], poll: PollResults): PollRow[] {
  const votes = new Map(poll.results.map((row) => [row.team, row.votes]));
  return teams
    .map((team) => {
      const count = votes.get(team.id) ?? 0;
      return {
        team,
        votes: count,
        percent: poll.total > 0 ? Math.round((count / poll.total) * 100) : 0,
      };
    })
    .sort((a, b) => b.votes - a.votes || a.team.name.localeCompare(b.team.name, 'uk'));
}

/** "1 голос", "2 голоси", "5 голосів": the Ukrainian plural. */
export function votesLabel(count: number): string {
  const last = count % 10;
  const lastTwo = count % 100;
  if (last === 1 && lastTwo !== 11) return `${count} голос`;
  if (last >= 2 && last <= 4 && (lastTwo < 12 || lastTwo > 14)) return `${count} голоси`;
  return `${count} голосів`;
}
