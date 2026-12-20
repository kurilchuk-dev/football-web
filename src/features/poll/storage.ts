const KEY = 'fan-poll-choice';

/** The team this browser voted for, or null (not voted, or the storage is blocked). */
export function getSavedChoice(): number | null {
  try {
    const value = Number(localStorage.getItem(KEY));
    return Number.isInteger(value) && value > 0 ? value : null;
  } catch {
    return null;
  }
}

export function saveChoice(teamId: number): void {
  try {
    localStorage.setItem(KEY, String(teamId));
  } catch {
    // Blocked storage: the server still refuses a second vote.
  }
}

export function clearChoice(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Blocked storage: nothing was saved.
  }
}

/** Keeps the browser's copy of the choice in step with what the server says. */
export function rememberChoice(teamId: number | null): void {
  if (teamId === null) clearChoice();
  else saveChoice(teamId);
}
