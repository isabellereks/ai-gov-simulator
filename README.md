# PolicySim v2: how Congress would vote on AI bills

How the current Congress (119th) and the one sworn in on Jan. 3 (120th) would likely vote on each federal AI bill, member by member, from their records and what they've said.

> Looking for the original PolicySim (570 generated profiles, the President and Supreme Court steps, the battle sim)? It's the [`v1` branch](https://github.com/isabellereks/ai-gov-simulator/tree/v1), also tagged `v1`.

## How it works

1. **Scores.** Each member has a score from −1 to 1 on five AI issues: binding safety rules, federal preemption of state laws, chip limits on China, open model weights, and slowing the frontier. Scores come from roll-call votes, bills they sponsored or cosponsored, and their statements, each with a link (`data/congress.json`).
2. **Lean on a bill.** A member's lean is the average of their scores on the issues the bill touches. A member with no record on an issue gets their party's average and is marked as estimated.
3. **Reach.** Each bill has a setting for how far it goes (`data/reach.json`), with the reason written down: a member has to lean further to back a ban than a reporting rule. This is a judgment call.
4. **Party.** If only one party sponsored the bill, its members get a nudge toward yes and the other party's toward no.
5. **The vote.** Chance of yes = logistic(2.6 × (lean − reach) + party nudge). The vote runs 2,000 times with a fixed seed. The Senate needs 60; the House a majority; a veto override two-thirds.

It's a model, not a whip count. It can't see leadership deciding whether a bill gets a vote, trades between bills, or a veto. Most members have little record on AI, so many seats rest on their party's average. On the one AI bill with a recent floor vote (KIDS Act, 267–117 in the House), the model gives 265 yes.

## Data

| File | What it holds |
| --- | --- |
| `data/congress.json` | 668 members of the 119th and 120th Congress, with scores and evidence per issue, party control, flips, departures and the two Louisiana runoffs |
| `data/bills.json` | Federal and state AI bills: status, sponsors, summaries, provisions, supporters and opponents, with sources |
| `data/reach.json` | How far each federal bill goes, and why |

## The site

- **Simulator** (`/`): pick a bill and a Congress and watch both chambers, seat by seat.
- **Members** (`/members`): all 657 members of the current and incoming Congress with their five scores.
- **Member pages** (`/members/[id]`): every vote, bill and statement behind each score, linked to its source.
- **Method** (`/method`).

## Run it

```sh
npm install
npm run dev        # the site, at localhost:3000
npm run run        # each bill's chance of passing, today and from Jan. 3, in the terminal
```

```ts
import { simulateAll } from "ai-gov-simulator";
const results = simulateAll(); // per bill, per Congress, per chamber: seats, median yes, range, pass chance
```

## Use it in another project

```sh
npm install github:isabellereks/ai-gov-simulator
```

The package ships TypeScript source; in Next.js add `transpilePackages: ["ai-gov-simulator"]` to `next.config`. Used by Tracking the Frontier.

## License

MIT
