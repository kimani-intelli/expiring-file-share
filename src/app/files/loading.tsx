export default function FilesLoading() {
  return (
    <main id="main" className="files-page on-dark starts-dark">
      <div className="wrap">
        <div className="files-top">
          <h1 className="display self-center">My files</h1>
        </div>
        <p role="status" className="sr-only">
          Loading your files
        </p>
      </div>
    </main>
  );
}
