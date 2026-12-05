import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "BriefReady — from vague request to trustworthy brief",
  description: "No quote, no fact.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
