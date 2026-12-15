export const brandStatement = "Everything on your mind. One place to put it.";

export function BrandMark({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" className={className} width="28" height="28" viewBox="0 0 32 32" fill="none">
      <path d="M7 24V8h5v6h8V8h5v16h-5v-6h-8v6z" fill="currentColor" />
      <path d="M26 3v5m-2.5-2.5h5" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" />
    </svg>
  );
}

export function Wordmark() {
  return <span className="helpnote-wordmark">HelpNote</span>;
}
