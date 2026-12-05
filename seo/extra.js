// Learn pages beyond the five in pages.js, rendered by seo/build.js the same way. Each page needs:
// - `path`: explicit and nested under its topic, e.g. /learn/chinese-radicals/person/;
// - `parent`: the path it sits under (INDEX's or another page's);
// - `updated`, `access`, `title`, `description`, `h1`, `name`, `lang`, `inLanguage`, `teaches`, `type`;
// - `intro` (paragraphs), `cta` ([label, href] pairs), `faq` (3 or 4 [question, answer] pairs);
// - `sections`: may be empty ([]) but must be there; each has a `table`, or a `list` of prose lines.
// Optional: `related` paths, `source`, `toc`, and `ld` (JSON-LD nodes added to the page's @graph); for a page not in
// English, `htmlLang` and `locale` (default 'en', 'en_US'), and `alternates` ({ en: path, vi: path }, set alike on every
// version) for hreflang.
// Topic modules import SITE, PAGES and helpers from pages.js and are spread in here. Only build.js and the tests import
// this file, so pages.js never has to and there's no import cycle.
import { COMPARE } from './compare.js';
import { RADICAL_PAGES } from './radicals.js';
import { TOPIC_PAGES } from './topics.js';
import { VI_PAGES } from './vi.js';

export const EXTRA = [...COMPARE, ...RADICAL_PAGES, ...TOPIC_PAGES, ...VI_PAGES];
