import Link from "next/link";

import { Button } from "@/components/ui/button";

export function LandingHero() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-b from-indigo-50 to-white px-6 text-center">
      <p className="text-sm font-semibold uppercase tracking-[0.3em] text-indigo-500">WealthWise AI</p>
      <h1 className="mt-6 max-w-2xl text-4xl font-semibold text-slate-900">
        Smarter budgeting, kinder coaching.
      </h1>
      <p className="mt-4 max-w-2xl text-lg text-slate-600">
        Track spending, import statements, and get GPT-5 Nano powered advice tailored to the way students and young professionals live and spend.
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
        <Button asChild size="lg">
          <Link href="/auth/register">Start free</Link>
        </Button>
        <Button asChild size="lg" variant="outline">
          <Link href="/auth/login">I already have an account</Link>
        </Button>
      </div>
      <div className="mt-12 grid w-full max-w-4xl grid-cols-1 gap-4 md:grid-cols-3">
        {[
          { title: "Automatic categorization", detail: "Upload CSVs across your banks." },
          { title: "AI budget coaching", detail: "GPT-powered strategies tuned for Gen Z." },
          { title: "Risk radar", detail: "Emergency fund and health score tracking." },
        ].map((stat) => (
          <div key={stat.title} className="rounded-2xl border bg-white p-4 text-left shadow-sm">
            <p className="font-semibold text-slate-900">{stat.title}</p>
            <p className="text-sm text-slate-500">{stat.detail}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
