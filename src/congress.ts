import data from "../data/congress.json";
import { bills } from "./bills";
import reachFile from "../data/reach.json";

const REACH = reachFile as unknown as Record<string, { reach: number; why: string }>;
import { ISSUES, memberVotes, partyAverages, simulate, type BillVector, type Issue, type Member } from "./sim";

type Evidence = { text: string; date?: string; url?: string };
type Raw = {
  id: string; name: string; party: string; state: string; district?: string | null; chamber: "house" | "senate";
  congresses: string[]; delegate?: boolean; placeholder?: boolean; replaces?: string | null;
  ai?: Partial<Record<Issue, { score: number | null; evidence: Evidence[] }>>;
};

const raw = data.members as unknown as Raw[];
// Members who served in the 119th but have left: excluded from today's roster.
const LEFT_119 = new Set(["marjorie-taylor-greene", "jimmy-gomez"]);
const LEFT_119_HOUSE = new Set(["kevin-hern"]);

export type Congress = "119" | "120";
export type Chamber = "house" | "senate";

function roster(congress: Congress, chamber: Chamber): (Member & { evidence: Record<string, Evidence[]> })[] {
  const list = raw.filter((m) =>
    m.chamber === chamber && m.congresses.includes(congress) && !m.delegate &&
    !(congress === "119" && (LEFT_119.has(m.id) || (chamber === "house" && LEFT_119_HOUSE.has(m.id)))),
  );
  const members = list.map((m) => ({
    id: m.id, name: m.name, party: (m.party === "I" ? "I" : m.party) as Member["party"], chamber, state: m.state,
    district: m.district ?? null, isNew: congress === "120" && !m.congresses.includes("119"),
    scores: Object.fromEntries(ISSUES.map((i) => [i, m.ai?.[i]?.score ?? null])) as Member["scores"],
    evidence: Object.fromEntries(ISSUES.map((i) => [i, (m.ai?.[i]?.evidence ?? []).slice(0, 2)])),
  }));
  // Louisiana's two House seats go to Dec 12 runoffs; both lean Republican.
  if (congress === "120" && chamber === "house") {
    for (const d of (data.uncalled as { state: string; district: string }[]) ?? []) {
      members.push({ id: `uncalled-${d.state}-${d.district}`, name: `${d.state}-${d.district} (runoff Dec 12)`, party: "R", chamber, state: d.state, district: d.district, isNew: true, scores: {}, evidence: {} });
    }
  }
  return members;
}

const ISSUE_KEY: Record<string, Issue> = { rules: "rules", preemption: "preemption", china: "china", "open-weights": "openWeights", openWeights: "openWeights", pace: "pace" };

export function billVector(id: string): BillVector | null {
  const b = bills.find((x) => x.id === id);
  if (!b || !b.issues?.length) return null;
  const parties = (b.sponsors ?? []).map((s) => s.party as "R" | "D" | "I");
  return {
    issues: b.issues.map((i) => ({ issue: ISSUE_KEY[i.issue], direction: i.direction === "supports" ? 1 : -1 })),
    // The White House framework has no sponsor yet; it's the Republican administration's.
    sponsorParties: parties.length ? parties : id.includes("white-house") ? ["R"] : [],
    reach: REACH[id]?.reach ?? 0.2,
  };
}

export type SeatView = { id: string; name: string; party: string; place: string; p: number; estimated: boolean; isNew: boolean; why: { text: string; url?: string }[] };
export type ChamberResult = { seats: SeatView[]; median: number; low: number; high: number; of: number; needed: number; neededLabel: string; passChance: number; overrideChance: number };
export type BillSim = { id: string; name: string; number: string | null; summary: string; sponsors: string; reach: number; reachWhy: string | null; result: Record<Congress, Record<Chamber, ChamberResult>> };

