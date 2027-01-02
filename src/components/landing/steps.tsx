"use client";

import { useEffect, useRef, useState } from "react";
import { FileSheet } from "@/components/file-sheet";
import { Ticket } from "@/components/ticket";

const STEPS = [
  {
    title: "Add your file",
    text: "Drop it on your files page. It stays private until you make a link for it.",
  },
  {
    title: "Pick how long the link lasts",
    text: "An hour, a day or a week. Every link has an end, so you can’t forget one.",
  },
  {
    title: "Send it any way you like",
    text: "Paste the link in a chat or an email. They open it and download. They don’t sign up.",
  },
  {
    title: "The link stops working",
    text: "Time runs out, or you turn it off yourself. Your file is still there for next time.",
  },
];

const STUBS = 8;

/** One scene that changes as the steps scroll past it. */
export function Steps() {
  const listRef = useRef<HTMLOListElement>(null);
  const [step, setStep] = useState(0);

  useEffect(() => {
    const items = [...(listRef.current?.children ?? [])];
    // The current step is the one crossing a line across the lower middle.
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setStep(items.indexOf(entry.target));
        }
      },
      { rootMargin: "-62% 0px -37% 0px" },
    );
    items.forEach((item) => observer.observe(item));
    return () => observer.disconnect();
  }, []);

  return (
    <div className="steps">
      <div className="scene-frame">
        <div className="scene" data-step={step} aria-hidden="true">
          <div className="scene-tray" />
          <FileSheet kind="image" className="scene-file" />
          <div className="scene-bubble">
            <span className="scene-line" />
            <span className="scene-line scene-line-short" />
          </div>
          <div className="scene-ticket">
            <Ticket
              stubs={STUBS}
              left={step === 3 ? 0 : STUBS}
              className="h-full"
              bodyClassName="grid w-[30%] place-items-center text-[clamp(0.8rem,2vw,1.1rem)] font-extrabold"
            >
              {step === 3 ? "Expired" : "24 hours"}
            </Ticket>
          </div>
        </div>
      </div>
      <ol ref={listRef} className="steps-list">
        {STEPS.map(({ title, text }, index) => (
          <li key={title} data-current={index === step}>
            <h3 className="text-[clamp(1.5rem,1.2rem+1.2vw,2.1rem)] leading-tight font-extrabold tracking-[-0.03em]">
              {title}
            </h3>
            <p className="mt-3 max-w-[34ch] text-lg">{text}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
