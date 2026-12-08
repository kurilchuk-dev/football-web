import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import type { StandingRow } from '@/api/types';
import { upcomingQuery } from '@/features/matches/queries';
import { standingsQuery } from '@/features/standings/api';
import { PointsRace } from './PointsRace';

// Ten teams in table order; the last one scores the most but is ninth by points or lower.
const rows = Array.from({ length: 10 }, (_, i) => ({
  position: i + 1,
  team: { id: i + 1, name: `Team ${i + 1}`, is_our_team: false, logo: null },
  points: 20 - i,
  goals_for: i === 9 ? 30 : 10 - i,
})) as StandingRow[];

function renderRace() {
  const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity } } });
  client.setQueryData(standingsQuery().queryKey, rows);
  client.setQueryData(upcomingQuery().queryKey, []);
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <PointsRace />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

const teams = () =>
  within(screen.getByRole('list'))
    .getAllByRole('listitem')
    .map((item) => item.textContent?.match(/Team \d+/)?.[0]);

describe('PointsRace', () => {
  it('starts with the first eight of the table and links to the whole one', () => {
    renderRace();
    expect(teams()).toHaveLength(8);
    expect(teams()[0]).toBe('Team 1');
    expect(teams()).not.toContain('Team 10');
    expect(screen.getByRole('link', { name: 'Уся таблиця' })).toHaveAttribute('href', '/standings');
  });

  it('re-sorts by goals scored when switched', () => {
    renderRace();
    fireEvent.click(screen.getByRole('button', { name: 'Голи' }));

    expect(screen.getByRole('button', { name: 'Голи' })).toHaveAttribute('aria-pressed', 'true');
    expect(teams().slice(0, 2)).toEqual(['Team 10', 'Team 1']);
    expect(teams()).toHaveLength(8);
  });
});
