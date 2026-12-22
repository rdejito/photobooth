/**
 * Shared media-query strings used across the theme modules. Each already
 * carries its `@media` prefix so it can be used directly as an MUI `sx` key.
 *
 * Short landscape is the awkward case: a rotated phone is usually wider than
 * the 640px phone breakpoint, so a rule nested under `max-width: 640px` never
 * fires on it. `SHORT_LANDSCAPE` deliberately has no width cap so the same
 * compact layout applies to a 568x320, a 667x375 and an 844x390 phone.
 *
 * This is the one breakpoint system: express responsive steps with these
 * named queries instead of MUI's xs/sm/md responsive objects, so thresholds
 * cannot drift between the two. Add a named query here when a new step is
 * needed rather than reaching for a MUI breakpoint.
 */
export const PHONE = "@media (max-width: 640px)";
export const NARROW = "@media (max-width: 380px)";
export const TABLET = "@media (min-width: 641px) and (max-width: 1024px)";
/** Desktop widths above the tablet range: side-by-side layouts live here. */
export const DESKTOP = "@media (min-width: 1025px)";
export const PHONE_PORTRAIT =
  "@media (max-width: 640px) and (orientation: portrait)";
export const TINY_PORTRAIT =
  "@media (max-width: 360px) and (orientation: portrait)";
export const SHORT_LANDSCAPE =
  "@media (orientation: landscape) and (max-height: 500px)";

/** Phone-sized or short-landscape: the screens that need the compact chrome. */
export const COMPACT =
  "@media (max-width: 640px), (orientation: landscape) and (max-height: 500px)";

/** Wider than a phone: the complement of PHONE, for steps that only need that. */
export const ABOVE_PHONE = "@media (min-width: 641px)";

/**
 * Home tablet column range (641–850px): the hero stacks here instead of the
 * desktop two-column grid. The phone step itself is PHONE above — home and
 * booth now switch at the same 640px width.
 */
export const HOME_TABLET = "@media (min-width: 641px) and (max-width: 850px)";

/**
 * Home tiny phones (≤390px, the common small-phone CSS width). Deliberately
 * not NARROW (380px, booth): home type/artwork steps were tuned at 390px.
 */
export const HOME_TINY = "@media (max-width: 390px)";

/** Wide but short viewports (short desktop windows, large landscape phones). */
export const WIDE_SHORT = "@media (max-height: 720px) and (min-width: 851px)";

/** Very wide desktop step for the home hero. */
export const XL_WIDE = "@media (min-width: 1440px)";
