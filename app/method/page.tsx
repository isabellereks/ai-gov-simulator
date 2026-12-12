import type { Metadata } from "next";
import Link from "next/link";
import { K, PARTY, RUNS } from "@/src/sim";
import { rosterAsOf } from "@/src/congress";
import "../congress.css";

export const metadata: Metadata = { title: "Method · PolicySim" };

export default function Method() {
  return (
    <main className="page congress">
      <h1>How it works</h1>
      <p className="updated">Every number on this site comes from a public record you can check. Nothing is generated or guessed without saying so.</p>
      <section className="sim-method" style={{ marginTop: 0 }}>
        <h2>Scores</h2>
        <p>
          Each member has a score from −1 to 1 on five issues: binding safety rules for frontier AI, federal override of
          state AI laws, limits on AI chips to China, open model weights, and slowing the frontier. Scores come from
          roll-call votes, bills they sponsored or cosponsored, and what they&rsquo;ve said. Sponsoring a bill counts
          more than cosponsoring it; a lopsided floor vote counts little. Every item links to its source on the{" "}
          <Link href="/members">member pages</Link>.
        </p>
        <h2>From scores to a vote</h2>
        <p>
          A member&rsquo;s lean on a bill is the average of their scores on the issues it touches. A member with no record
          on an issue gets their party&rsquo;s average, and their seat is drawn hollow. Each bill has a setting for how
          far it goes, with our reason written beside it: a member has to lean further to back a ban than a reporting rule.
          If only one party sponsored the bill, its members get a nudge toward yes and the other party&rsquo;s toward no.
        </p>
        <p>
          The chance a member votes yes is logistic({K} × (lean − reach) ± {PARTY}). We run each vote{" "}
          {RUNS.toLocaleString("en-US")} times. The Senate needs 60 to end a filibuster, the House a majority, and a veto
          override two-thirds of each.
        </p>
        <h2>How well it does</h2>
        <p>
          On the one AI bill with a recent floor vote, the KIDS Act, the House voted 267–117; the model gives 265 yes.
        </p>
        <h2>What it can&rsquo;t see</h2>
        <p>
          It&rsquo;s a model, not a whip count. It can&rsquo;t see leadership deciding whether a bill gets a vote at all,
          trades between bills, or a veto. Most members have little record on AI, so many seats rest on their
          party&rsquo;s average. Records are as of {rosterAsOf}.
        </p>
        <p><a className="more" href="https://github.com/isabellereks/ai-gov-simulator">Data and code on GitHub</a></p>
      </section>
    </main>
  );
}
