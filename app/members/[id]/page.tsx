import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ISSUES } from "@/src/sim";
import { ISSUE_LABEL, members, roleLabel } from "@/src/congress";
import "../../congress.css";
import "../members.css";
import "./member.css";

const all = members();
const byId = new Map(all.map((m) => [m.id, m]));
const PARTY: Record<string, string> = { R: "Republican", D: "Democrat", I: "Independent" };

export function generateStaticParams() {
  return all.map((m) => ({ id: m.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const m = byId.get((await params).id);
  return { title: m ? `${m.name} · PolicySim` : "PolicySim" };
}

const word = (v: number) => (v >= 0.5 ? "Strongly supports" : v > 0.05 ? "Leans toward supporting" : v <= -0.5 ? "Strongly opposes" : v < -0.05 ? "Leans toward opposing" : "Mixed or neutral");

export default async function MemberPage({ params }: { params: Promise<{ id: string }> }) {
  const m = byId.get((await params).id);
  if (!m) notFound();
  const seat = m.roles.length > 1
    ? `${roleLabel(m.roles[0])} now; ${roleLabel(m.roles.at(-1)!)} from Jan. 3`
    : roleLabel(m.roles[0]);
  const serves = m.isNew ? "Takes office Jan. 3" : m.leaving ? "Leaving at the end of this Congress" : m.roles.length > 1 ? "" : "Serving now and in the next Congress";
  return (
    <main className="page congress member">
      <p className="crumb"><Link href="/members">Members</Link></p>
      <h1>{m.name}</h1>
      <p className="updated">{[PARTY[m.party] ?? m.party, seat, serves].filter(Boolean).join(" · ")}</p>
      {m.roles.length > 1 && (
        <p className="note-box">
          Scores below come from {m.name.split(" ").at(-1)}&rsquo;s newest record, which includes Senate campaign
          statements, and are used for the Senate from Jan. 3. Today&rsquo;s House votes in the simulator use the House
          record, which can differ.
        </p>
      )}
      <div className="issues">
        {ISSUES.map((i) => {
          const v = m.scores[i];
          const ev = [...m.evidence[i]].sort((a, b) => (b.date ?? "").localeCompare(a.date ?? ""));
          return (
            <section key={i} className="issue">
              <header>
                <h2>{ISSUE_LABEL[i]}</h2>
                {v == null ? <span className="score none">No record</span> : <span className={`score ${v > 0.05 ? "pos" : v < -0.05 ? "neg" : "zero"}`}>{v > 0 ? "+" : ""}{v.toFixed(2)} · {word(v)}</span>}
              </header>
              {ev.length > 0 ? (
                <ul>
                  {ev.map((e, k) => (
                    <li key={k}>
                      {e.url ? <a href={e.url}>{e.text}</a> : e.text}
                      <span className="muted">{[e.source, e.date].filter(Boolean).join(" · ")}</span>
                    </li>
                  ))}
                </ul>
              ) : <p className="muted">No vote, bill or statement found. In the simulator this seat uses the party average and is drawn hollow.</p>}
            </section>
          );
        })}
      </div>
    </main>
  );
}
