"use client";

import { useCallback, useEffect, useState } from "react";

import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { getBudgetAnalysis } from "@/lib/api";
import { useAuthStore } from "@/store/auth-store";
import { BudgetAnalysis } from "@/types";

export default function BudgetPage() {
  const token = useAuthStore((state) => state.token);
  const [analysis, setAnalysis] = useState<BudgetAnalysis | null>(null);
  const [loading, setLoading] = useState(false);

  const loadData = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const result = await getBudgetAnalysis(token);
      setAnalysis(result);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const summary = analysis?.summary;
  const recommendations = analysis?.recommendations?.split(/\n|\*/).filter(Boolean) ?? [];
  const categories = summary?.top_categories ?? [];
  const totalIncome = summary?.total_income ?? 0;
  const totalExpenses = summary?.total_expenses ?? 0;
  const savingsRate = summary?.savings_rate ?? 0;

  return (
    <AppShell title="Budget analyzer" subtitle="AI-personalized recommendations">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-500">We combine your logged income and spending with GPT-5 Nano coaching.</p>
        <Button size="sm" onClick={loadData} disabled={loading}>
          {loading ? "Refreshing..." : "Refresh insights"}
        </Button>
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Cash flow snapshot</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-slate-600">
            <p>
              Income: <span className="font-semibold text-slate-900">${totalIncome.toFixed(2)}</span>
            </p>
            <p>
              Expenses: <span className="font-semibold text-rose-600">${totalExpenses.toFixed(2)}</span>
            </p>
            <p>
              Savings rate: <span className="font-semibold text-indigo-600">{savingsRate}%</span>
            </p>
            <Separator />
            <p className="text-xs uppercase tracking-wide text-slate-400">Top categories</p>
            {categories.map((cat) => (
              <div key={cat.category} className="flex items-center justify-between">
                <span className="capitalize">{cat.category}</span>
                <span>${cat.total.toFixed(2)}</span>
              </div>
            ))}
            {!categories.length && <p>No categories yet.</p>}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>AI recommendations</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {recommendations.length === 0 && <p className="text-sm text-slate-500">Add income and expenses to see insights.</p>}
            {recommendations.map((tip, index) => (
              <div key={index} className="rounded-lg border px-3 py-2 text-sm">
                {tip.trim()}
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
