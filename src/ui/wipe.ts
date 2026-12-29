const calm = matchMedia('(prefers-reduced-motion: reduce)');
let view: ViewTransition | undefined;

/** While the hole grows, the page is a picture and every press lands on <html>.
 * Pass it on to whatever is underneath. The click can come after the end. */
const pass = (event: PointerEvent) => {
  if (!view || !event.isTrusted || event.target !== document.documentElement) return;
  view.skipTransition();
  const target = document.elementFromPoint(event.clientX, event.clientY);
  // A finger belongs to what it came down on, wherever it goes from there.
  if (event.type === 'pointerdown' && event.pointerType === 'touch') target?.setPointerCapture(event.pointerId);
  target?.dispatchEvent(new PointerEvent(event.type, event));
};
for (const type of ['pointerdown', 'click'] as const) addEventListener(type, pass, true);

/** Change the page through a growing hole around `from`. Returns whether the
 * change is still to come: the browser takes a picture of the page first. */
export function wipe(from: Element | undefined, change: () => void): boolean {
  if (!document.startViewTransition || calm.matches || document.hidden) {
    change();
    return false;
  }
  const box = from?.getBoundingClientRect();
  const visible = box?.width && box.bottom > 0 && box.top < innerHeight;
  const x = visible ? box.left + box.width / 2 : innerWidth / 2;
  const y = visible ? box.top + box.height / 2 : innerHeight / 2;
  const reach = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  view = document.startViewTransition(change);
  // A second change skips the first animation. That is no error.
  view.ready.then(() => {
    document.documentElement.animate({ clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${reach}px at ${x}px ${y}px)`] }, {
      duration: 620, easing: 'cubic-bezier(.65, 0, .25, 1)', pseudoElement: '::view-transition-new(root)',
    });
  }).catch(() => {});
  return true;
}
