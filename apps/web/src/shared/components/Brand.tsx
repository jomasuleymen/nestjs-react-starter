export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5 text-[1.375rem] font-bold tracking-tight">
      <svg
        viewBox="0 0 36 36"
        aria-hidden="true"
        className="size-9 shrink-0 text-primary"
        fill="currentColor"
      >
        <path d="M1 29 15 5h7L8 29zm11 0 11-19 4 7-7 12zm12 0 5-9 5 9z" />
        <circle cx="6" cy="9" r="4" opacity="0.65" />
      </svg>
      {!compact && 'Starter'}
    </span>
  );
}
