// A transparent vote model for AI bills. No hidden profiles: every input is a
// sourced position, a party, or a stated assumption shown on the page.
//
// For each member and bill:
//   lean   = average over the bill's issues of (member's score × direction),
//            where score is -1..1 from their record and direction is +1 if the
//            bill pushes that issue's "supports" way, -1 otherwise.
//            No record on an issue → their party's average among members who
//            have one (marked as estimated). No party average → 0.
//   party  = +PARTY if the member's party sponsored the bill alone, -PARTY if
//            the other party did, 0 if sponsors are from both parties.
//   reach  = how far the bill goes, 0..1 (data/bills/reach.json, editorial)
//   p(yes) = logistic(K × (lean − reach) + party + BASE)
// Then we simulate RUNS votes with a fixed seed and report the median and
// the 10th–90th percentile of yes votes, and how often it clears the bar.

export type Issue = "rules" | "preemption" | "china" | "openWeights" | "pace";
export const ISSUES: Issue[] = ["rules", "preemption", "china", "openWeights", "pace"];

export type Member = {
  id: string; name: string; party: "R" | "D" | "I"; chamber: "senate" | "house"; state: string; district?: string | null;
  scores: Partial<Record<Issue, number | null>>; isNew?: boolean;
};

export type BillVector = {
  issues: { issue: Issue; direction: 1 | -1 }[];
  sponsorParties: ("R" | "D" | "I")[];
  /** How far the bill goes, 0..1. A member's lean must clear it to favor yes. */
  reach: number;
};

export const K = 2.6, PARTY = 0.9, BASE = 0, RUNS = 2000;

const caucus = (p: Member["party"]) => (p === "I" ? "D" : p);

export function partyAverages(members: Member[]) {
  const out: Record<string, Partial<Record<Issue, number>>> = {};
  for (const party of ["R", "D"]) {
    out[party] = {};
    for (const issue of ISSUES) {
      const vals = members.filter((m) => caucus(m.party) === party).map((m) => m.scores[issue]).filter((v): v is number => v != null);
      if (vals.length >= 3) out[party][issue] = vals.reduce((a, b) => a + b, 0) / vals.length;
    }
  }
  return out;
}

export type MemberVote = { member: Member; p: number; estimated: boolean; lean: number };

export function memberVotes(members: Member[], bill: BillVector, avgs = partyAverages(members)): MemberVote[] {
  const sponsors = new Set(bill.sponsorParties.map(caucus));
  return members.map((m) => {
    let sum = 0, n = 0, estimated = false;
    for (const { issue, direction } of bill.issues) {
      let s = m.scores[issue];
      if (s == null) { s = avgs[caucus(m.party)]?.[issue] ?? 0; estimated = true; }
      sum += s * direction; n++;
    }
    const lean = n ? sum / n : 0;
    const party = sponsors.size === 1 ? (sponsors.has(caucus(m.party)) ? PARTY : -PARTY) : 0;
    const p = 1 / (1 + Math.exp(-(K * (lean - bill.reach) + party + BASE)));
    return { member: m, p, estimated, lean };
  });
}

// mulberry32: small seeded PRNG so the page renders the same numbers every build.
function rng(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function simulate(votes: MemberVote[], needed: number, seed = 7) {
  const r = rng(seed);
  const totals: number[] = [];
  let passes = 0;
  for (let i = 0; i < RUNS; i++) {
    let yes = 0;
    for (const v of votes) if (r() < v.p) yes++;
    totals.push(yes);
    if (yes >= needed) passes++;
  }
  totals.sort((a, b) => a - b);
  return {
    median: totals[Math.floor(RUNS / 2)],
    low: totals[Math.floor(RUNS * 0.1)],
    high: totals[Math.floor(RUNS * 0.9)],
    passChance: passes / RUNS,
    needed,
    of: votes.length,
  };
}
