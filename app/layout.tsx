import type { Metadata } from "next";
import { Inter } from "next/font/google";
import Nav from "@/components/Nav";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  title: "PolicySim",
  description: "How the current and incoming Congress would vote on AI bills, member by member, from their records.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable}>
      <body>
        <a href="#main" className="skip-link">Skip to content</a>
        <Nav />
        <div id="main" tabIndex={-1}>{children}</div>
        <footer className="foot">
          <div className="foot-in">
            <p>Made by Isabelle Reksopuro. Data and code on <a href="https://github.com/isabellereks/ai-gov-simulator">GitHub</a>.</p>
            <p>Also on Tracking the Frontier · <a href="https://github.com/isabellereks/ai-gov-simulator/tree/v1">PolicySim v1</a></p>
          </div>
        </footer>
      </body>
    </html>
  );
}
