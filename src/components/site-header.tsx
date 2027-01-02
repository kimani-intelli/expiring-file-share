import { AccountControls } from "./account-controls";
import { Brand } from "./brand";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 bg-paper">
      <nav aria-label="Main" className="wrap flex h-18 items-center justify-between gap-4">
        <Brand />
        <div className="flex min-h-11 items-center gap-5">
          <AccountControls />
        </div>
      </nav>
    </header>
  );
}
