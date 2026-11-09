/**
 * Returns the value of `returnTo` only when it is a same-origin path, so a
 * crafted sign-in link cannot send the user to another site (open redirect).
 * Rejects protocol-relative ("//host") and backslash forms ("/\host"), which
 * browsers treat as absolute URLs.
 */
export function getSafeReturnTo(search: string, fallback = "/account"): string {
  const value = new URLSearchParams(search).get("returnTo");
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) {
    return fallback;
  }
  if (/[\u0000-\u001f\u007f]/.test(value)) return fallback;
  return value;
}

/**
 * Returns the URL when it uses http or https, otherwise null. Use it before
 * rendering an admin- or API-supplied link so `javascript:` and `data:` URLs
 * are never placed in an href.
 */
export function safeExternalUrl(value: unknown): string | null {
  if (typeof value !== "string" || !value.trim()) return null;
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : null;
  } catch {
    return null;
  }
}
