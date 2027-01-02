export default function FilesLoading() {
  return (
    <main id="main" className="wrap max-w-5xl pt-8 pb-24 sm:pt-12">
      <h1 className="title">My files</h1>
      <p role="status" className="sr-only">
        Loading your files
      </p>
      <div aria-hidden="true" className="mt-8 space-y-4">
        <div className="waiting mb-10 h-34" />
        <div className="waiting h-36" />
        <div className="waiting h-36" />
      </div>
    </main>
  );
}
