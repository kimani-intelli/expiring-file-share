const DIGITS = "0123456789";

/** Two digits that roll to their next value, like a counter. */
export function RollingNumber({ value }: { value: number }) {
  return (
    <span aria-hidden="true" className="rolling">
      {[...String(value).padStart(2, "0")].map((digit, place) => (
        <span key={place} className="rolling-place">
          <span style={{ translate: `0 ${-Number(digit)}em` }}>
            {[...DIGITS].map((option) => (
              <span key={option}>{option}</span>
            ))}
          </span>
        </span>
      ))}
    </span>
  );
}
