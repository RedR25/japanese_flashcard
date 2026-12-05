// Learn pages beyond the five in pages.js, rendered by seo/build.js the same way. Each uses the PAGES model plus an
// explicit `path` (nested under its topic, e.g. /learn/chinese-radicals/person/), the `parent` path it sits under
// (INDEX's or another page's) and optional `related` paths; it may have no sections.
// Topic modules import SITE, PAGES and helpers from pages.js and are spread in here. Only build.js and the tests import
// this file, so pages.js never has to and there's no import cycle.
export const EXTRA = [];
