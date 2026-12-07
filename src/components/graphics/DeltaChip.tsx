/** Green "+N" chip that fades in 1.2s after `show` turns on (once the after-numbers have mostly landed). */
export function DeltaChip({ text, show = true }: { text: string; show?: boolean }) {
  return (
    <span
      aria-hidden={!show}
      className={`inline-flex items-center rounded-full bg-[#DCFCE7] px-2 py-0.5 text-xs font-bold tabular-nums text-[#15803D] transition-[opacity,transform] duration-500 ${
        show ? "translate-y-0 opacity-100 delay-[1200ms]" : "translate-y-1 opacity-0"
      }`}
    >
      {text}
    </span>
  );
}
