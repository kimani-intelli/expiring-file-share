import type { ReactNode } from "react";
import { FileField } from "./field/file-field";

/** The layout that the sign-in and sign-up pages share. */
export function EntryPage({ children }: { children: ReactNode }) {
  return (
    <main id="main" className="entry">
      <div className="grid justify-items-center px-5 py-10 lg:content-center">{children}</div>
      <div className="entry-art">
        <FileField shows="page" />
      </div>
    </main>
  );
}
