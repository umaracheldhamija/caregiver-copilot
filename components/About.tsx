import Link from "next/link";

// Why the app is called Mandos. Same words as the "Why Mandos" section in the README.

// The line that ties the name to the project. Uma approves this wording.
export const MANDOS_LINE =
  "Mandos keeps safe custody of one person’s story, night by night and check-in by check-in, and puts it in the family’s hands so they can act on it together.";

export default function About() {
  return (
    <div className="privacy">
      <header className="patterns-header">
        <h1 className="display">About Mandos</h1>
      </header>
      <p className="patterns-range">Why the name.</p>

      <article className="research">
        <span className="insight-eyebrow">In Spanish</span>
        <p className="research-lede">
          <em>Mando</em> means “command” or “authority”, and in Spain it is also the everyday word for a remote control
          or game controller. <em>Mandó</em> is the past tense of <em>mandar</em>: “commanded” or “ordered”.
        </p>
      </article>

      <article className="research">
        <span className="insight-eyebrow">In Tolkien</span>
        <p className="research-lede">
          In J.R.R. Tolkien’s <em>The Silmarillion</em>, Mandos is a Quenya name meaning “Castle of Custody” (or
          prison-fortress). It names both the Halls of the Dead in Valinor and Námo, the Vala who rules them and serves
          as the Doomsman of the Valar.
        </p>
      </article>

      <article className="research">
        <span className="insight-eyebrow">For this app</span>
        <p className="research-lede">{MANDOS_LINE}</p>
      </article>

      <Link className="paper-link" href="/settings">Back to Settings</Link>
    </div>
  );
}
