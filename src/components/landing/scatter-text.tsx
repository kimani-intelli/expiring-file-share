import type { CSSProperties } from "react";

/**
 * Text that comes apart as its chapter scrolls away. Each letter leaves at its
 * own moment, set by --away on the chapter. Readers get the plain sentence.
 */
export function ScatterText({ children, by = "letter" }: { children: string; by?: "letter" | "word" }) {
  let index = 0;
  return (
    <>
      <span className="sr-only">{children}</span>
      <span aria-hidden="true">
        {children.split(" ").map((word, place) => (
          <span key={place}>
            <span className="inline-block whitespace-nowrap">
              {by === "word" ? (
                <span className="scatter" style={getPath(index++)}>
                  {word}
                </span>
              ) : (
                [...word].map((letter, spot) => (
                  <span key={spot} className="scatter" style={getPath(index++)}>
                    {letter}
                  </span>
                ))
              )}
            </span>{" "}
          </span>
        ))}
      </span>
    </>
  );
}

/** Varied but fixed for each piece, so the server and browser agree. */
function getPath(index: number): CSSProperties {
  const vary = (step: number) => ((index * step + 3) % 19) / 18;
  return {
    "--late": vary(7).toFixed(2),
    "--x": `${(0.15 + vary(5) * 1.5).toFixed(2)}em`,
    "--y": `${(-0.9 + vary(11) * 1.3).toFixed(2)}em`,
    "--turn": `${Math.round(-38 + vary(13) * 76)}deg`,
  } as CSSProperties;
}
