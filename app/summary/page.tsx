// Visit summary screen. In step 1 it shows the layout only;
// step 3 fills these sections in with Claude Sonnet.
const SECTIONS = [
  "Trends this week",
  "Missed doses",
  "Falls",
  "Three questions to ask the neurologist",
];

export default function SummaryPage() {
  return (
    <div className="stack">
      <h1>Visit summary</h1>
      <button className="primary" disabled title="Summary arrives in step 3">
        Prepare for visit
      </button>
      <div className="summary-page">
        {SECTIONS.map((title) => (
          <section key={title} className="summary-section">
            <h2>{title}</h2>
            <p className="muted">Appears after you tap &ldquo;Prepare for visit&rdquo;.</p>
          </section>
        ))}
      </div>
    </div>
  );
}
