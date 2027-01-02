import type { CSSProperties } from "react";

/**
 * A ruler of the time a link has left. It is only a picture, so always write the
 * time next to it. With `focus`, marks near that one stand taller.
 */
export function TimeScale({
  shareLeft,
  marks = 60,
  focus,
  className = "",
}: {
  shareLeft: number;
  marks?: number;
  focus?: number;
  className?: string;
}) {
  const left = Math.ceil(shareLeft * marks);
  return (
    <div aria-hidden="true" className={`scale ${className}`}>
      {Array.from({ length: marks }, (_, index) => (
        <span
          key={index}
          data-left={index < left}
          data-major={index % 10 === 0}
          style={
            {
              "--order": index / marks,
              "--lift": focus === undefined ? 0 : getLift(index, focus).toFixed(3),
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}

function getLift(index: number, focus: number): number {
  const distance = (index + 0.5 - focus) / 7;
  return Math.exp(-distance * distance);
}
