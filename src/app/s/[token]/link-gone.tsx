import { FileField } from "@/components/field/file-field";

export function LinkGone() {
  return (
    <div className="gone">
      <FileField shows="dust" />
      <div className="wrap relative text-center">
        <h1 className="title">This link isn’t available.</h1>
        <p className="mx-auto mt-4 max-w-[40ch] text-lg text-ivory-soft">
          It may have expired or been turned off. Ask the person who sent it for a new one.
        </p>
      </div>
    </div>
  );
}
