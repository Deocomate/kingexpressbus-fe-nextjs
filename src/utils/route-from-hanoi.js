/** Page of the route Hà Nội → `slug`, or the route index when there is none. */
export function hrefFromHanoi({ routes, provinces, baseHref, slug }) {
  const idOf = (s) => provinces.find((p) => p.slug === s)?.id;
  const startId = idOf("ha-noi");
  const endId = idOf(slug);
  const route = routes.find(
    (r) => endId && r.province_start_id === startId && r.province_end_id === endId,
  );
  return route ? `${baseHref}/${route.slug}` : baseHref;
}
