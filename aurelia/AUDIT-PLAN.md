# Moonquill — audit and implementation plan

## Baseline audit (before expansion)

- React/Vite application in `aurelia/`, single-page state navigation in `App.tsx`; no router or external state library.
- `storage.ts` stores EPUB bytes and metadata separately in IndexedDB database `aurelia-library` v2. Reading positions are CFI strings with approximate progress. Reusing this database and its origin is essential to preserve existing libraries.
- `epub.ts` validates archives, extracts metadata and cover, deduplicates by content hash, and imports locally. `Reader.tsx` renders through epub.js with scripts disabled and supports chapter navigation, paging, reading settings and position persistence.
- Library search, favorites, grid/list, recent/continue and removal are implemented. Collections and genres were not. The Themes and Journal sections explicitly state they are future work rather than implementing these features. No translation provider, notes, bookmarks, highlights, statistics, custom fonts or offline shell exists.
- The current UI uses ordinary covers only; there was no furniture, book detail view or independent library design. Reading colors are three presets. No uploaded backgrounds or saved theme configurations.
- Risks to verify at each stage: IndexedDB migration without moving/renaming the legacy database; malformed EPUB handling; CFI restore, location calculations, iframe content, mobile navigation, keyboard access and local data failures.

## Priorities

1. Preserve the existing project and data, adopt MOONQUILL branding without changing the storage origin/database, close library organization gaps, and regression-test import, read and progress.
2. Add an interactive bookshelf as a third presentation, with distinct furniture presets, book details, direct read, favorite and local organization; add real persistent library-only controls and responsive fallback.
3. Extend reading customization with a proper independently persisted theme model, custom fonts/images and live preview; keep existing settings compatible. Build incrementally, validating imported assets/configuration and never faking a control.
4. Expand Mooniverse decorative assets and presets with individually configurable elements, preserving neutral options and performance.
5. Implement annotations/bookmarks/notes and a user-configured real translation provider with explicit consent and privacy disclosure; never present mock translations as real.
6. Add journal/statistics, offline app shell, accessibility and low-end/mobile performance checks. Update documentation and regression-test each release.

The stages below are not automatically complete merely because they appear in this plan; see README for the actual status.

## Implemented in this development pass

- Branded the existing app as Moonquill without renaming its IndexedDB database, storage preference key or source/deployment folder.
- Added per-book collection and genre labels, filters and a real details dialog.
- Added a bookshelf view with six styles, responsive paging, accessible book actions, live shelf controls, saved shelf configurations and IndexedDB-backed image backgrounds. This is a CSS/vector interpretation, not a photorealistic 3D furniture engine.
- Extended the existing reader settings with independent body/heading font choices, weight, letter and paragraph spacing, alignment and indentation.
- Verified a v2 database migration, synthetic EPUB import/open/TOC/progress restore, favorites and organization, shelf presets and image persistence, multiple shelf pages, grid/list, malformed import, mobile width and reading controls. These are targeted tests, not exhaustive EPUB compatibility certification.
- The remaining items in priorities 3–6 are still open; see the README limitations.

## Reading-room expansion

- Added scrolled-doc reading (scroll within a chapter), seven palettes/custom ink and paper, local image upload with opacity/fit/position, more system font stacks and one validated custom TTF/OTF font. EPUB scripts remain disabled; image and font assets remain local.
- Added fullscreen control on supported desktop/mobile browsers, with an error message where the browser or embedding environment disallows it, and added persistent CFI bookmarks.
- Targeted browser checks covered existing EPUB import and chapter navigation, mode switching, scroll-position restore, custom font and background persistence, bookmarks including deletion/reload, fullscreen API in Chromium, and 390px layout. They do not certify every EPUB/browser or continuous cross-chapter scrolling.

## Immersive & companion expansion

