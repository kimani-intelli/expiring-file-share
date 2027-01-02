"use client";

export default function FilesError({ reset }: { reset: () => void }) {
  return (
    <main id="main" className="wrap max-w-5xl py-16">
      <h1 className="title">Your files didn’t load.</h1>
      <p className="mt-4 mb-8 max-w-[46ch] text-lg">
        They haven’t been deleted. We couldn’t reach them just now.
      </p>
      <button type="button" onClick={reset} className="btn btn-ink">
        Load them again
      </button>
    </main>
  );
}
