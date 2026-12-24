// Which face of the site to show. The full site everywhere since the launch (2026-12-25); lavanyaaa.com showed the
// "coming soon" home until then. Add ?soon to any address to see that one.
export const SOON = new URLSearchParams(location.search).has('soon')