- Fullscreen now hides the reader header, footer, controls and chapter chrome while expanding the EPUB to nearly the entire viewport. A temporary overlay appears after tapping/clicking, with navigation and Exit; Escape exits on desktop. Native Fullscreen API is used where permitted; the fallback is a clean browser-viewport mode, not OS fullscreen.
- Added local in-book search (first 100 results, individual text segments), selectable CFI highlights with optional editable notes, and a Journal of saved passages with approximate completed-book count. Existing EPUB/bookmark data stays in the same database.
- Browser regression checks include desktop fullscreen and Escape, mobile 390px fullscreen/tap exit, browser-fullscreen rejection fallback, scrolling in immersive mode, search and navigation, highlight/note create/edit/delete and reload, journal navigation, bookshelf/collection and old position restore. These checks use a synthetic EPUB and do not cover all EPUBs or devices.

## Continuous scroll & local backup

- Scroll mode now uses the EPUB.js continuous manager rather than per-chapter scrolling. Changing mode recreates the rendition, keeps its CFI, and reapplies the reading theme and annotations. Legacy `scrolled-doc` settings migrate to continuous.
- Added versioned local ZIP export/import with optional EPUB bytes, metadata and covers, all stored assets, reader/shelf settings and presets. Import checks archive CRC, size, paths, identifiers and hashes, validates EPUBs, and presents explicit conflict/settings choices. The IndexedDB merge is transactional; localStorage is separate and has best-effort rollback with an explicit warning on failure. Backups are unencrypted and do not sync automatically.
- Targeted Chromium checks with a synthetic two-chapter EPUB covered scrolling across chapters in both directions, quick mode switching, palette, TOC, local search, bookmarks, location and reload on desktop and 390px mobile. Backup checks covered complete and data-only roundtrips, metadata/bookmarks/highlights/cover/assets/settings, keep and replace conflicts, malformed and tampered files, forced IndexedDB abort and a simulated localStorage failure. These checks do not certify all EPUBs, browsers, concurrent-tab changes or real quota failures.

## Advanced art direction audit & priorities (current pass)

**Preserve:** React/Vite shell and section navigation; IndexedDB v3 and the existing origin/keys; EPUB bytes, CFI, annotations, bookmarks, search, paginated/continuous reader, reader custom font and images, shelf studio/presets, and local backup/restore. Library and reading appearance must stay independent.

**Visual audit:** The current app has a single sage dashboard layout and generic repeated rounded white surfaces. Six bookshelf furniture styles are isolated to the shelf; they do not art-direct the app. The current Themes section is a placeholder. Typography names refer to fonts that are not bundled. Forms, journal, empty states and navigation have inconsistent hard-coded colors, and the large minified stylesheets make extension difficult. The uploaded font applies to reader content only. Existing CSS/vector shelf ornaments are intentionally lightweight but not complete illustrated theme systems.

**Priority:** (1) introduce additive, validated app-theme selection with neutral default, independent of reader and shelf, and include it in backups without breaking version 1 files; (2) create three deliberately distinct art directions with locally served fonts and editorial illustration, and restyle the shell, home and common components in isolated theme CSS; (3) test desktop/mobile, switching/persistence, existing reading, shelf, backup and restore; (4) build a non-destructive draft-based theme studio with validated import/export and full typography/assets controls in a future increment; (5) add opt-in real-provider translation and other reading features only after their privacy and persistence model are designed. No provider, extra themes, cloud sync or full editor is implied by this increment.

### Delivered in the first art-direction increment

- Added four independent app editions, retaining Quiet Sanctuary as the default. Moon Bunny, Vintage Cottagecore and Modern Luxe have different hero compositions, local artwork, locally hosted font pairings, navigation, surfaces, buttons and shared component treatments. The shelf and reader retain their own saved appearance. Styles are isolated in shared and per-edition CSS rather than rewriting the storage or EPUB systems.
- Stored edition selection in the additive `moonquill-site-theme` key and included it in new backups; older v1 backups without this field leave the current edition unchanged.
- Chromium checks covered edition selection/reload, 320px and 390px mobile layouts and navigation, existing EPUB import/read, shelf and reader settings remaining independent, continuous scrolling, TOC/search/bookmarks, highlight rendering after mode changes, backup conflicts/data/assets, new edition restore and a legacy backup. Build succeeds with the existing large JavaScript chunk warning. These are targeted synthetic-EPUB tests, not an accessibility audit or exhaustive EPUB/browser certification.
- Full visual editor (drafts, custom definitions, export/import/duplication, per-role fonts, asset controls), further art directions and provider-backed translation are still open. The illustrations and CSS treatments do not yet cover every component or requested decorative asset.

