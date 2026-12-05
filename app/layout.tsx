import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "BriefReady — a brief you can trust",
  description: "Turn client requests into clear, evidence-led project briefs. No quote, no fact.",
  openGraph: {
    title: "BriefReady — a brief you can trust",
    description: "Turn client requests into clear, evidence-led project briefs. No quote, no fact.",
    type: "website",
  },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN">
      <body>{children}</body>
    </html>
  );
}
