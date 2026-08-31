# Fix Report — Client UX & Mobile Overhaul review remediation

Date: 2026-08-31 · Scope: all findings from the `/code-review` pass on the
uncommitted Client Frontend UX & Mobile Overhaul work.

## Root causes

| ID | Root cause | Findings it explains |
|---|---|---|
| RC-A | `useBodyScrollLock` is not re-entrant; called twice on one state | Page frozen after closing bus price sheet |
| RC-B | `DateFieldShell` not `forwardRef`, drops injected props | Every desktop date popover mispositioned + click toggle loop |
| RC-C | An editing pass wrote several files through cp1252 | 13 × U+FFFD and ~470 literal `?` across 5 JSX files + 2 docs |
| RC-D | Hotel detail refactor dropped behavior | Invented i18n keys, bare `catch {}`, lost date query, deleted house rules |
| RC-E | `??` does not guard the empty string the API returns | `<Image src="">` throws, kills client layout SSR |
| RC-F | Local-time date computed during SSR | Hydration mismatch on default departure date |
| RC-G | Steppers outside `<Field>`; `max` only enforced on click | Validation errors unrenderable; over-limit submit |
| RC-H | `eslint-config-next` eslintrc entry loads `@rushstack/eslint-patch`, throws under ESLint 9; `FlatCompat` swallowed it | ESLint linted **zero** files while exiting 0 |
| RC-I | Docs rewritten in Latin-1 with stale/incorrect token values | Guidelines contradicted `globals.css` |

## Changes

### Blocking defects

- `src/components/client/booking-form.jsx` — removed duplicate `useBodyScrollLock`
  + Escape effect (both already inside `BookingDetailSheet`); dropped now-unused
  `useEffect`, `ChevronUp`, `X` imports.
- `src/components/client/date-picker.jsx` — `DateFieldShell` is now `forwardRef`,
  ref on the inner `<button>`, `...rest` spread onto it.
  **Verified in rendered HTML:** the button now carries Radix's `data-state="closed"`,
  which was discarded before.
- `src/app/(client)/[locale]/layout.jsx`, `src/components/client/footer.jsx` —
  `logo_url`/`title` fallbacks use `||`, not `??`.

### Correctness

- `src/views/client/hotel-by-slug-page.jsx` — restored 404-only metadata fallback
  using existing `index.meta_title` / `detail.meta_title` / `detail.meta_description_fallback`
  keys (the two invented keys are gone); non-404 errors rethrow; `check_in`/`check_out`
  passed back to `getHotelBySlug`; `detail.per_night` and the whole house-rules
  block restored.
- `src/components/client/hotel-booking-form.jsx` — `roomsCount`/`adults` steppers
  wrapped in `<Field>`; `maxRooms`/`maxBreakfast` derived and clamped via effects
  so a shrinking ceiling cannot leave an over-limit value.
- `src/components/client/tour-booking-form.jsx` — `guests` stepper wrapped in `<Field>`.
- `src/utils/client-format.js` — added `todayIso()`, pinned to `Asia/Ho_Chi_Minh`
  via `Intl.DateTimeFormat`; replaced all 5 `toIsoDate(new Date())` call sites.
- `src/components/client/nav-bar.jsx` — closed mobile drawer now `aria-hidden` +
  `inert` (it stays mounted and slides out, so it was reachable by AT/keyboard
  while closed).

### Encoding

All 13 U+FFFD and the surrounding literal `?` repaired in
`booking-action-bar.jsx`, `booking-detail-sheet.jsx`, `hotel-booking-form.jsx`,
`tour-booking-form.jsx`, `hotel-by-slug-page.jsx`. The hardcoded corrupt
`"Đơn giá"` in the tour form is now `t("unit_price")`; key added to `vi.json` +
`en.json`. `docs/design-guidelines.md` and `docs/code-standards.md` rewritten in
UTF-8. Sweep is clean.

### Lint gate (RC-H)

`eslint.config.mjs` rewritten to compose `@next/eslint-plugin-next`,
`eslint-plugin-react`, `react-hooks`, `jsx-a11y` and `@eslint/js` directly,
bypassing the broken compat layer. ESLint now lints the tree; it surfaced 8
pre-existing dead-code errors, all removed:
`e2e/date-picker.spec.js`, `admin/confirm-dialog.jsx`, `admin/date-picker.jsx`,
`lib/seo/structured-data.js`, `admin/editors/menu-tree-editor.jsx` (leftover
`useForm` — `EntityForm` owns the real instance), `admin/website/web-profile-section.jsx`.

