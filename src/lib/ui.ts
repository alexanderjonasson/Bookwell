// Shared Tailwind classes, so buttons, inputs and cards look the same
// everywhere. Colours come from the design tokens in globals.css, so the
// same classes work in light and dark mode. Every interactive element has a
// visible focus ring for keyboard users.

export const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-bg";

const buttonBase = `inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60 sm:px-4 ${focusRing}`;

export const buttonPrimary = `${buttonBase} bg-brand text-on-brand shadow-sm hover:bg-brand-hover`;

export const buttonSecondary = `${buttonBase} border border-line-strong bg-surface text-ink hover:bg-surface-2`;

export const buttonGhost = `${buttonBase} text-ink hover:bg-surface-2`;

export const buttonDanger = `${buttonBase} px-3 py-1.5 text-danger hover:bg-danger-soft`;

export const link = `rounded font-medium text-brand-ink underline-offset-4 hover:underline ${focusRing}`;

export const input = `w-full rounded-xl border border-line-strong bg-surface px-3.5 py-2.5 text-sm text-ink shadow-sm placeholder:text-muted ${focusRing}`;

export const label = "mb-1.5 block text-sm font-medium";

export const card = "rounded-2xl border border-line bg-surface p-6 shadow-sm";

export const mutedText = "text-muted";

export const errorText = "text-sm font-medium text-danger";

export const successText = "text-sm font-medium text-success";

// A small rounded label, for example a service's length
export const badge =
  "inline-flex items-center rounded-full bg-surface-2 px-2.5 py-0.5 text-xs font-medium text-muted";

// Section headings above cards and lists
export const eyebrow = "text-xs font-semibold uppercase tracking-wider text-brand-ink";
