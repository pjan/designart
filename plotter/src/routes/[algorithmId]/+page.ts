// Dynamic route — served via the SPA fallback (index.html).
// We opt out of the layout's prerender = true here; the client-side
// router handles /[algorithmId] paths.
// In Phase 7, add entries() + remove this override if static shells are wanted.
export const prerender = false;