### Docs

`design-guidelines.md` rewritten: correct z-scale (`elevated 10 / search 20 /
header 40 / header-menu 45 / action-bar 55 / drawer 60 / modal 70 / popover 75 /
alert 80` — there is no `z-nav` or `z-toast`), correct `ksb-*` definitions,
correct radius/shadow, and colors described by role with `globals.css` named as
the single source of truth. The previous version's brand ramp, page/panel/line
colors, `pickup`/`dropoff`, `shadow-card`, `.ksb-container` and
`.ksb-page-has-action-bar` values were all wrong, not just the z-scale.
`code-standards.md` rewritten with the same corrections plus the UTF-8 and lint
rules that would have caught this work.

### E2E suite

The delivered Playwright suite never passed. Repaired:

- `client-routes.smoke.spec.js` — `beLessThan` → `toBeLessThan`. The typo threw
  before any assertion ran, so all 11 route checks were dead.
- `mobile-overlays.spec.js` — drawer stays mounted behind `translate-x-full`, so
  `not.toBeVisible()` could never pass; now asserts `aria-hidden` + the transform class.
- `images.spec.js` — `/vi/ve-chung-toi` → `/vi/gioi-thieu` (the former 404s);
  visibility assertion replaced with "every *painted* image resolved"
  (`naturalWidth > 0`), since collapsed menus are `display:none` and never fetched.
- `booking-parity.spec.js` — branch on the xl breakpoint (1280) instead of
  Playwright's `isMobile` (false at tablet-768); submit selector matches whichever
  button is actually visible; the empty-submit test now *asserts* an alert instead
  of skipping when absent.

### Real bug found by the repaired suite

`/vi/gioi-thieu` had 3px of horizontal overflow at every mobile width.
Cause: `.about-hero::before` is a decorative layer with `transform: scale(1.015→1.04)`
while `.about-hero` keeps `overflow: visible` (needed so the SearchBar dropdown
can escape downward). Fix: `transform-origin: 100% 50%` in
`about-page-styles.jsx` — the zoom now grows leftward, pinning the right edge.
`clip-path` and `contain: paint` were both measured first and neither removed the
overflow.

## Verification

| Gate | Result |
|---|---|
| `npm run check:i18n` | pass |
| `npx eslint .` | 0 errors, 10 warnings (intentional `<img>`: flag CDN, static SVG; 3 pre-existing `exhaustive-deps`) |
| `npm run build` | pass, all routes compiled |
| Playwright, 4 viewports (360 / 390 / 768 / 1440) | **112 passed, 4 failed** |
| U+FFFD sweep over `src/ docs/ e2e/` | clean |
| `file docs/*.md` | all UTF-8 |

The 4 failures are one route × 4 viewports: `/vi/lien-he` returns 500 because the
FastAPI backend on `:8000` was not running (`ECONNREFUSED` in the server log).
Before this session the same run was 13 failed / 24 passed on a single viewport.

## Not fixed (needs a decision)

1. **`/vi/lien-he` has no fallback when the API is down.** Sibling pages degrade to
   200; contact throws. `contact-page.jsx` uses a bare `Promise.all` over
   `getWebProfile / listProvinces / listRoutes / listOffices` with no catch.
   Unverifiable without the backend, and the right behavior (empty state vs error
   page) is a product call.
2. **`webProfile.description ?? t("default_description")` (`footer.jsx:72`) and
   `webProfile.hotline ?? "0865 095 066"` (`booking-success-by-id-page.jsx:88-89`)**
   share RC-E — an empty string from the API passes through. Not crash-causing, so
   left alone; say the word and they become `||`.
3. **`e2e/date-picker.spec.js` never asserted that past dates are disabled** — the
   locator was dead code (removed). Writing the assertion is flaky near month
   boundaries and needs a fixed clock to do properly.
4. **The hotel empty-submit test asserts *any* `[role="alert"]`**, which the name
   and email fields already satisfy. It does not specifically prove the stepper
   errors render; that was verified structurally instead.

## Unresolved questions

- Should `/vi/lien-he` degrade gracefully or keep failing loudly when the API is down?
- Is `transform-origin: 100% 50%` on the about hero acceptable visually, or should
  the drift be rebuilt with `background-size` so it stays centred?
