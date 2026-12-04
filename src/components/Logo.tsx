// The Bookwell mark: a ribbon bookmark, the kind that keeps your place in an
// appointment book. Decorative, since the name next to it says what it is.
export function LogoMark({ className = "h-7 w-5" }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 28" className={className}>
      <path d="M2 0h16v27l-8-6-8 6Z" className="fill-brand" />
    </svg>
  );
}
