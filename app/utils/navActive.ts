/** Is the nav item for `path` the page currently shown? Sub-pages count (e.g. /events/123 → Events). */
export function isNavActive(path: string, pathname: string | null, exact = false) {
  if (!pathname) return false;
  if (path === "/" || exact) return pathname === path;
  return pathname === path || pathname.startsWith(`${path}/`);
}
