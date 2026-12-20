import { useState } from 'react';
import type { Team } from '@/api/types';
import { Skeleton } from '@/components/Skeleton/Skeleton';
import { TeamLogo } from '@/components/TeamLogo/TeamLogo';
import { useTeams } from '@/features/teams/api';
import { useIsClient } from '@/seo/useIsClient';
import {
  useCancelVote,
  useMyVote,
  usePoll,
  useVote,
  VoteError,
  type PollResults,
} from '@/features/poll/api';
import { getSavedChoice, rememberChoice } from '@/features/poll/storage';
import { getPollRows, votesLabel } from '@/features/poll/utils';
import { Section, SectionNote } from '../Section/Section';
import styles from './FanPoll.module.css';

/**
 * "Кого підтримуєш": one vote per person. The server decides who has voted already (browser id,
 * fingerprint and network); the saved choice here only lets us show the results at once.
 * Rendered only in the browser: the built HTML knows nothing about this visitor.
 */
export function FanPoll() {
  const isClient = useIsClient();
  const teams = useTeams();
  const poll = usePoll(isClient);

  return (
    <Section title="Опитування уболівальників">
      {!isClient || teams.isPending || poll.isPending ? (
        <Skeleton className={styles.skeleton} />
      ) : !teams.data || !poll.data ? (
        <SectionNote>Не вдалося завантажити опитування.</SectionNote>
      ) : (
        <Card teams={teams.data} results={poll.data} />
      )}
    </Section>
  );
}

function errorText(error: unknown): string {
  if (error instanceof VoteError && error.status === 429) {
    return 'Забагато спроб. Спробуйте трохи пізніше.';
  }
  if (error instanceof VoteError && error.status === null) {
    return 'Не вдалося надіслати голос. Перевірте зʼєднання і дозвольте браузеру зберігати дані.';
  }
  return 'Не вдалося надіслати голос. Спробуйте ще раз.';
}

function Card({ teams, results }: { teams: Team[]; results: PollResults }) {
  const me = useMyVote(getSavedChoice(), rememberChoice);
  const choice = me.team;
  const [selected, setSelected] = useState<number | null>(null);
  const [peek, setPeek] = useState(false);
  const [crowded, setCrowded] = useState(false);
  const vote = useVote();
  const cancel = useCancelVote();

  // Someone who has voted must not see the form for a moment while the server is asked.
  if (me.loading && choice === null) return <Skeleton className={styles.skeleton} />;

  const showResults = choice !== null || peek;
  const rows = getPollRows(teams, results);
  const max = Math.max(1, ...rows.map((row) => row.votes));

  function submit() {
    if (selected === null) return;
    vote.mutate(selected, {
      onSuccess: ({ results: fresh }) => {
        me.set(fresh.my_vote);
        // No vote of this person, but the server refused: too many votes from this network.
        setCrowded(fresh.my_vote === null);
        if (fresh.my_vote === null) setPeek(true);
      },
    });
  }

  function takeBack() {
    cancel.mutate(undefined, {
      onSuccess: () => {
        me.set(null);
        setSelected(null);
        setPeek(false);
        setCrowded(false);
      },
    });
  }

  return (
    <div className={styles.card}>
      <div className={styles.head}>
        <h3 className={styles.title}>
          <span>Кого</span> <span>підтримуєш?</span>
        </h3>
        <p className={styles.total}>{votesLabel(results.total)}</p>
      </div>

      {showResults ? (
        <>
          {crowded && (
            <p className={styles.notice} role="status">
              З вашої мережі вже проголосувало забагато людей, тож голос не зараховано.
            </p>
          )}
          <ol className={styles.list}>
            {rows.map((row) => (
              <li
                key={row.team.id}
                className={`${styles.row} ${row.team.id === choice ? styles.mine : ''}`}
              >
                <span className={styles.crest}>
                  <TeamLogo name={row.team.name} logo={row.team.logo} />
                </span>
                <span className={styles.team}>
                  <span className={styles.name}>
                    {row.team.name}
                    {row.team.id === choice && <span className={styles.badge}>Ваш вибір</span>}
                  </span>
                  <span className={styles.track} aria-hidden="true">
                    <span className={styles.bar} style={{ width: `${(row.votes / max) * 100}%` }} />
                  </span>
                </span>
                <span className={styles.value}>
                  {row.percent}
                  <small>%</small>
                </span>
              </li>
            ))}
          </ol>
          {cancel.isError && (
            <p className={styles.error} role="alert">
              Не вдалося скасувати голос. Спробуйте ще раз.
            </p>
          )}
          {choice !== null ? (
            <button
              type="button"
              className={styles.link}
              onClick={takeBack}
              disabled={cancel.isPending}
            >
              {cancel.isPending ? 'Скасовуємо…' : 'Скасувати голос'}
            </button>
          ) : (
            <button type="button" className={styles.link} onClick={() => setPeek(false)}>
              ← Проголосувати
            </button>
          )}
        </>
      ) : (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            submit();
          }}
        >
          <fieldset className={styles.choices}>
            <legend className={styles.legend}>Оберіть команду, за яку вболіваєте</legend>
            {teams.map((team) => (
              <label key={team.id} className={styles.choice}>
                <input
                  type="radio"
                  name="fan-poll"
                  className={styles.radio}
                  checked={selected === team.id}
                  onChange={() => setSelected(team.id)}
                />
                <span className={styles.crest}>
                  <TeamLogo name={team.name} logo={team.logo} />
                </span>
                <span className={styles.choiceName}>{team.name}</span>
              </label>
            ))}
          </fieldset>
          {vote.isError && (
            <p className={styles.error} role="alert">
              {errorText(vote.error)}
            </p>
          )}
          <div className={styles.actions}>
            <button
              type="submit"
              className={styles.submit}
              disabled={selected === null || vote.isPending}
            >
              {vote.isPending ? 'Надсилаємо…' : 'Проголосувати'}
            </button>
            <button type="button" className={styles.link} onClick={() => setPeek(true)}>
              Показати результати
            </button>
          </div>
          <p className={styles.fine}>Один голос на людину. Його можна скасувати й обрати знову.</p>
        </form>
      )}
    </div>
  );
}
