import type { ReactNode } from "react";
import { FileSheet } from "./file-sheet";
import { Ticket } from "./ticket";

/** The layout that the sign-in and sign-up pages share. */
export function EntryPage({ children }: { children: ReactNode }) {
  return (
    <main id="main" className="entry">
      <div className="grid justify-items-center px-5 py-10 lg:content-center">{children}</div>
      <div aria-hidden="true" className="entry-art">
        <FileSheet kind="image" className="entry-sheet" />
        <Ticket
          stubs={7}
          left={7}
          labels
          bodyClassName="grid w-[38%] shrink-0 place-items-center text-4xl font-extrabold tracking-tight"
        >
          7 days
        </Ticket>
      </div>
    </main>
  );
}
