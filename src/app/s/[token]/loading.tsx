export default function SharedFileLoading() {
  return (
    <main id="main" className="wrap shared">
      <p role="status" className="sr-only">
        Checking this link
      </p>
      <div aria-hidden="true" className="waiting mx-auto h-72 w-full max-w-[44rem]" />
    </main>
  );
}
