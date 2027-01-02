import Link from "next/link";
import { PlusIcon } from "@/components/icons";
import { Demo } from "@/components/landing/demo";
import { ScatterText } from "@/components/landing/scatter-text";
import { Story } from "@/components/landing/story";
import { SiteFooter } from "@/components/site-footer";
import { routes } from "@/lib/routes";

const DETAILS = [
  ["One link, one file", "A link never shows anything else you’ve uploaded."],
  ["Private by default", "Only you can see a file until you make a link for it."],
  ["No account for them", "The other person opens the link and downloads. That’s all."],
  ["Checked every time", "The server checks the link on every visit, and again on download."],
  ["50 MB a file", "You get 500 MB in total. Delete a file to get its space back."],
  ["Everyday file types", "PDF, Word, Excel, PowerPoint, images, text, CSV and ZIP."],
];

const QUESTIONS = [
  {
    question: "Can I stop a link before its time is up?",
    answer:
      "Yes. Press Turn off next to the link. It stops working straight away, and your other links carry on.",
  },
  {
    question: "What if they’ve already downloaded the file?",
    answer:
      "They keep their copy. An expired link stops new downloads, but it can’t take back a file someone already has. For images, PDFs and text, turn on Self-destruct instead. They can look at the file but not download it, and it falls apart when the time is up.",
  },
  {
    question: "What happens to my file when the link expires?",
    answer:
      "Nothing. It stays on your files page until you delete it, and you can make a new link for it any time.",
  },
];

export default function Home() {
  return (
    // One element, so Next.js scrolls to the top of the page when it opens.
    <div>
      <main id="main">
        <Story>
          <div className="story-open">
            <div className="wrap">
              <h1 className="display">
                <Rise>Share a file.</Rise>
                <Rise>The link takes</Rise>
                <Rise>itself down.</Rise>
              </h1>
              <p className="story-lede rise-late">
                <ScatterText by="word">
                  Send a private file with a link that expires when you say, from a minute to a week.
                </ScatterText>
              </p>
              <div className="story-actions rise-late mt-9 flex flex-wrap items-center gap-x-7 gap-y-3">
                <Link href={routes.signUp} className="btn btn-ivory">
                  Share a file
                </Link>
                <a href="#try-it" className="text-link">
                  See how it works
                </a>
              </div>
            </div>
          </div>
          <Chapter
            title="Every link is a long random address."
            text="It can’t be guessed, and it opens one file. Nothing else you’ve uploaded is behind it."
          />
          <Chapter
            title="You decide how long it lasts."
            text="An hour, a day, a week, or a time you set yourself. The countdown starts when you make the link, and you can turn it off sooner."
          />
          <Chapter
            title="Then there’s nothing to find."
            text="Anyone who opens it later gets a short message, and no details about the file. You still have your copy."
          />
        </Story>

        <section id="try-it" aria-labelledby="try-it-title" className="after-dawn wrap section">
          <h2 id="try-it-title" className="title">
            Move time and watch the link go.
          </h2>
          <Demo />
        </section>

        <section aria-labelledby="details-title" className="wrap section pt-0">
          <h2 id="details-title" className="title max-w-[18ch]">
            Small on purpose. Careful with your files.
          </h2>
          <dl className="details">
            {DETAILS.map(([term, detail]) => (
              <div key={term}>
                <dt className="text-lg font-semibold tracking-[-0.015em]">{term}</dt>
                <dd className="mt-1.5 max-w-[36ch] text-ink-soft">{detail}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section
          aria-labelledby="questions-title"
          className="wrap section grid gap-x-16 gap-y-8 pt-0 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.7fr)]"
        >
          <h2 id="questions-title" className="title">
            Questions
          </h2>
          <div className="border-b border-line">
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

        <section aria-labelledby="start-title" className="wrap pb-10">
          <div className="panel on-dark flex flex-wrap items-end justify-between gap-x-12 gap-y-9 pt-28 sm:pt-44">
            <h2 id="start-title" className="display max-w-[12ch]">
              Send your first file.
            </h2>
            <Link href={routes.signUp} className="btn btn-ivory">
              Create an account
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}

/** One line of the headline, lifted into place from behind an edge. */
function Rise({ children }: { children: string }) {
  return (
    <span className="rise">
      <span>
        <ScatterText>{children}</ScatterText>
      </span>
    </span>
  );
}

function Chapter({ title, text }: { title: string; text: string }) {
  return (
    <div className="story-chapter">
      <div className="story-words">
        <div className="wrap">
          <h2 className="title">
            <ScatterText>{title}</ScatterText>
          </h2>
          <p className="story-lede">
            <ScatterText by="word">{text}</ScatterText>
          </p>
        </div>
      </div>
    </div>
  );
}
