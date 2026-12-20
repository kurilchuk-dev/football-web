import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { API_URL, apiGet, REQUEST_TIMEOUT_MS } from '@/api/client';
import { getVisitorId } from '@/features/visitors/trackVisit';
import { getFingerprint } from './fingerprint';

export interface PollResults {
  total: number;
  results: { team: number; votes: number }[];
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

async function sendVote(teamId: number): Promise<VoteOutcome> {
  const visitorId = getVisitorId();
  if (!visitorId) throw new VoteError(null);
  const response = await fetch(`${API_URL}/poll/vote/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      team: teamId,
      visitor_id: visitorId,
      fingerprint: await getFingerprint(),
    }),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  }).catch(() => {
    throw new VoteError(null);
  });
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
