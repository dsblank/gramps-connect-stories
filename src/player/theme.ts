// The player's look, as plain values a host can override (a host app
// passes its own theme's colors, so the story matches it). Its words are
// in strings.ts.

export interface PlayerColors {
  /** Page and strip background. */
  surface: string;
  text: string;
  muted: string;
  border: string;
  /** The pin, timeline dots and default shape color. */
  mark: string;
  /** The slide panel's solid color, fading in over the map. */
  panel: string;
}

/** Gramps Connect's own colors (--gc-surface, --gc-text, --gc-text-muted,
 * --gc-border, --gc-series-1), copied because this package is published
 * on its own and can't import the app's design/tokens.ts. The app's
 * storyColors test fails if they drift apart. The marks' blue clears 3:1
 * against both surfaces; muted text clears 4.5:1. */
export function defaultColors(dark: boolean): PlayerColors {
  return dark
    ? { surface: "#242424", text: "#c9c9c9", muted: "#a0a0a0", border: "#424242", mark: "#3987e5", panel: "rgb(20,20,20)" }
    : { surface: "#ffffff", text: "#000000", muted: "#59636e", border: "#ced4da", mark: "#2a78d6", panel: "rgb(255,255,255)" };
}

/** A map pin (round top, point at the bottom) in a 24x24 box with its tip
 * at (12, 24): the map marker and the current timeline dot share it, and
 * every use aligns that tip to the point it marks. */
export const PIN_PATH_D = "M12 0C7.03 0 3 4.03 3 9c0 6.25 9 15 9 15s9-8.75 9-15c0-4.97-4.03-9-9-9z";
