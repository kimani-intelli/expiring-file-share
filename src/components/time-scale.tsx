import type { CSSProperties } from "react";

export const SCALE_TICKS = 60;

/**
 * A ruler of the time a link has left. It is only a picture, so always write the
 * time next to it. With `focus`, ticks near that point stand taller.
 */
export function TimeScale({
  shareLeft,
  focus,
  className = "",
}: {
  shareLeft: number;
  focus?: number;
  className?: string;
}) {
  const left = Math.ceil(shareLeft * SCALE_TICKS);
  return (
    <div aria-hidden="true" className={`scale ${className}`}>
      {Array.from({ length: SCALE_TICKS }, (_, index) => (
        <span
          key={index}
          data-left={index < left}
          data-major={index % 5 === 0}
          style={
            {
              "--order": index,
              "--lift": focus === undefined ? 0 : getLift(index, focus).toFixed(3),
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}

function getLift(index: number, focus: number): number {
  const distance = (index + 0.5 - focus) / 4;
  return Math.exp(-distance * distance);
}
