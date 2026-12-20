import { useState } from 'react';
import type { Team } from '@/api/types';
import { Skeleton } from '@/components/Skeleton/Skeleton';
import { TeamLogo } from '@/components/TeamLogo/TeamLogo';
import { useTeams } from '@/features/teams/api';
import { useIsClient } from '@/seo/useIsClient';
import { usePoll, useVote, VoteError, type PollResults } from '@/features/poll/api';
import { getSavedChoice, saveChoice } from '@/features/poll/storage';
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
  const [choice, setChoice] = useState(getSavedChoice);
  const [selected, setSelected] = useState<number | null>(null);
  const [peek, setPeek] = useState(false);
  const [repeat, setRepeat] = useState(false);
  const vote = useVote();

  const showResults = choice !== null || peek;
  const rows = getPollRows(teams, results);
  const max = Math.max(1, ...rows.map((row) => row.votes));

  function submit() {
    if (selected === null) return;
    vote.mutate(selected, {
      onSuccess: ({ alreadyVoted }) => {
        // On a repeat the server does not say which team was chosen before, so keep the picked one
        // only for a real vote and show the numbers either way.
        if (!alreadyVoted) {
          saveChoice(selected);
          setChoice(selected);
        } else {
          setRepeat(true);
          setPeek(true);
        }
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
          {repeat && (
            <p className={styles.notice} role="status">
              З цього пристрою вже голосували, тож другий голос не зараховано.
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
          {choice === null && (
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
          <p className={styles.fine}>Один голос на людину. Голос не можна змінити.</p>
        </form>
      )}
    </div>
  );
}
