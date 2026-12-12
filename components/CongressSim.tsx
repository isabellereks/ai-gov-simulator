"use client";

import { useState, type KeyboardEvent } from "react";
import Justify from "./Justify";
import type { BillSim, Chamber, Congress, SeatView } from "@/src/congress";

const LABEL: Record<Congress, string> = { "119": "Today", "120": "From Jan. 3" };
const band = (p: number) => (p >= 0.8 ? 0 : p >= 0.6 ? 1 : p > 0.4 ? 2 : p > 0.2 ? 3 : 4);
const BAND = ["Likely yes", "Leans yes", "Toss-up", "Leans no", "Likely no"];
const REACH = (r: number) => (r < 0.1 ? "A modest step" : r < 0.35 ? "Moderate" : r < 0.65 ? "Goes far" : "Goes very far");

// Seats on concentric half-circles, filled left to right by probability of yes.
function hemicycle(n: number, W: number) {
  const rows = n > 200 ? 12 : 6;
  const R = W / 2 - 8, r0 = R * 0.38;
  const radii = Array.from({ length: rows }, (_, i) => r0 + ((R - r0) * i) / (rows - 1));
  const total = radii.reduce((s, r) => s + r, 0);
  const perRow = radii.map((r) => Math.round((n * r) / total));
  perRow[rows - 1] += n - perRow.reduce((a, b) => a + b, 0);
  const pts: { x: number; y: number; a: number }[] = [];
  radii.forEach((r, i) => {
    for (let j = 0; j < perRow[i]; j++) {
      const a = Math.PI * (1 - (perRow[i] === 1 ? 0.5 : j / (perRow[i] - 1)));
      // Rounded so server and browser render identical coordinates.
      pts.push({ x: Math.round((W / 2 + r * Math.cos(a)) * 100) / 100, y: Math.round((R + 8 - r * Math.sin(a)) * 100) / 100, a });
    }
  });
  pts.sort((p, q) => q.a - p.a);
  const dot = Math.min(((R - r0) / (rows - 1)) * 0.42, (Math.PI * R) / perRow[rows - 1] * 0.42);
  return { pts, dot: Math.round(dot * 100) / 100, H: R + 16 };
}

const pct = (x: number) => (x > 0.99 ? ">99%" : x < 0.01 ? "<1%" : `${Math.round(x * 100)}%`);
const verdict = (p: number) => (p >= 0.8 ? "Passes" : p >= 0.5 ? "Likely passes" : p > 0.2 ? "Unlikely" : "Fails");

export default function CongressSim({ sims }: { sims: BillSim[] }) {
  const [billId, setBillId] = useState(sims[0].id);
  const [congress, setCongress] = useState<Congress>("119");
  const [hover, setHover] = useState<SeatView | null>(null);
  const bill = sims.find((s) => s.id === billId)!;

  // One tab stop per chamber; arrow keys walk the seats.
  const onSeatKeys = (e: KeyboardEvent<SVGSVGElement>, seats: SeatView[]) => {
    const i = hover ? seats.findIndex((s) => s.id === hover.id) : -1;
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1, Home: -Infinity, End: Infinity }[e.key];
    if (step === undefined) return;
    e.preventDefault();
    const next = step === -Infinity ? 0 : step === Infinity ? seats.length - 1 : Math.min(seats.length - 1, Math.max(0, (i < 0 ? 0 : i + step)));
    setHover(seats[next]);
  };

  return (
    <div className="sim">
      <div className="sim-controls">
        <div className="sim-row">
          <label className="sim-pick">
            <span>Bill</span>
            <select value={billId} onChange={(e) => { setBillId(e.target.value); setHover(null); }}>
              {sims.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </label>
          <div className="sim-seg" role="radiogroup" aria-label="Which Congress">
            {(["119", "120"] as Congress[]).map((c) => (
              <button key={c} type="button" role="radio" aria-checked={c === congress} className={c === congress ? "on" : ""} onClick={() => { setCongress(c); setHover(null); }}>{LABEL[c]}</button>
            ))}
          </div>
        </div>
        <div className="sim-bill">
          <Justify className="sim-sum" text={bill.summary} />
          <dl className="sim-facts">
            {bill.sponsors && <div><dt>Sponsors</dt><dd>{bill.sponsors}</dd></div>}
            <div><dt>How far it goes</dt><dd><strong>{REACH(bill.reach)}</strong>{bill.reachWhy && <>. {bill.reachWhy}</>}</dd></div>
          </dl>
        </div>
      </div>

      <div className="sim-chambers">
        {(["senate", "house"] as Chamber[]).map((ch) => {
          const r = bill.result[congress][ch];
          const W = 460;
          const { pts, dot, H } = hemicycle(r.seats.length, W);
          return (
            <section key={ch} className="sim-chamber" aria-labelledby={`h-${ch}`}>
              <header className="sim-head">
                <h2 id={`h-${ch}`}>{ch === "senate" ? "Senate" : "House"}</h2>
                <span className={`sim-verdict v${band(r.passChance)}`}>{verdict(r.passChance)}</span>
              </header>
              <p className="sim-count"><strong>{r.median}</strong> yes <span>of {r.of} · likely range {r.low}–{r.high}</span></p>
              <p className="sim-need">Needs {r.neededLabel}. Reaches it in {pct(r.passChance)} of runs; two-thirds in {pct(r.overrideChance)}.</p>
              <svg
                viewBox={`0 0 ${W} ${H}`} className="sim-svg" role="img" tabIndex={0}
                aria-label={`${ch === "senate" ? "Senate" : "House"} seats: ${r.median} likely yes of ${r.of}. Use arrow keys to read each member.`}
                onMouseLeave={() => setHover(null)} onKeyDown={(e) => onSeatKeys(e, r.seats)}
              >
                {r.seats.map((s, i) => {
                  const pt = pts[i];
                  return (
                    <circle key={s.id} cx={pt.x} cy={pt.y} r={dot}
                      className={`seat b${band(s.p)}${s.estimated ? " est" : ""}${hover?.id === s.id ? " on" : ""}`}
                      onMouseEnter={() => setHover(s)}>
                      <title>{`${s.name} (${s.party}–${s.place}): ${pct(s.p)} yes`}</title>
                    </circle>
                  );
                })}
              </svg>
            </section>
          );
        })}
      </div>

      <ul className="sim-legend" aria-label="Seat colors">
        {BAND.map((b, i) => <li key={b}><span className={`sw b${i}`} />{b}</li>)}
        <li><span className="sw est" />Hollow: no record on these issues, uses party average</li>
      </ul>

      <div className="sim-tip" aria-live="polite">
        {hover ? (
          <>
            <p className="sim-tip-name"><strong>{hover.name}</strong> <span>{hover.party}–{hover.place}{hover.isNew ? " · newly elected" : ""}</span><em>{pct(hover.p)} yes</em></p>
            {hover.estimated && <p className="muted">Partly estimated from their party&rsquo;s average: no record on some of this bill&rsquo;s issues.</p>}
            {hover.why.length > 0 ? (
              <ul>{hover.why.map((w, i) => <li key={i}>{w.url ? <a href={w.url}>{w.text}</a> : w.text}</li>)}</ul>
            ) : <p className="muted">No public record on these issues yet.</p>}
          </>
        ) : <p className="muted">Point at a seat, or tab to a chamber and use the arrow keys, to see the member and the record behind their vote.</p>}
      </div>
    </div>
  );
}
