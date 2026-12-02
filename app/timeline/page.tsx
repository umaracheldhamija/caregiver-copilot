"use client";

import { useEffect, useState } from "react";
import EntryCard from "@/components/EntryCard";
import { getAllEntries, groupByDay } from "@/lib/entries";
import type { Entry } from "@/lib/types";

export default function TimelinePage() {
  const [entries, setEntries] = useState<Entry[]>([]);

  // Load after the page opens, because saved entries live in this browser.
  useEffect(() => {
    setEntries(getAllEntries());
  }, []);

  return (
    <div className="stack">
      <h1>This week</h1>
      {groupByDay(entries).map((group) => (
        <section key={group.day} className="day">
          <h2 className="day-label">{group.day}</h2>
          {group.entries.map((entry) => (
            <EntryCard key={entry.id} entry={entry} />
          ))}
        </section>
      ))}
    </div>
  );
}
