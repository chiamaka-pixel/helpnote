export const brandStatement = "Everything on your mind. One place to put it.";

export function BrandMark({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" className={className} width="28" height="28" viewBox="0 0 32 32" fill="none">
      <path d="M6 4h14l6 6v18H6V4Z M20 4v6h6 M11 14h10 M11 19h10 M11 24h5"
        stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

export function Wordmark() {
  return <span className="helpnote-wordmark">helpnote<span>.</span></span>;
}
