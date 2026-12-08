import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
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
  return client;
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

  it('slides the rows from where they are now, not from where they were before', () => {
    // Every row is 50px below the previous one; `shift` stands for a later change of the layout.
    let shift = 0;
    vi.spyOn(HTMLElement.prototype, 'offsetTop', 'get').mockImplementation(function (
      this: HTMLElement,
    ) {
      return shift + 50 * [...(this.parentElement?.children ?? [])].indexOf(this);
    });
    const animate = vi.fn();
    HTMLElement.prototype.animate = animate;
    renderRace();

    shift = 300;
    fireEvent.click(screen.getByRole('button', { name: 'Голи' }));

    // Team 1 moved from the first place to the second.
    const first = animate.mock.contexts.findIndex(
      (row) => (row as HTMLElement).dataset.team === '1',
    );
    expect(animate.mock.calls[first][0][0]).toEqual({ transform: 'translate(0px, -50px)' });

    vi.restoreAllMocks();
    delete (HTMLElement.prototype as Partial<HTMLElement>).animate;
  });

  it('keeps the table on screen when a later refresh fails', async () => {
    const client = renderRace();
    await act(() =>
      client
        .fetchQuery({
          queryKey: standingsQuery().queryKey,
          queryFn: () => Promise.reject(new Error('offline')),
          staleTime: 0,
          retry: false,
        })
        .catch(() => {}),
    );

    expect(client.getQueryState(standingsQuery().queryKey)?.status).toBe('error');
    expect(teams()).toHaveLength(8);
  });
});
