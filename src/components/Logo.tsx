// The Bookwell mark: a calendar page with a check, in the brand colour.
// Decorative, since the name next to it says what it is.
export function LogoMark({ className = "size-8" }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 32 32" className={className}>
      <rect width="32" height="32" rx="9" className="fill-brand" />
      <rect x="8" y="9" width="16" height="15" rx="3" fill="none" strokeWidth="2" className="stroke-on-brand" />
      <path d="M12 7v4M20 7v4" strokeWidth="2" strokeLinecap="round" className="stroke-on-brand" />
      <path d="m12.5 17.5 2.5 2.5 4.5-5" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="stroke-on-brand" />
    </svg>
  );
}
