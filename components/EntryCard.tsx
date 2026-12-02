import type { Entry } from "@/lib/types";

export default function EntryCard({ entry }: { entry: Entry }) {
  const time = new Date(entry.timestamp).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });

  return (
    <article className="entry">
      <div className="entry-top">
        <span className="entry-time">{time}</span>
        {entry.severity && (
          <span className={`severity severity-${entry.severity}`}>{entry.severity}</span>
        )}
      </div>
      <p className="entry-summary">{entry.summary_line}</p>
      <div className="tags">
        {entry.tags.map((tag) => (
          <span key={tag} className={`tag tag-${tag.replace(" ", "-")}`}>
            {tag}
          </span>
        ))}
      </div>
      {entry.medication && (
        <p className={entry.medication.taken ? "med taken" : "med missed"}>
          {entry.medication.name}: {entry.medication.taken ? "taken" : "not taken"}
        </p>
      )}
    </article>
  );
}
