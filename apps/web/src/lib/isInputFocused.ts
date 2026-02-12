/**
 * Returns true when the browser focus is on an editable element
 * (input, textarea, select, or any element with contenteditable).
 *
 * Use this to guard global keyboard shortcuts so they don't fire
 * while the user is typing in a form field.
 */
export function isInputFocused(): boolean {
  const el = document.activeElement;
  if (!el) return false;

  const tag = el.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;

  // contenteditable elements — check both property and attribute
  // (jsdom may not support isContentEditable)
  if ((el as HTMLElement).isContentEditable) return true;
  if (el.getAttribute('contenteditable') === 'true') return true;

  return false;
}
