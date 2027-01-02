import type { ReactNode } from "react";
import { DarkHeader } from "./dark-header";
import { MorphingField } from "./field/morphing-field";

/** The layout that the sign-in and sign-up pages share. */
export function EntryPage({ children }: { children: ReactNode }) {
  return (
    <main id="main" className="entry on-dark starts-dark">
      <DarkHeader />
      <MorphingField className="entry-field" />
      <div className="wrap">
        <div className="entry-form">{children}</div>
      </div>
    </main>
  );
}

/** Clerk draws its own forms, so it needs the dark colors as plain values. */
export const darkAppearance = {
  variables: {
    colorPrimary: "#f4ecdd",
    colorPrimaryForeground: "#151412",
    colorForeground: "#f4ecdd",
    colorMutedForeground: "#b8af9f",
    colorNeutral: "#f4ecdd",
    colorBackground: "#1f1d1a",
    colorInput: "#151412",
    colorInputForeground: "#f4ecdd",
    colorDanger: "#ef8a66",
    colorRing: "#e97d53",
  },
};
