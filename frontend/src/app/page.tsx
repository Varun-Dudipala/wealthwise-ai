"use client";

import { useEffect, useMemo, useState } from "react";
import { Activity, TrendingUp } from "lucide-react";
import { Pie, PieChart, Cell, ResponsiveContainer } from "recharts";

import { AppShell } from "@/components/layout/app-shell";
import { LandingHero } from "@/components/landing/hero";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { getBudgetSummary, getRiskAssessment, fetchTransactions, fetchGoals } from "@/lib/api";
import { useAuthStore } from "@/store/auth-store";
import { BudgetSummary, Goal, RiskAssessment, Transaction } from "@/types";

const PIE_COLORS = ["#4f46e5", "#22c55e", "#f97316", "#14b8a6", "#a855f7"];

export default function HomePage() {
  const token = useAuthStore((state) => state.token);
  const [summary, setSummary] = useState<BudgetSummary | null>(null);
  const [risk, setRisk] = useState<RiskAssessment | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!token) return;
    let active = true;

    const fetchData = async () => {
      setLoading(true);
      try {
        const [summaryRes, riskRes, txRes, goalRes] = await Promise.all([
          getBudgetSummary(token),
          getRiskAssessment(token),
          fetchTransactions(token),
          fetchGoals(token),
        ]);
        if (!active) return;
        setSummary(summaryRes);
        setRisk(riskRes);
        setTransactions(txRes.slice(0, 5));
        setGoals(goalRes);
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    fetchData();
    return () => {
      active = false;
    };
  }, [token]);

  const chartData = useMemo(() => {
    if (!summary) return [];
    return summary.top_categories.map((cat) => ({ name: cat.category, value: cat.total }));
  }, [summary]);

  if (!token) {
    return <LandingHero />;
  }

  return (
    <AppShell title="Dashboard" subtitle="Your smart money command center">
      {loading && (
        <div className="mb-4 rounded-lg bg-indigo-50 px-4 py-3 text-sm text-indigo-700">
          Syncing your latest financial data...
        </div>
      )}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-4">
        <StatCard
          label="Closing Balance"
          value={`$${summary?.closing_balance?.toFixed(2) ?? "0.00"}`}
          helper={`Started at $${summary?.opening_balance?.toFixed(2) ?? "0.00"}`}
          highlight
        />
        <StatCard
          label="Monthly income"
          value={`$${summary?.total_income?.toFixed(2) ?? "0.00"}`}
          helper="Based on logged transactions"
        />
        <StatCard
          label="Monthly expenses"
          value={`$${summary?.total_expenses?.toFixed(2) ?? "0.00"}`}
          helper="Across all categories"
        />
        <StatCard
          label="Savings rate"
          value={`${summary?.savings_rate ?? 0}%`}
          helper="Target 20%+ for long-term goals"
          trend={summary && summary.savings_rate >= 20 ? "Positive" : "Needs attention"}
        />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Spending focus</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4 lg:flex-row">
            <div className="h-64 w-full lg:w-1/2">
              {chartData.length ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={chartData} dataKey="value" nameKey="name" innerRadius={60} outerRadius={90}>
                      {chartData.map((entry, index) => (
                        <Cell key={`cell-${entry.name}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <p className="text-sm text-slate-500">Add expenses to see category insights.</p>
              )}
            </div>
            <div className="flex-1 space-y-3">
              {chartData.map((item, idx) => (
                <div key={item.name} className="flex items-center justify-between rounded-lg border px-3 py-2">
                  <div>
                    <p className="text-sm font-medium text-slate-900">{item.name}</p>
                    <p className="text-xs text-slate-500">{((item.value / (summary?.total_expenses || 1)) * 100).toFixed(1)}% of expenses</p>
                  </div>
                  <Badge style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length], color: "white" }}>
                    ${item.value.toFixed(0)}
                  </Badge>
                </div>
              ))}
              {!chartData.length && <p className="text-sm text-slate-500">No categorized expenses yet.</p>}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Risk radar</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-4xl font-semibold text-slate-900">{risk?.health_score ?? 0}</p>
            <p className="text-sm text-slate-500">Financial health score</p>
            <Separator />
            <p className="text-sm text-slate-600">Emergency fund coverage: {risk?.emergency_months ?? 0} months</p>
            <div className="rounded-lg bg-slate-100 p-3 text-sm text-slate-600">{risk?.recommendation}</div>
          </CardContent>
        </Card>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Recent activity</CardTitle>
              <p className="text-xs text-slate-500">Last 5 transactions</p>
            </div>
            <Activity className="h-4 w-4 text-slate-400" />
          </CardHeader>
          <CardContent className="space-y-3">
            {transactions.length === 0 && <p className="text-sm text-slate-500">No activity yet. Add a transaction to get started.</p>}
            {transactions.map((tx) => (
              <div key={tx.id} className="flex items-center justify-between rounded-lg border px-3 py-2">
                <div>
                  <p className="text-sm font-medium capitalize text-slate-900">{tx.category}</p>
                  <p className="text-xs text-slate-500">{new Date(tx.date).toLocaleDateString()}</p>
                </div>
                <p className={`text-sm font-semibold ${tx.type === "income" ? "text-emerald-600" : "text-rose-600"}`}>
                  {tx.type === "income" ? "+" : "-"}${Math.abs(tx.amount).toFixed(2)}
                </p>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Goals</CardTitle>
              <p className="text-xs text-slate-500">Stay on track</p>
            </div>
            <TrendingUp className="h-4 w-4 text-slate-400" />
          </CardHeader>
          <CardContent className="space-y-3">
            {goals.length === 0 && <p className="text-sm text-slate-500">Create your first goal to visualize progress.</p>}
            {goals.map((goal) => {
              const progress = Math.min((goal.current_amount / goal.target_amount) * 100, 100);
              return (
                <div key={goal.id} className="rounded-lg border p-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-slate-900">{goal.title}</p>
                      <p className="text-xs text-slate-500">Target ${goal.target_amount.toLocaleString()}</p>
                    </div>
                    <Badge variant="secondary">{progress.toFixed(0)}%</Badge>
                  </div>
                  <div className="mt-2 h-2 w-full rounded-full bg-slate-100">
                    <div className="h-2 rounded-full bg-indigo-500" style={{ width: `${progress}%` }} />
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}

function StatCard({
  label,
  value,
  helper,
  trend,
  highlight,
}: {
  label: string;
  value: string;
  helper: string;
  trend?: string;
  highlight?: boolean;
}) {
  return (
    <Card className={highlight ? "border-indigo-100 bg-indigo-50/50" : ""}>
      <CardHeader>
        <p className="text-xs uppercase tracking-wide text-slate-400">{label}</p>
        <CardTitle className={`text-3xl font-semibold ${highlight ? "text-indigo-900" : "text-slate-900"}`}>
          {value}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-xs text-slate-500">{helper}</p>
        {trend && (
          <p className={`mt-2 text-sm font-medium ${trend === "Positive" ? "text-emerald-600" : "text-amber-500"}`}>
            {trend}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
