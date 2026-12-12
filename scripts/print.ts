// Prints each bill's chance of passing today and from Jan. 3.  npm run run
import { simulateAll } from "../src/index";

const pct = (p: number) => (p > 0.99 ? ">99%" : p < 0.01 ? "<1%" : `${Math.round(p * 100)}%`);
for (const b of simulateAll()) {
  const now = b.result["119"], next = b.result["120"];
  console.log(`${b.name.padEnd(36)} House ${pct(now.house.passChance).padStart(5)}  Senate ${pct(now.senate.passChance).padStart(5)}  |  from Jan. 3: House ${pct(next.house.passChance).padStart(5)}  Senate ${pct(next.senate.passChance).padStart(5)}`);
}
