import data from "../data/bills.json";

export type Bill = {
  id: string; title: string; shortName: string; jurisdiction: string; chamber?: string[]; billNumber?: string | null;
  sponsors: { name: string; party: string; state: string }[]; cosponsorCount?: number | null;
  status: string; lastAction?: { date: string; text: string } | null; nextStep?: string | null;
  plainSummary: string; provisions?: string[];
  issues: { issue: string; direction: "supports" | "opposes" }[];
  whoSupports?: { name: string; sourceUrl?: string }[]; whoOpposes?: { name: string; sourceUrl?: string }[];
  passOddsNotes?: string | null; sources?: { label: string; url: string }[];
  research?: string; researchSources?: { label: string; url: string }[];
};

export const bills = data.bills as unknown as Bill[];
export const billsAsOf = data.asOf as string;
export const isHttp = (u?: string) => !!u && /^https?:\/\//.test(u);