### Moon Bunny illustration refresh

- Replaced the previous engraved moon-and-rabbit hero/edition preview with a softer, round bunny reading on a luminous crescent; the Moon Bunny bookshelf ornament was also redrawn as a small rounded rabbit. Added a quiet celestial frame, layered glow, drifting clouds, subtle star twinkles, and a moon-marked active navigation item. Decorative layers are pointer-inert and hidden from assistive technology, with reduced-motion support and fewer particles on small screens.
- Targeted Chromium checks covered desktop and 320/390px layout, the edition selector, persisted theme, shelf ornament, EPUB import/read/bookmark, switching away to Cottagecore, and verifying that reduced motion disables the decorative animations. The reader and other theme definitions remain independent.

## Theme Studio & finalization pass

- Added versioned, validated custom app themes with a separate draft preview and separately applied snapshot. Users can save/edit, reapply, duplicate, delete, reset the draft, import/export ZIP configurations with optional local images/fonts, and tune colors, texture, image opacity, decorations/motion, spacing, shape/shadow, interface scale and typography roles. Built-in definitions, bookshelf settings and reading settings remain independent. User assets persist in the existing IndexedDB asset store; orphaned uploads are not automatically garbage-collected.
- Full backup includes theme definitions, applied snapshot and referenced assets with remapping; backups lacking the field leave existing custom themes untouched. Corrupt custom-theme data is not overwritten by normal saves, and backup export rejects unreadable custom data. IndexedDB/localStorage remain separate: existing documented best-effort rollback applies.
- Added restrained botanical and architectural detailing for Cottagecore and Luxe, with motion respecting system reduced-motion preferences.
- Added a reusable Playwright-core smoke test and synthetic EPUB fixture; tested draft isolation, upload, save/reapply, duplicate, import/export, asset integrity, backup and legacy restore, unreadable settings, EPUB/bookmarks, mobile, reduced motion and regression tests for continuous scrolling/highlights. `npm ci`, build, and `npm audit` passed. Reader, EPUB, backup and ZIP code now load on demand; the production build no longer reports a large-chunk warning. Production browser smoke tests exercised the lazy-loaded paths and failure fallback. EPUB.js's vulnerable transitive xmldom dependency is overridden to 0.8.15; targeted EPUB checks passed, not comprehensive compatibility testing.
- Still open: per-component theme styling and asset placement, reusable reader theme presets, translation/dictionary/vocabulary via real opt-in provider, cloud progress sync and offline app shell; no claim of completing these features.

## Android prototype — first increment

- Added a Capacitor 8 Android shell that bundles the existing web build (`npm run android:sync`) without changing the public website. Min Android API 24, compile/target 36; cloud auto-backup disabled and cleartext traffic disabled in the prototype manifest.
- Added `tests/packaged-offline.mjs`: Chromium simulates local bundled asset serving with network offline, then imports the synthetic EPUB, opens it, saves a bookmark and reopens after reload. This is not an Android/WebView test. Existing browser smoke tests remain in place.
- Android Studio/JDK/SDK and a device/emulator are not available in the development sandbox. No APK has been compiled or tested. Android file picker, actual offline behavior, storage durability, backup export, accessibility and lifecycle still require device testing; the icon and application ID are provisional.
- Experimental Java ML Kit bridge and Android-only translation UI now support English → Indonesian and Korean → Indonesian in code, with explicit Wi-Fi model consent, source model management, chunking, cancel, original CFI isolation and Google attribution. Results show in a separate plain-text section view and are not automatically translated while turning pages. Chromium checks use a fake bridge: native compile, actual model downloads, translation quality, offline behavior and Android device behavior remain UNTESTED. See `ANDROID.md`. The web version still has no translation provider.
