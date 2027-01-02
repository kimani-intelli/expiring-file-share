import type { CSSProperties, ReactNode } from "react";

/**
 * A paper ticket with one stub per slice of time. Stubs tear off from the right
 * as time passes. The stubs are a picture only, so always say the time in text.
 */
export function Ticket({
  stubs,
  left,
  children,
  labels = false,
  className = "",
  bodyClassName = "",
  style,
}: {
  stubs: number;
  left: number;
  children?: ReactNode;
  labels?: boolean;
  className?: string;
  bodyClassName?: string;
  style?: CSSProperties;
}) {
  return (
    <div className={`ticket ${className}`} style={style} data-narrow={stubs > 12}>
      {children && <div className={`ticket-body ${bodyClassName}`}>{children}</div>}
      <div className="ticket-stubs" aria-hidden="true">
        {Array.from({ length: stubs }, (_, index) => (
          <Stub key={index} index={index} gone={index >= left} wait={stubs - 1 - index}>
            {labels && index + 1}
          </Stub>
        ))}
      </div>
    </div>
  );
}

function Stub({
  index,
  gone,
  wait,
  children,
}: {
  index: number;
  gone: boolean;
  wait: number;
  children: ReactNode;
}) {
  return (
    <span className="stub" data-gone={gone} style={getFall(index, wait)}>
      {children && <span className="stub-label">{children}</span>}
    </span>
  );
}

/** Varied but fixed for each stub, so the server and browser draw the same one. */
export function getFall(index: number, wait = 0): CSSProperties {
  const vary = (step: number) => ((index * step) % 17) / 16;
  return {
    "--turn": `${Math.round(24 + vary(7) * 70)}deg`,
    "--drift": `${Math.round(-26 + vary(5) * 64)}px`,
    "--wait": `${Math.min(wait, 12) * 24}ms`,
  } as CSSProperties;
}
