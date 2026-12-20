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
