export function focusMainContent(scrollToStart: boolean): boolean {
  const main = document.getElementById("main-content") ?? document.querySelector("main");
  if (!main) return false;

  if (!main.hasAttribute("tabindex")) main.tabIndex = -1;
  main.focus({ preventScroll: true });
  if (scrollToStart) window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  return true;
}

/** Resolve public section anchors after lazy route rendering. Never interpret
 * private invitation fragments as selectors or perform external navigation. */
export function focusPublicFragment(hash: string): boolean {
  const id = hash.slice(1);
  if (!/^[-a-zA-Z0-9_]+$/.test(id)) return false;
  const target = document.getElementById(id);
  if (!target) return false;
  if (!target.hasAttribute("tabindex")) target.tabIndex = -1;
  target.focus({ preventScroll: true });
  target.scrollIntoView({ block: "start", behavior: "instant" });
  return true;
}
