/** Hashes the text with SHA-256 and returns it as 64 hex characters. */
async function sha256Hex(text: string): Promise<string> {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(bytes), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

/**
 * A hash of a few properties of this browser and device. It helps the server to notice the same
 * person coming back in a private window, where the saved id is gone. It cannot tell people apart
 * (two identical phones give the same value), so the server only trusts it together with the
 * network address. The screen size and the pixel ratio are left out on purpose: they change with
 * the page zoom or another monitor, and the same person would look like a new one. Empty when "Do Not Track" is on or the browser has no crypto.subtle.
 */
export async function getFingerprint(): Promise<string> {
  if (navigator.doNotTrack === '1' || typeof crypto?.subtle?.digest !== 'function') return '';
  try {
    const parts = [
      navigator.userAgent,
      navigator.languages?.join(',') ?? navigator.language,
      navigator.platform,
      navigator.hardwareConcurrency,
      navigator.maxTouchPoints,
      Intl.DateTimeFormat().resolvedOptions().timeZone,
    ];
    return await sha256Hex(parts.join('|'));
  } catch {
    return '';
  }
}
