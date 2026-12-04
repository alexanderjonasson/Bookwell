import type { CSSProperties } from "react";

// Shared Tailwind classes. Colours come from the tokens in globals.css, so
// they work in both themes.

export const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-bg";

const buttonBase = `inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md font-semibold transition-[color,background-color,border-color,scale] duration-150 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-60 ${focusRing}`;

// Colour and size are kept apart so two classes never set the same property
// on one element (px-3 and px-5, say), where the CSS order decides who wins.
const buttonColors = {
  primary: "bg-brand text-on-brand hover:bg-brand-hover",
  secondary: "border border-line-strong bg-surface text-ink hover:border-ink",
  ghost: "text-ink hover:bg-surface-2",
  danger: "text-danger hover:bg-danger-soft",
};

const buttonSizes = {
  sm: "px-3 py-1.5 text-sm",
  md: "px-4 py-2.5 text-sm",
  lg: "px-5 py-3 text-base",
};

export function button(color: keyof typeof buttonColors, size: keyof typeof buttonSizes = "md") {
  return `${buttonBase} ${buttonColors[color]} ${buttonSizes[size]}`;
}

export const buttonPrimary = button("primary");

export const buttonSecondary = button("secondary");

export const buttonGhost = button("ghost", "sm");

export const buttonDanger = button("danger", "sm");

export const link = `rounded-sm font-medium text-brand-ink underline decoration-brand-ink/30 underline-offset-4 hover:decoration-brand-ink ${focusRing}`;

export const input = `w-full rounded-md border border-line-strong bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-muted ${focusRing}`;

export const label = "mb-1.5 block text-sm font-medium";

// A bordered panel for forms and lists. No shadow: the border is enough.
export const card = "rounded-lg border border-line bg-surface p-6";

export const mutedText = "text-muted";

export const errorText = "text-sm font-medium text-danger";

export const successText = "text-sm font-medium text-success";

// The position in a list, read by the .rise animation in globals.css
export const stagger = (i: number): CSSProperties & Record<"--i", number> => ({ "--i": i });

// Small facts next to a name, like a service's length
export const meta = "text-sm text-muted tabular-nums";
