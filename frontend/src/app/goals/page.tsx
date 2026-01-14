"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";

import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { createGoal, fetchGoals } from "@/lib/api";
import { useAuthStore } from "@/store/auth-store";
import { Goal } from "@/types";

const DEFAULT_GOAL = {
  title: "",
  target_amount: 0,
  current_amount: 0,
  deadline: "",
};

export default function GoalsPage() {
  const token = useAuthStore((state) => state.token);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [form, setForm] = useState(DEFAULT_GOAL);
  const [loading, setLoading] = useState(false);

  const loadGoals = useCallback(async () => {
    if (!token) return;
    const data = await fetchGoals(token);
    setGoals(data);
  }, [token]);

  useEffect(() => {
    loadGoals();
  }, [loadGoals]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!token) return;
    setLoading(true);
    try {
      await createGoal(token, {
        title: form.title,
        target_amount: Number(form.target_amount),
        current_amount: Number(form.current_amount),
        deadline: form.deadline || null,
      });
      setForm(DEFAULT_GOAL);
      await loadGoals();
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppShell title="Goals" subtitle="Visualize your next money milestone">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Active goals</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {goals.length === 0 && <p className="text-sm text-slate-500">No goals yet. Add one to stay motivated.</p>}
            {goals.map((goal) => {
              const progress = Math.min((goal.current_amount / goal.target_amount) * 100, 100);
              return (
                <div key={goal.id} className="rounded-lg border p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{goal.title}</p>
                      <p className="text-xs text-slate-500">
                        ${goal.current_amount.toLocaleString()} / ${goal.target_amount.toLocaleString()}
                      </p>
                    </div>
                    <span className="text-xs text-slate-500">
                      {goal.deadline ? new Date(goal.deadline).toLocaleDateString() : ""}
                    </span>
                  </div>
                  <Progress className="mt-3" value={progress} />
                </div>
              );
            })}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Create a goal</CardTitle>
          </CardHeader>
          <CardContent>
            <form className="space-y-3" onSubmit={handleSubmit}>
              <div className="space-y-1">
                <Label htmlFor="title">Goal name</Label>
                <Input id="title" value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} />
              </div>
              <div className="flex gap-3">
                <div className="flex-1 space-y-1">
                  <Label htmlFor="target">Target amount</Label>
                  <Input
                    id="target"
                    type="number"
                    value={form.target_amount}
                    onChange={(event) => setForm({ ...form, target_amount: Number(event.target.value) })}
                  />
                </div>
                <div className="flex-1 space-y-1">
                  <Label htmlFor="current">Current saved</Label>
                  <Input
                    id="current"
                    type="number"
                    value={form.current_amount}
                    onChange={(event) => setForm({ ...form, current_amount: Number(event.target.value) })}
                  />
                </div>
              </div>
              <div className="space-y-1">
                <Label htmlFor="deadline">Deadline</Label>
                <Input
                  id="deadline"
                  type="date"
                  value={form.deadline}
                  onChange={(event) => setForm({ ...form, deadline: event.target.value })}
                />
              </div>
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? "Saving..." : "Save goal"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
