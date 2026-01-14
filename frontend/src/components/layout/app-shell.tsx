"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ReactNode } from "react";
import { LogOut, MessageCircle, PieChart, Target, Wallet } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useAuthStore } from "@/store/auth-store";

const navItems = [
  { label: "Dashboard", href: "/", icon: PieChart },
  { label: "Expenses", href: "/expenses", icon: Wallet },
  { label: "Budget", href: "/budget", icon: PieChart },
  { label: "AI Coach", href: "/chat", icon: MessageCircle },
  { label: "Goals", href: "/goals", icon: Target },
];

type AppShellProps = {
  title: string;
  subtitle?: string;
  children: ReactNode;
};

export function AppShell({ title, subtitle, children }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const token = useAuthStore((state) => state.token);
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);

  const handleLogout = () => {
    logout();
    router.push("/auth/login");
  };

  if (!token) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-6 text-center">
        <h2 className="text-3xl font-semibold text-slate-900">Welcome to WealthWise AI</h2>
        <p className="mt-3 max-w-lg text-slate-500">
          Sign in to unlock personalized budget coaching, real-time expense insights, and our GPT-5 Nano financial guide.
        </p>
        <div className="mt-6 flex gap-3">
          <Button asChild>
            <Link href="/auth/login">Login</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/auth/register">Create account</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-slate-50">
      <aside className="hidden w-64 flex-col border-r bg-white p-6 md:flex">
        <div className="mb-8">
          <p className="text-xs uppercase tracking-wide text-slate-400">WealthWise AI</p>
          <p className="text-lg font-semibold text-slate-900">Better money moves</p>
        </div>
        <nav className="flex flex-1 flex-col gap-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm transition ${
                  isActive ? "bg-indigo-50 text-indigo-600" : "text-slate-500 hover:bg-slate-100"
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="mt-auto rounded-lg bg-slate-100 p-3 text-sm text-slate-600">
          <p className="font-medium text-slate-900">{user?.full_name ?? user?.email}</p>
          <p className="text-xs text-slate-500">Monthly income: ${user?.monthly_income ?? 0}</p>
          <Button variant="ghost" className="mt-3 w-full justify-start gap-2 text-sm" onClick={handleLogout}>
            <LogOut className="h-4 w-4" />
            Sign out
          </Button>
        </div>
      </aside>
      <main className="flex flex-1 flex-col">
        <header className="flex flex-col gap-2 border-b bg-white px-6 py-4">
          <p className="text-xs uppercase tracking-wide text-slate-400">Personal finance cockpit</p>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-semibold text-slate-900">{title}</h1>
              {subtitle && <p className="text-sm text-slate-500">{subtitle}</p>}
            </div>
            <Button asChild variant="outline">
              <Link href="/chat">Ask AI Coach</Link>
            </Button>
          </div>
        </header>
        <div className="flex-1 px-6 py-6">{children}</div>
      </main>
    </div>
  );
}
