import CongressSim from "@/components/CongressSim";
import { control, rosterAsOf, simulateAll } from "@/src/congress";
import "./congress.css";

const fmt = (iso: string) => new Date(iso + "T12:00:00Z").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

export default function Home() {
  const sims = simulateAll();
  const now = control["119"], next = control["120"];
  return (
    <main className="page congress">
      <h1>PolicySim</h1>
      <p className="updated">
        How the current Congress, and the one sworn in on Jan. 3, would likely vote on each federal AI bill, member by
        member, from their votes, bills and public statements. Roster and records as of {fmt(rosterAsOf)}.
      </p>
      <ul className="sim-split" aria-label="Party control">
        <li>
          <span className="k">Senate</span>
          <span className="v"><strong>{String(now.senate.R)}–{Number(now.senate.D) + Number(now.senate.I)}</strong> Republican today</span>
          <span className="v"><strong>{Number(next.senate.D) + Number(next.senate.I)}–{String(next.senate.R)}</strong> Democratic from Jan. 3</span>
          <span className="n">Democrats include the independents who caucus with them.</span>
        </li>
        <li>
          <span className="k">House</span>
          <span className="v"><strong>{String(now.house.R)}–{String(now.house.D)}</strong> Republican today</span>
          <span className="v"><strong>{String(next.house.D)}–{String(next.house.R)}</strong> Democratic from Jan. 3</span>
          <span className="n">Leaves out today&rsquo;s vacant seats and January&rsquo;s two Louisiana runoffs, set for Dec. 12.</span>
        </li>
      </ul>
      <CongressSim sims={sims} />
    </main>
  );
}