export function simulateAll(): BillSim[] {
  const rosters = {
    "119": { house: roster("119", "house"), senate: roster("119", "senate") },
    "120": { house: roster("120", "house"), senate: roster("120", "senate") },
  };
  return bills.filter((b) => b.jurisdiction === "US").flatMap((b) => {
    const vec = billVector(b.id);
    if (!vec) return [];
    const result = {} as BillSim["result"];
    for (const c of ["119", "120"] as Congress[]) {
      result[c] = {} as Record<Chamber, ChamberResult>;
      for (const ch of ["house", "senate"] as Chamber[]) {
        const r = rosters[c][ch];
        const votes = memberVotes(r, vec, partyAverages(r));
        const needed = ch === "senate" ? 60 : Math.floor(r.length / 2) + 1;
        const s = simulate(votes, needed);
        const override = simulate(votes, Math.ceil((r.length * 2) / 3));
        result[c][ch] = {
          ...s, neededLabel: ch === "senate" ? "60 to end a filibuster" : `${needed}, a majority`, overrideChance: override.passChance,
          seats: votes.map((v, i) => {
            const m = r[i];
            const why = vec.issues.flatMap((iss) => m.evidence[iss.issue] ?? []).slice(0, 3).map((e) => ({ text: e.text, url: e.url }));
            return { id: m.id, name: m.name, party: m.party, place: m.district && ch === "house" ? `${m.state}-${m.district}` : m.state, p: +v.p.toFixed(3), estimated: v.estimated, isNew: !!m.isNew, why };
          }).sort((a, b) => b.p - a.p),
        };
      }
    }
    return [{ id: b.id, name: b.shortName, number: b.billNumber ?? null, summary: b.plainSummary, reach: vec.reach, reachWhy: REACH[b.id]?.why ?? null, sponsors: (b.sponsors ?? []).map((s) => `${s.name} (${s.party})`).join(", "), result }];
  });
}

export const control = data.control as Record<Congress, { senate: Record<string, number | string>; house: Record<string, number | string | string[]> }>;

// ── Member directory: one entry per person, with every seat they hold now or from Jan. 3,
// their five issue scores and the evidence behind each. Members moving from the House to the
// Senate appear once with both roles.
export type Role = { chamber: Chamber; state: string; district: string | null; congresses: string[] };
export type MemberRecord = {
  id: string; name: string; party: string; roles: Role[]; isNew: boolean; leaving: boolean;
  scores: Record<Issue, number | null>;
  evidence: Record<Issue, (Evidence & { source?: string })[]>;
};
export const ISSUE_LABEL: Record<Issue, string> = {
  rules: "Binding safety rules", preemption: "Federal override of state laws", china: "Chip limits on China",
  openWeights: "Open model weights", pace: "Slowing the frontier",
};
export const ISSUE_SHORT: Record<Issue, string> = { rules: "Rules", preemption: "Preemption", china: "China chips", openWeights: "Open weights", pace: "Slow down" };

export function members(): MemberRecord[] {
  const byId = new Map<string, MemberRecord>();
  for (const m of raw.filter((x) => !x.delegate && !x.placeholder)) {
    const role: Role = { chamber: m.chamber, state: m.state, district: m.district ?? null, congresses: m.congresses };
    const rec = byId.get(m.id);
    if (rec) {
      rec.roles.push(role);
      // Prefer the record with more evidence; the newest seat's data otherwise.
      const n = (r: Raw) => ISSUES.reduce((s, i) => s + (r.ai?.[i]?.evidence?.length ?? 0), 0);
      if (n(m) >= ISSUES.reduce((s, i) => s + rec.evidence[i].length, 0)) {
        rec.scores = Object.fromEntries(ISSUES.map((i) => [i, m.ai?.[i]?.score ?? null])) as MemberRecord["scores"];
        rec.evidence = Object.fromEntries(ISSUES.map((i) => [i, m.ai?.[i]?.evidence ?? []])) as MemberRecord["evidence"];
      }
      continue;
    }
    byId.set(m.id, {
      id: m.id, name: m.name, party: m.party, roles: [role], isNew: false, leaving: false,
      scores: Object.fromEntries(ISSUES.map((i) => [i, m.ai?.[i]?.score ?? null])) as MemberRecord["scores"],
      evidence: Object.fromEntries(ISSUES.map((i) => [i, m.ai?.[i]?.evidence ?? []])) as MemberRecord["evidence"],
    });
  }
  const out = [...byId.values()];
  for (const r of out) {
    r.roles.sort((a, b) => a.congresses[0].localeCompare(b.congresses[0]));
    r.isNew = !r.roles.some((x) => x.congresses.includes("119"));
    r.leaving = !r.roles.some((x) => x.congresses.includes("120"));
  }
  return out.sort((a, b) => a.name.localeCompare(b.name));
}
export const roleLabel = (r: Role) => (r.chamber === "senate" ? `Senator, ${r.state}` : `Representative, ${r.state}${r.district ? `-${r.district}` : ""}`);
export const rolePlace = (r: Role) => (r.chamber === "house" && r.district ? `${r.state}-${r.district}` : r.state);
export const rosterAsOf = data.asOf as string;
