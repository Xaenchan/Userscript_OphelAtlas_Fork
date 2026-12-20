# Ophel Atlas 1.3.12.1 — first security revision (historical snapshot)

This branch preserves the exact first modified script distributed as
`Ophel-Atlas-1.3.12-hardened.zip`. Its archival version label is 1.3.12.1.
The original file metadata still reports 1.3.12 and points to the upstream
update server. It is intentionally unchanged so that future maintainers can
compare the two modification stages.

**For historical comparison only.** Use the [current fork](https://github.com/Xaenchan/Userscript_OphelAtlas_Fork) for installation.
An automatic update of this historical script could replace its restrictions
with upstream code. Later fixes to startup and hardening are also absent.

- [Unmodified upstream 1.3.12](https://github.com/Xaenchan/Userscript_OphelAtlas_Fork/tree/upstream/1.3.12)
- [Security-stage diff from upstream](https://github.com/Xaenchan/Userscript_OphelAtlas_Fork/compare/upstream/1.3.12...archive/1.3.12.1-security)

Original security revision restricted the match and connect scopes, removed
the cookie and three tab-coordination grants, blocked WebDAV and remote
SitePack transport, disabled Claude session key handling and Mermaid fallback,
and wrapped privileged image requests. It kept the upstream interface and most
of its background work. The maintained fork reapplies and improves these edits
directly from the original upload.

SHA-256 of `Ophel-Atlas.user.js`:
`adbff0fb2e684f9ba3c86ad7baf9ba3e0eff357c547e20d78038515faa5cd81d`.

Upstream license: GPL-3.0-only.
