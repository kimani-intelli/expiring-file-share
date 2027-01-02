"use client";

import { useCallback, useRef, useState } from "react";
import { useOnceInView } from "./use-in-view";

const TERMS = [
  ["One link, one file", "It never shows anything else you’ve uploaded."],
  ["Nobody has to sign up", "Only you need an account. The other person just opens the link."],
  ["Private until you share", "Only you can see your files. There’s no public page or search."],
  ["Gone means gone", "An expired link and one you turned off look the same to a visitor."],
  ["Up to 50 MB a file", "You get 500 MB in total. Delete a file to get its space back."],
  ["Everyday files only", "PDF, Word, Excel, PowerPoint, images, text, CSV and ZIP."],
];

/** The rules, printed on the back. The ticket turns over when you reach it. */
export function TicketBack() {
  const ref = useRef<HTMLDivElement>(null);
  const [isTurned, setIsTurned] = useState(false);
  const turn = useCallback(() => setIsTurned(true), []);
  useOnceInView(ref, turn, 0.25);

  return (
    <div ref={ref} className="turn" data-turned={isTurned}>
      <div className="turn-card">
        <div className="turn-front" aria-hidden="true">
          <span>24 hours</span>
        </div>
        <dl className="turn-back">
          {TERMS.map(([term, detail]) => (
            <div key={term}>
              <dt className="text-lg font-extrabold tracking-[-0.02em]">{term}</dt>
              <dd className="mt-0.5">{detail}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}
