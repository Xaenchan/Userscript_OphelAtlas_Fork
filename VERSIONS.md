# Version history

All snapshots are based on the original supplied Ophel Atlas 1.3.12 distribution. Only the full fork on main is actively maintained.

## 1.3.12.8 — virtual reply coverage and hydrated exports (2026-12-22)

- Restore known headingless virtual ChatGPT reply parents in native message-slot order using existing adapter metadata.
- Resolve exact message targets through the existing virtual navigation probe. Wait for mounted answer content; exclude accessibility author headings from exports.
- Verified fresh response generation, level filtering, complete and scoped copying, Markdown/TXT/code/native image downloads, scrolling, off-view navigation and AI Studio test-turn deletion in Chromium ScriptCat after the browser restart. r3dfox-specific runtime testing remains outstanding.
- See [README](README.md#virtual-response-coverage-and-hydrated-export-in-13128) for rationale, limits and detailed test results.

## 1.3.12.7 — response hierarchy and per-element downloads (2026-12-22)

- Normalize conversation hierarchy independently of native HTML heading ranks; expose complete AI responses at L1, primary sections and code at L2, and nested sections at higher levels. Retain native ranks in document outlines and content extraction.
- Add native-response parents with bounded resolution, complete-response copy/download and heading-bounded section actions.
- Download Markdown by default, configurable plain text, or raw code with a recognized extension. Use safe native attachment downloads where available; no new permissions or arbitrary attachment fetching.
- Differentiate prompts, response parents, files and code visually. Replace visible code index with a neutral language pill and muted line count; retain index in filenames.
- See [README](README.md#response-hierarchy-downloads-and-visual-differentiation-in-13127) for architecture, behavior, supported fallbacks and verification limitations.

## 1.3.12.6 — outline reconciliation and scroll compatibility (2026-12-22)

- Preserve upstream virtual entries and recover mounted headings. Distinguish mixed response/think hosts, actual deletion and temporary unmounting. Reconcile partial API replies.
- Coalesce structural additions/removals; retain bounded session tombstones, validate navigation targets and allow longer mount waits.
- Relax native scroll interception for both sites, support mounted ChatGPT Work transcript units, remove per-code-block observers and retain code metadata.
- See [README](README.md#outline-and-navigation-regression-repair-in-13126) for behavior and trade-offs.

## 1.3.12.5 — manual scrolling, deletion refresh and code line counts (2026-12-22)

Recommended installation: [Ophel-Atlas.user.js](https://raw.githubusercontent.com/Xaenchan/Userscript_OphelAtlas_Fork/main/Ophel-Atlas.user.js).

- Keep the initial ChatGPT history restore and release repeated corrections. Allow element scroll adjustments during manual scrolling.
- Refresh the Studio outline after native removals and prune orphaned adapter rows.
- Show language, index and line count by default. Choose 2–6 Code lines for a preview. Existing prompt and heading limits are preserved.
- The userscript permissions and dependency list are unchanged. See [maintenance notes](README.md#scrolling-and-deletion-in-13125) for timing, tests and trade-offs.

## 1.3.12.3 — AI Studio navigation and compact controls (2026-12-20)

[Previous full fork](https://github.com/Xaenchan/Userscript_OphelAtlas_Fork/commit/ccd443fc1bf1dc63045f05cf2f33d111bab07cff)

- Pin as an overlay; resize only the upper panel edge. Smaller transparent deletion controls, transient hover actions, clipped labels without ellipses.
- Stable AI Studio turn-shell navigation, bounded in-memory outline retention and reuse of existing upstream adapter data; no new network grants or requests.
- Code rows independent of heading depth, slim attachment rows and independently removable thinking rows. Native removal actions are invoked without an additional fork confirmation, with target/label validation.
- See [README.md](README.md) for limitations, design reasoning and maintenance notes.

## 1.3.12.2 — previous full fork (2026-12-20)

[Exact previous full fork](https://github.com/Xaenchan/Userscript_OphelAtlas_Fork/commit/fb96caf797325661d56b5e453bd0e216c899a927).

- Security restrictions and removed sensitive integrations.
- Reduced background work and repeated outline processing.
- Compact outline, independent line controls, hover favorites, native AI Studio removal control, code-block clipboard entries, compact header/footer, extra dark themes and simpler export control.
- Version correction only from the [previously published full fork](https://github.com/Xaenchan/Userscript_OphelAtlas_Fork/commit/95637af2e1be88321081b0cc40fcd69cfe956187). All five occurrences of the previous version string in the generated distribution changed to 1.3.12.2; its functional code is unchanged.
- See [README.md](README.md) for full implementation rationale, tests and limitations.

## 1.3.12.1 — first security modification (archive)

[Source snapshot](https://github.com/Xaenchan/Userscript_OphelAtlas_Fork/tree/archive/1.3.12.1-security) · [Compare with upstream](https://github.com/Xaenchan/Userscript_OphelAtlas_Fork/compare/upstream/1.3.12...archive/1.3.12.1-security)

Exact script extracted from the earlier hardened ZIP. Archive label 1.3.12.1; embedded version remains 1.3.12 to preserve original bytes. It retains upstream update URLs and lacks the later startup fixes and improved hardening, so it is for comparison only.

SHA-256: `adbff0fb2e684f9ba3c86ad7baf9ba3e0eff357c547e20d78038515faa5cd81d`

## Upstream 1.3.12 — unmodified original

[Source snapshot](https://github.com/Xaenchan/Userscript_OphelAtlas_Fork/tree/upstream/1.3.12) · [Compare with full fork](https://github.com/Xaenchan/Userscript_OphelAtlas_Fork/compare/upstream/1.3.12...main)

Byte-identical original author's distribution supplied at the start of this project. It is archived as imported, with its original permissions and update configuration.

SHA-256: `35b617b5d8499ad0af6fb2e7972848a1fd8f650ef4864719c2ab575af8b726d1`

## Maintenance

Keep upstream and security-stage snapshots as separate archival references. Build future full versions from a clean upstream distribution and increment the fork version. Do not rewrite published history. Compare the archived stages by their branch references, and use main for ongoing development.
