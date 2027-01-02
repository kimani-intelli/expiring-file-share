import { DarkHeader } from "@/components/dark-header";
import { BrokenLinkField } from "@/components/field/file-field";

export function LinkGone({
  title = "This link isn’t available.",
  children = "It may have expired or been turned off. Ask the person who sent it for a new one.",
}: {
  title?: string;
  children?: string;
}) {
  return (
    <div className="gone starts-dark">
      <DarkHeader />
      <BrokenLinkField className="gone-field" />
      <div className="wrap">
        <h1 className="title">{title}</h1>
        <p className="mx-auto mt-4 max-w-[40ch] text-lg text-ivory-soft">
          {children}
        </p>
      </div>
    </div>
  );
}
