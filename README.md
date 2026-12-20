# Ophel Atlas · Xaenchan fork

[Install current fork](https://raw.githubusercontent.com/Xaenchan/Userscript_OphelAtlas_Fork/main/Ophel-Atlas.user.js) · [Upstream project](https://github.com/urzeye/ophel) · [Version history](VERSIONS.md)

**1.3.12.2 · 2026-12-20** is the maintained compact, permission-reduced build of urzeye's Ophel Atlas for ScriptCat and r3dfox. It preserves the functionality of the previously published full fork with only its version updated. Changes are licensed under [GPL-3.0-only](LICENSE).

## Versions and repository layout

| Version | Where | Purpose |
| --- | --- | --- |
| Upstream 1.3.12 | [upstream/1.3.12](https://github.com/Xaenchan/Userscript_OphelAtlas_Fork/tree/upstream/1.3.12) | Original author's script, preserved exactly |
| 1.3.12.1 security | [archive/1.3.12.1-security](https://github.com/Xaenchan/Userscript_OphelAtlas_Fork/tree/archive/1.3.12.1-security) | Exact first security-modified script; historical comparison only |
| **1.3.12.2** | [main](https://github.com/Xaenchan/Userscript_OphelAtlas_Fork/tree/main) | **Recommended current fork**, security, optimizations, UI, features and themes |

The two archived snapshots preserve their original 1.3.12 script metadata. The security snapshot is labeled 1.3.12.1 in the repository to identify its stage. An earlier main commit also used 1.3.12.1 for the full fork before this version numbering was clarified. Its contents and commit history are retained. The archived scripts should not be installed as maintained variants, in particular because they retain upstream update URLs.

See [VERSIONS.md](VERSIONS.md) for precise comparisons, provenance and release notes. The root generated script is the only maintained installation path. The source additions, builder and test suite remain alongside it.

## Install and update

1. Export important local data from your existing installation. Treat backups as private. Disable other Ophel copies before enabling this one to avoid duplicate observers, competing shortcuts and duplicate actions.
2. Open the install link with ScriptCat enabled. Verify the name ends in **[Xaenchan]** and the version is **1.3.12.2**. The different name can give the fork separate userscript storage. Use Ophel's import controls for the data you need.
3. Reload a supported chat. Use the line icon in the Outline toolbar to set the user and AI line counts. Open Customization to select a theme.
4. Both update URLs point to the installable script on this repository's main branch. If you prefer to review every change, disable automatic updates for this script in your manager and compare commits before updating. There is no automatic upstream merge.

## Outline controls

| Control | Behavior |
| --- | --- |
| Left edge of a prompt | A 10 px hit area toggles children. The colored bar gets longer when expanded. Leaf prompts have a short, inactive bar. Clicking text still navigates. The old prompt chevron and numbered bubble are gone. |
| Line icon | User and AI each accept 1–6 lines, initially 2 and 1. This includes AI headings and code previews. Each role uses a fixed slot height so scrolling stays predictable. Short entries can leave part of the slot empty. |
| Favorites | A gold mark on the right identifies a favorite. The star appears on hover or keyboard focus when bookmarks are enabled. The ordinary copy and star actions overlay the row without permanently narrowing the text. |
| Clipboard | A tinted, monospace code row shows the language when available, a per-response index and a short first-line sample. Click the row to navigate or the always-visible clipboard to copy the entire mounted block, including whitespace. |
| Red × in AI Studio | Opens the native menu for the **whole turn**. Check the preview and confirmation before deleting. A control on an AI heading or code row refers to its entire response. Native confirmations can still follow. |
| Footer | Top, anchor, bottom and expand/collapse all share a shorter strip. Folding is available in Outline and respects bookmark mode. The former toolbar slot controls line counts. |

The header uses tighter spacing and smaller controls. Footer buttons are 24 px high with 13 px icons. Prompts use 12.5 px text, headings 12 px and code 11.5 px. Only persistent actions reserve right-side space. Export retains its command and loses its discovery shimmer, the discovery flag write and hover bounce.

### Site-specific behavior and failure cases

- The outline remains organized around prompts and headings. It does not create a summary for every plain-text answer. Code rows are additional leaves in the conversation outline on chatgpt.com and aistudio.google.com. Search, depth limits, collapsed parents and bookmark filtering affect their visibility.
- ChatGPT can supply source in a data-chatgpt-copy-code ancestor of a data-code-block or data-markdown-copy wrapper. Older assistant pre elements also work. Studio uses ms-code-block under a model turn. User content, editing areas and Studio thought chunks are skipped. The preview has a bounded text walk. Copy reads the current source, falling back to pre/code text. Clipboard failure triggers a temporary textarea copy attempt, then a failure message if needed.
- The script depends on mounted content. A virtualized or replaced block may require scrolling to the reply. A streaming block copies what is currently present. A preview is part of the outline and can be saved by upstream features such as favorites. The row preference stores only the two line counts.
- Studio provides its menu outside the turn in an Angular CDK overlay. The × appears once per represented turn with a unique, enabled options trigger and a turn ID. It indicates that the menu is available. Studio only reveals its actual actions when opened. Read-only menus can therefore show an × that leads to manual selection. No other site's delete action is inferred.
- The handler requires the same connected turn, its expanded trigger, a newly opened, visible menu matched to the trigger ID when provided, and exactly one enabled visible removal action. It recognizes explicit English and German labels. It rechecks the target after confirmation. Missing labels, ambiguous actions and unrecognized translations leave the user in control. No position, analytics identifier, private deletion endpoint or bulk operation is used. The supplied menu capture contained no readable item labels. Test on a disposable turn before relying on this feature.

### Themes

The dark group comes first. Twelve upstream dark presets remain and ten new palettes follow Classic Dark in the picker.

| Accent | Added themes |
| --- | --- |
| Orange | Ember, Copper, Tangerine, Amber, Apricot |
| Raspberry and red | Raspberry, Mulberry, Cherry |
| Green | Pine, Matcha |

The four light preset IDs are `google-gradient`, `nordic`, `mono-pro` and `porcelain`. Unicorn and the other seven excluded light presets are filtered from the stock picker. Unknown stock IDs fall back through the upstream preset lookup. Custom themes remain available. The additions derive from Classic Dark to inherit CSS variables that upstream adds. They use distinct panel, input, hover and code surfaces with light neutral text. The offline checks require at least 4.5:1 for the tested foreground and surface pairs. They do not measure rendered text over every translucent highlight or third-party style.

## Permissions and changes from the original

The baseline is the byte-for-byte **original uploaded userscript** at [the original commit](https://github.com/Xaenchan/Userscript_OphelAtlas_Fork/commit/451833c436175260b1a0439d932eeebb463dd51b). Its SHA-256 is `35b617b5d8499ad0af6fb2e7972848a1fd8f650ef4864719c2ab575af8b726d1`. The previous hardened ZIP was used for comparison only in the build. Its exact script is now also preserved on the security archive branch. Every build starts with the original. The build preserves unrelated bundled text, author, namespace, license, localization and comments. The name, project links, support, update target and version identify the fork. The descriptions omit discontinued WebDAV claims.

| Original behavior | Fork change and reason |
| --- | --- |
| HTTP and HTTPS on every site | 26 HTTPS match patterns cover the built-in adapters and aliases listed in build.py. Document-start and noframes are retained. External custom domains no longer get automatic injection. |
| Wildcard connect and six privileged request call sites | Only googleusercontent.com and its subdomains pass the initial URL check. One wrapper serves the remaining three call sites. It requires HTTPS GET without credentials in the URL, a non-default port or a request body. It requests anonymous mode, supplies a timeout and discards caller-provided headers and cookie options. Fixed Gemini origin and referrer headers apply only on Gemini. Some authenticated images and external fetches can fail. |
| GM_cookie and Claude session key switching | Removed the grant, key management interface, key persistence and backup handling. The runtime exposes disabled results and an empty hydrated store so startup can finish. Sign in through the site normally. |
| GM_getTab, GM_getTabs, GM_saveTab | These read the current tab's script data, inspect other tabs' backup claims and publish or renew the active worker's claim. They coordinated WebDAV to avoid duplicate uploads. Removing the backup transport, scheduler and heartbeat together makes all three unnecessary. Cross-tab value listeners for settings are independent. |
| WebDAV backups | The settings tab and worker are disabled. The module retains a no-op startup and explicit failure responses for older callers. Local import and export use separate paths. Existing stored data is not erased. |
| Remote SitePack registry | Automatic checks and the manual download bar are disabled, and the registry transport rejects requests. Built-in configuration stays available. This does not purge previously imported or cached settings. |
| Assistant Mermaid fallback | The runner and vendor resources, loader records, enable switch and feature gate are removed or disabled together. Removing metadata alone breaks asset validation. Site-native rendering is unaffected. |

Compared with the earlier hardened ZIP, this also removes the dormant scheduler and Claude key store, limits forwarded request options, removes stale asset registrations and sends updates to this fork. It preserves the same reduced match list and grants.

**Trust boundary.** The script still has access to conversations on matched hosts. The 13 retained grants cover storage and listeners, styles and resources, manager information, notifications, focus, unsafeWindow and the restricted request path. Native fetch, page integration, site theme cookies and the browser's own network behavior remain possible. The URL check is for the initial privileged request. Redirect enforcement and anonymous mode depend on the manager. Eight upstream require directives and 31 resources remain. Some dependencies are version-pinned without an integrity hash. Review all remote code and future changes before trusting an update.

## Performance and compatibility notes

| Source of work | Change | Trade-off |
| --- | --- | --- |
| Startup per tab | Narrow match list, no WebDAV worker, no remote registry startup fetch and no extra Mermaid bundles | Disabled features above |
| Panel restoration | Observe direct child changes on the document, html and current container. Rebind on replacement. Drop the whole-document subtree watch and recurring two-second poll for this task. | Keep upstream short startup retries and cleanup on teardown |
| Repeated outline refresh | Compare the content key before capturing expansion state. Use the existing flat node count in the subscriber. Include code identity, level and turn capability in change detection. | Still update live element references when the tree is unchanged |
| Hidden documents | Skip selected conversation polling, Zen shadow injection, usage counter mounting, composer geometry and generating-indicator checks. Rebind a detached composer observer on a visible tick. | These indicators can wait until the next visible tick. Existing intervals still wake. Queue dispatch and generation handling keep their own logic. |
| Code rows | Merge DOM-ordered anchors with mounted blocks, skip the extra anchor pass for ChatGPT without blocks and read full source on demand for copying | Extra selector and preview work on supported chats, especially code-heavy ones |
| Layout | Virtualization and CSS share an 8 px inset plus 16 px per line, with upstream row spacing outside it | Changing the font or vertical padding requires checking both calculations |

In an instrumented synthetic test with 15 prompt/reply pairs per site, 20 unchanged refreshes copied 600 node states per site in the original, zero in this build. Adding a heading triggered capture again for the 60 ChatGPT or 45 Studio nodes then present. This measures expansion-state copying only. It does not establish a percentage improvement in total CPU time, memory use or startup speed. For r3dfox compare the same chat and settings in separate clean runs, including idle foreground, a streaming reply, a hidden tab and a route change. Keep the two installations mutually exclusive.

## Maintenance and upstream updates

- [build.py](build.py) performs counted edits and section replacements against the original distribution. It checks the input digest first. Its four sections cover metadata, restricted integrations, outline and theme hooks, then lifecycle and performance. A missing anchor should stop the build.
- [src/fork.js](src/fork.js) is inserted inside the upstream strict-mode closure. It uses the original React binding, translations, toast and icon components. Check those bindings after every upstream minifier change. The adapter compatibility version remains 1.3.12 because the registry requires three numeric components. About and ScriptCat display the four-part fork version.
- [src/sidebar.css](src/sidebar.css) is appended to the panel stylesheet inside the shadow root. Keep it safe for insertion into a JavaScript template literal. Check selector specificity against the pinned stylesheet and user CSS. Keep row heights, indentation and action offsets in sync.
- The only additional manager preference is `xaenchan.outlineRows.v1` with integer fields `user` and `ai`. Invalid fields fall back independently. Listeners detach on unmount. Upstream local backup may omit this separate preference.
- [tests/check.cjs](tests/check.cjs) uses Node's built-ins and synthetic elements. It checks the distribution, grants, request restrictions, row sizes, palettes, code order, whitespace and deletion safeguards.

### Reproduce this distribution

From a clone with full history, use Python 3.9+ and Node 18+. The first command extracts raw Git bytes without shell newline conversion. These commands work in PowerShell or a POSIX shell.

```sh
python -c "import pathlib,subprocess; pathlib.Path('../ophel-original.js').write_bytes(subprocess.check_output(['git','show','451833c436175260b1a0439d932eeebb463dd51b:Ophel-Atlas.user.js']))"
python build.py ../ophel-original.js
node --check Ophel-Atlas.user.js
node tests/check.cjs
git diff --exit-code -- Ophel-Atlas.user.js
```

### Port a new upstream version

1. Obtain the clean release and record it separately in history. Compare it with the previous clean release before touching the fork. Review license, grants, matches, remote scripts, integrity pins, resource names, site adapters, persisted settings and backup paths.
2. Update the digest, release references, internal compatibility version and fork version together. Resolve splices by their surrounding behavior. Never bypass failed anchors or run the builder on an already patched script. Recheck the code tree, bookmark restore, search, keyboard navigation, disabled modules and asset validation.
3. Rebuild, run checks, inspect the diff and compare the retained resources with the intended upstream release. The integration checks for this release also booted React and the upstream adapters against synthetic ChatGPT and Studio documents with mocked manager APIs. They exercised copying, independent limits, folding, host removal and a labeled Studio menu. These simulated checks are separate from the checked-in offline suite.
4. In ScriptCat, test a narrow panel and several zoom levels, changing both line limits mid-scroll, favorite stars, a code-only answer, multiple blocks, language labels, streaming, route changes, an unknown menu and a canceled deletion. Test a real deletion only on a disposable turn. Verify export, light and dark selection, hidden/resumed tabs and an unrelated site. The initial release has no live r3dfox or signed-in site validation.
5. Commit the generated script, readable changes, tests and updated maintenance notes together. Keep the install path stable. Do not commit chat captures, credentials, private exports or local browser profiles.
