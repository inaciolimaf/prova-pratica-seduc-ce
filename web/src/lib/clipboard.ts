/**
 * Copies text to the clipboard. Resolves `false` when the browser has no clipboard (or refuses it): the caller then
 * leaves the text selectable on the screen, so the admin can copy it by hand.
 */
export async function copyText(text: string): Promise<boolean> {
  try {
    if (typeof navigator === "undefined" || !navigator.clipboard) return false;
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
