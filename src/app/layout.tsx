import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
});

export const metadata: Metadata = {
  title: "Orbit — Next-Gen Multi-Agent AI Workspace",
  description: "ORBIT is a next-generation multi-agent AI workspace where everything revolves around your idea. Run models in parallel (GPT-4o, Claude, Gemini, DeepSeek) and synthesize responses with isolated branching threads.",
  keywords: ["AI workspace", "multi-agent", "GPT-4o", "Claude", "Gemini", "DeepSeek", "branching chat", "AI synthesis"],
};

export default function RootLayout({
  children,
  }: Readonly<{
    children: React.ReactNode;
  }>) {
  return (
    <html lang="en" className={`${inter.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col font-sans bg-background text-ink">
        {children}
      </body>
    </html>
  );
}
