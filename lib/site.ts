// Single source for the public site URL. The PM sets NEXT_PUBLIC_SITE_URL on
// Netlify and in .env.local; every surface that prints or encodes the URL reads
// it from here, so adding a custom domain later needs no code change. Falls back
// to the live URL so nothing breaks if the env var is unset (NEXT_PUBLIC_* is
// build-time inlined, so changing it requires a redeploy — see CLAUDE.md §8.10).
//
// The Netlify site was renamed from r-khiong-rsvp to r-khiong-esili. Netlify does
// not redirect a renamed site's old URL (it returns Page not found), so no
// surface may print or encode the old host. See docs/decision-log.md.
const raw = process.env.NEXT_PUBLIC_SITE_URL ?? "https://r-khiong-esili.netlify.app";

export const SITE_URL = raw;
export const SITE_HOST = raw.replace(/^https?:\/\//, "");
