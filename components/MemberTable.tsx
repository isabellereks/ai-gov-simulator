"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

export type Row = { id: string; name: string; party: string; place: string; chamber: string; chambers: string[]; tag: string; scores: (number | null)[]; records: number };

// Score cell: blue for support, orange for oppose, blank for no record. The number is always shown.
const cell = (v: number | null) =>
  v == null ? <td className="sc none">–</td> : <td className={`sc ${v > 0.05 ? "pos" : v < -0.05 ? "neg" : "zero"}`} style={{ ["--a" as string]: Math.min(1, Math.abs(v)) }}>{v > 0 ? "+" : ""}{v.toFixed(2)}</td>;

export default function MemberTable({ rows, issues }: { rows: Row[]; issues: string[] }) {
  const [q, setQ] = useState("");
  const [chamber, setChamber] = useState("all");
  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    return rows.filter((r) => (chamber === "all" || r.chambers.includes(chamber)) && (!s || `${r.name} ${r.place} ${r.party}`.toLowerCase().includes(s)));
  }, [rows, q, chamber]);

  return (
    <>
      <div className="mt-controls">
        <label className="mt-search">
          <span className="sr-only">Search members</span>
          <input type="search" placeholder="Search by name or state (e.g. Warner, TX)" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        <div className="sim-seg" role="radiogroup" aria-label="Chamber">
          {[["all", "All"], ["senate", "Senate"], ["house", "House"]].map(([v, l]) => (
            <button key={v} type="button" role="radio" aria-checked={chamber === v} className={chamber === v ? "on" : ""} onClick={() => setChamber(v)}>{l}</button>
          ))}
        </div>
      </div>
      <p className="mt-count">{shown.length} members</p>
      <div className="mt-wrap">
        <table className="mt">
          <thead>
            <tr><th>Member</th>{issues.map((i) => <th key={i} className="num">{i}</th>)}<th className="num">Records</th></tr>
          </thead>
          <tbody>
            {shown.map((r) => (
              <tr key={r.id}>
                <td><Link href={`/members/${r.id}`}>{r.name}</Link> <span className="muted">{r.party}–{r.place}{r.tag && ` · ${r.tag}`}</span></td>
                {r.scores.map((v, i) => <Cell key={i} v={v} />)}
                <td className="num muted">{r.records}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

function Cell({ v }: { v: number | null }) { return cell(v); }
