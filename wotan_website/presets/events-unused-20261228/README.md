# UNUSED PRESET — Events page (2026-12-28)

Status: **unused / not linked**. Saved by owner request after the `/events/`
page (commit `2507cd5`, 2026-12-28) was rejected and the old home restored.

- This folder is a preset only. Nothing in the site navigation or public
  pages links here, and the page carries `noindex,nofollow`.
- Content: the 6-card official events listing exactly as published, plus the
  excomm guard and current site-nav version reference.
- To reactivate: move `index.html` back to `wotan_website/events/index.html`,
  re-add an EVENTS item to `wotan_website/widgets/site-nav.js`, bump the
  `?v=` cache version, and remove the noindex/unused marker.
