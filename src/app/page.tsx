import Link from "next/link";
import { PlusIcon } from "@/components/icons";
import { Demo } from "@/components/landing/demo";
import { HeroTicket } from "@/components/landing/hero-ticket";
import { Lifetimes } from "@/components/landing/lifetimes";
import { Steps } from "@/components/landing/steps";
import { TicketBack } from "@/components/landing/ticket-back";
import { SiteFooter } from "@/components/site-footer";
import { routes } from "@/lib/routes";

const QUESTIONS = [
  {
    question: "Does the other person need an account?",
    answer: "No. They open the link, see the file name and size, and download it.",
  },
  {
    question: "Can I stop a link before its time is up?",
    answer:
      "Yes. Press Turn off next to the link. It stops working straight away, and your other links carry on.",
  },
  {
    question: "What if they’ve already downloaded it?",
    answer:
      "They keep their copy. An expired link stops new downloads, but it can’t take back a file someone already has.",
  },
  {
    question: "What happens to my file when the link expires?",
    answer:
      "Nothing. It stays on your files page until you delete it, and you can make a new link for it any time.",
  },
];

export default function Home() {
  return (
    <>
      <main id="main">
        <section className="hero">
          <div className="wrap">
            <h1 className="hero-title">
              <strong>Share a file.</strong> The link takes itself down after an hour, a day or a
              week.
            </h1>
            <div className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-3">
              <Link href={routes.signUp} className="btn btn-ink">
                Share a file
              </Link>
              <a href="#try-it" className="text-link">
                Try an example
              </a>
            </div>
          </div>
          <HeroTicket />
        </section>

        <section
          id="try-it"
          aria-labelledby="try-it-title"
          className="torn band bg-slate text-sheet [--band:var(--color-slate)]"
        >
          <div className="wrap">
            <h2 id="try-it-title" className="title">
              Wind the clock forward.
            </h2>
            <p className="mt-4 mb-12 max-w-[46ch] text-lg text-paper">
              Choose how long the link lasts, then move the time and watch what happens to it.
            </p>
            <Demo />
          </div>
        </section>

        <section
          aria-labelledby="steps-title"
          className="torn band bg-paper [--band:var(--color-paper)]"
        >
          <div className="wrap">
            <h2 id="steps-title" className="title max-w-[16ch]">
              From your laptop to their phone.
            </h2>
            <Steps />
          </div>
        </section>

        <section
          aria-labelledby="lifetimes-title"
          className="torn band bg-sky [--band:var(--color-sky)]"
        >
          <div className="wrap">
            <h2 id="lifetimes-title" className="title">
              How long do they need?
            </h2>
            <Lifetimes />
          </div>
        </section>

        <section
          aria-labelledby="rules-title"
          className="torn band bg-paper [--band:var(--color-paper)]"
        >
          <div className="wrap grid items-center gap-x-16 gap-y-12 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
            <div>
              <h2 id="rules-title" className="title">
                It’s all on the back of the ticket.
              </h2>
              <p className="mt-5 max-w-[38ch] text-lg text-ink-soft">
                What a link can do, what it can’t, and how much room you get.
              </p>
            </div>
            <TicketBack />
          </div>
        </section>

        <section aria-labelledby="questions-title" className="wrap pb-28 sm:pb-36">
          <h2 id="questions-title" className="title">
            Good to know
          </h2>
          <div className="mt-8 border-b-2 border-ink">
            {QUESTIONS.map(({ question, answer }) => (
              <details key={question} className="question" name="questions">
                <summary>
                  {question}
                  <PlusIcon />
                </summary>
                <p>{answer}</p>
              </details>
            ))}
          </div>
        </section>

        <section
          aria-labelledby="start-title"
          className="torn band bg-ink text-sheet [--band:var(--color-ink)]"
        >
          <div className="wrap flex flex-wrap items-end justify-between gap-x-12 gap-y-8">
            <div>
              <h2 id="start-title" className="title">
                Got a file to send?
              </h2>
              <p className="mt-4 max-w-[40ch] text-lg text-paper-deep">
                Sign up with your email, Google or Apple. Then add a file and make your first
                link.
              </p>
            </div>
            <Link href={routes.signUp} className="btn btn-amber">
              Create an account
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
