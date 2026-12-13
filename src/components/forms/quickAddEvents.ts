/** Fired by the rail, bottom bar, sidebar, keyboard shortcut and deep link. */
export const QUICK_ADD_EVENT = 'quick-add:open';

export function openQuickAdd() {
  window.dispatchEvent(new Event(QUICK_ADD_EVENT));
}
