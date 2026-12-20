import { describe, expect, it } from 'vitest';
import type { Team } from '@/api/types';
import { getPollRows, votesLabel } from './utils';

const team = (id: number, name: string) => ({ id, name, is_our_team: false, logo: null }) as Team;

describe('getPollRows', () => {
  const teams = [team(1, 'Бета'), team(2, 'Альфа'), team(3, 'Гамма')];

  it('sorts by votes, then by name, and counts percents', () => {
    const rows = getPollRows(teams, {
      total: 4,
      my_vote: null,
      results: [
        { team: 1, votes: 1 },
        { team: 3, votes: 3 },
      ],
    });
    expect(rows.map((row) => row.team.name)).toEqual(['Гамма', 'Бета', 'Альфа']);
    expect(rows.map((row) => row.percent)).toEqual([75, 25, 0]);
  });

  it('has no percents before the first vote', () => {
    const rows = getPollRows(teams, { total: 0, results: [], my_vote: null });
    expect(rows.map((row) => row.percent)).toEqual([0, 0, 0]);
    expect(rows.map((row) => row.team.name)).toEqual(['Альфа', 'Бета', 'Гамма']);
  });
});

describe('votesLabel', () => {
  it.each([
    [1, '1 голос'],
    [2, '2 голоси'],
    [5, '5 голосів'],
    [11, '11 голосів'],
    [12, '12 голосів'],
    [21, '21 голос'],
    [103, '103 голоси'],
  ])('%i', (count, label) => expect(votesLabel(count)).toBe(label));
});
