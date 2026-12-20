import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useState } from 'react';
import { API_URL, apiGet, REQUEST_TIMEOUT_MS } from '@/api/client';
import { getVisitorId } from '@/features/visitors/trackVisit';
import { getFingerprint } from './fingerprint';

export interface PollResults {
  total: number;
  results: { team: number; votes: number }[];
  /** The team this person voted for; only the answers to their own requests carry it. */
  my_vote: number | null;
}

/** What the server said to a vote: the new results, and whether it was a repeat. */
export interface VoteOutcome {
  results: PollResults;
  alreadyVoted: boolean;
}

export const pollQuery = () =>
  queryOptions({
    queryKey: ['poll'],
    queryFn: () => apiGet<PollResults>('/poll/'),
    // Fresh for a short while only: people watch the numbers move.
    staleTime: 30_000,
  });

export function usePoll(enabled = true) {
  return useQuery({ ...pollQuery(), enabled });
}

/** Error with the HTTP status, so the screen can tell "too many attempts" from a broken network. */
export class VoteError extends Error {
  readonly status: number | null;

  constructor(status: number | null) {
    super(`Vote failed (${status ?? 'network'})`);
    this.status = status;
  }
}

/** Calls the poll API as this browser; fails with VoteError when it cannot be reached. */
async function callPoll(
  path: string,
  method: 'POST' | 'DELETE',
  extra: Record<string, unknown> = {},
): Promise<Response> {
  const visitorId = getVisitorId();
  if (!visitorId) throw new VoteError(null);
  return fetch(`${API_URL}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ...extra,
      visitor_id: visitorId,
      fingerprint: await getFingerprint(),
    }),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  }).catch(() => {
    throw new VoteError(null);
  });
}

async function sendVote(teamId: number): Promise<VoteOutcome> {
  const response = await callPoll('/poll/vote/', 'POST', { team: teamId });
  // 409: this person has voted already; the answer still carries the results.
  if (response.status !== 201 && response.status !== 409) throw new VoteError(response.status);
  return { results: (await response.json()) as PollResults, alreadyVoted: response.status === 409 };
}

export function useVote() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: sendVote,
    onSuccess: ({ results }) => client.setQueryData(pollQuery().queryKey, results),
  });
}

async function cancelVote(): Promise<PollResults> {
  const response = await callPoll('/poll/vote/', 'DELETE');
  if (!response.ok) throw new VoteError(response.status);
  return (await response.json()) as PollResults;
}

/** Takes this person's vote back, so that they can choose again. */
export function useCancelVote() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: cancelVote,
    onSuccess: (results) => client.setQueryData(pollQuery().queryKey, results),
  });
}

async function fetchMyVote(): Promise<number | null> {
  const response = await callPoll('/poll/me/', 'POST');
  if (!response.ok) throw new VoteError(response.status);
  return ((await response.json()) as { my_vote: number | null }).my_vote;
}

/**
 * The team this person voted for. It starts from the choice saved in the browser and is then
 * checked with the server, which also knows a vote made before the storage was cleared or from
 * a private window. `loading` is true until the server has answered.
 */
export function useMyVote(saved: number | null, remember: (team: number | null) => void) {
  const [state, setState] = useState({ team: saved, loading: true });

  useEffect(() => {
    let cancelled = false;
    fetchMyVote()
      .then((team) => {
        if (cancelled) return;
        remember(team);
        setState({ team, loading: false });
      })
      .catch(() => {
        // The server is not reachable: go on with what the browser remembers.
        if (!cancelled) setState((current) => ({ ...current, loading: false }));
      });
    return () => {
      cancelled = true;
    };
    // Asked once per visit; `remember` only writes to the storage.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const set = useCallback(
    (team: number | null) => {
      remember(team);
      setState({ team, loading: false });
    },
    [remember],
  );
  return { team: state.team, loading: state.loading, set };
}
