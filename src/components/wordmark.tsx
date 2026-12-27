/** Text version of the TheGYMStore logo: THE / red G + YM / STORE. */
export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span
      className={`inline-flex flex-col items-center font-black italic uppercase leading-none tracking-tight ${className}`}
      aria-label="The Gym Store"
    >
      <span className="text-[0.55em] tracking-[0.2em]">The</span>
      <span className="text-[1.5em]">
        <span className="text-[var(--brand)]">G</span>ym
      </span>
      <span className="text-[0.5em] tracking-[0.3em]">Store</span>
    </span>
  );
}
