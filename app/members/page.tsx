import type { Metadata } from "next";
import MemberTable, { type Row } from "@/components/MemberTable";
import { ISSUES } from "@/src/sim";
import { ISSUE_SHORT, members, rolePlace, rosterAsOf } from "@/src/congress";
import "../congress.css";
import "./members.css";

const fmt = (iso: string) => new Date(iso + "T12:00:00Z").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

export const metadata: Metadata = { title: "Members · PolicySim" };

export default function Members() {
  const rows: Row[] = members().map((m) => {
    const now = m.roles[0], last = m.roles.at(-1)!;
    return {
    id: m.id, name: m.name, party: m.party, chamber: last.chamber, chambers: m.roles.map((r) => r.chamber),
    place: m.roles.length > 1 ? `${rolePlace(now)}, Senate from Jan. 3` : rolePlace(now),
    tag: m.isNew ? "new Jan. 3" : m.leaving ? "leaving" : "",
    scores: ISSUES.map((i) => m.scores[i]),
    records: ISSUES.reduce((s, i) => s + m.evidence[i].length, 0),
  };
  });
  return (
    <main className="page congress">
      <h1>Members</h1>
      <p className="updated">
        Every member of the current and incoming Congress, scored from −1 (opposes) to +1 (supports) on five AI issues.
        A dash means no public record on that issue. Open a member to see every vote, bill and statement behind their scores.
        As of {fmt(rosterAsOf)}.
      </p>
      <MemberTable rows={rows} issues={ISSUES.map((i) => ISSUE_SHORT[i])} />
    </main>
  );
}
