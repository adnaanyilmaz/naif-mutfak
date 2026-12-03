/** Five stars, filled to the nearest half; decorative (callers give the value in text). */
export function Stars({ value, className = '' }: { value: number; className?: string }) {
  const rounded = Math.round(value * 2) / 2;
  return (
    <span aria-hidden className={`inline-flex text-terracotta ${className}`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <span key={i} className="relative inline-block w-[1em]">
          <span className="text-hairline">★</span>
          {rounded >= i - 0.5 && (
            <span className="absolute inset-y-0 start-0 overflow-hidden" style={{ width: rounded >= i ? '100%' : '50%' }}>
              ★
            </span>
          )}
        </span>
      ))}
    </span>
  );
}
