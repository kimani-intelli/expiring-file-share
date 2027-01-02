import { getFall } from "@/components/ticket";

export function LinkGone() {
  return (
    <div className="mx-auto max-w-xl text-center">
      <div aria-hidden="true" className="flex justify-center gap-2">
        {[-14, 5, 22].map((turn, index) => (
          <span
            key={turn}
            className="stub loose-stub !flex-none"
            style={{ ...getFall(index), rotate: `${turn}deg`, animationDelay: `${index * 110}ms` }}
          />
        ))}
      </div>
      <h1 className="title mt-12">This link isn’t available.</h1>
      <p className="mx-auto mt-4 max-w-[40ch] text-lg">
        It may have expired or been turned off. Ask the person who sent it for a new one.
      </p>
    </div>
  );
}
