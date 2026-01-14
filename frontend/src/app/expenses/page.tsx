"use client";

import { FormEvent, useEffect, useState } from "react";
import { Inbox, Upload } from "lucide-react";

import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { createTransaction, deleteAllTransactions, deleteTransaction, fetchTransactions, uploadTransactions } from "@/lib/api";
import { useAuthStore } from "@/store/auth-store";
import { Transaction } from "@/types";

type TransactionForm = {
  amount: string;
  category: string;
  type: "income" | "expense";
  description: string;
  date: string;
};

const DEFAULT_FORM: TransactionForm = {
  amount: "",
  category: "",
  type: "expense",
  description: "",
  date: new Date().toISOString().slice(0, 10),
};

const CATEGORY_OPTIONS = ["food", "transport", "housing", "entertainment", "utilities", "other"];

export default function ExpensesPage() {
  const token = useAuthStore((state) => state.token);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [form, setForm] = useState<TransactionForm>(DEFAULT_FORM);
  const [loading, setLoading] = useState(false);
  const [importMessage, setImportMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    fetchTransactions(token).then(setTransactions);
  }, [token]);

  const refreshTransactions = () => token && fetchTransactions(token).then(setTransactions);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!token) return;
    setLoading(true);
    try {
      await createTransaction(token, {
        amount: Number(form.amount),
        category: form.category,
        type: form.type,
        description: form.description,
        date: form.date,
      });
      setForm(DEFAULT_FORM);
      refreshTransactions();
    } finally {
      setLoading(false);
    }
  };

  const handleUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    if (!token || !event.target.files?.length) return;
    const file = event.target.files[0];
    setImportMessage("Importing...");
    try {
      const { imported } = await uploadTransactions(token, file);
      setImportMessage(`Imported ${imported} transactions`);
      refreshTransactions();
    } catch (error) {
      setImportMessage(error instanceof Error ? error.message : "Upload failed");
    } finally {
      event.target.value = "";
    }
  };

  const handleDelete = (id: number) => {
    if (!token) return;
    deleteTransaction(token, id).then(refreshTransactions);
  };

  const handleClearAll = async () => {
    if (!token || !confirm("Are you sure you want to delete ALL transactions? This cannot be undone.")) return;
    try {
      await deleteAllTransactions(token);
      refreshTransactions();
    } catch (error) {
      alert("Failed to delete transactions");
    }
  };

  return (
    <AppShell title="Expense tracker" subtitle="Import statements or log purchases in seconds">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Transactions</CardTitle>
              {transactions.length > 0 && (
                <Button variant="destructive" size="sm" onClick={handleClearAll}>
                  Clear All
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {transactions.map((tx) => (
                    <TableRow key={tx.id}>
                      <TableCell>{new Date(tx.date).toLocaleDateString()}</TableCell>
                      <TableCell className="capitalize">{tx.category}</TableCell>
                      <TableCell>{tx.description}</TableCell>
                      <TableCell className="capitalize">{tx.type}</TableCell>
                      <TableCell className="text-right font-medium">
                        {tx.type === "expense" ? "-" : "+"}${Math.abs(tx.amount).toFixed(2)}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="sm" onClick={() => handleDelete(tx.id)}>
                          Remove
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                  {!transactions.length && (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center text-sm text-slate-500">
                        No transactions yet.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Add transaction</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-3">
                <div className="space-y-1">
                  <Label htmlFor="amount">Amount</Label>
                  <Input
                    id="amount"
                    type="number"
                    required
                    value={form.amount}
                    onChange={(event) => setForm({ ...form, amount: event.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <Label>Category</Label>
                  <Select value={form.category} onValueChange={(value) => setForm({ ...form, category: value })}>
                    <SelectTrigger>
                      <SelectValue placeholder="Choose" />
                    </SelectTrigger>
                    <SelectContent>
                      {CATEGORY_OPTIONS.map((option) => (
                        <SelectItem key={option} value={option}>
                          {option}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label>Type</Label>
                  <Select
                    value={form.type}
                    onValueChange={(value) => setForm({ ...form, type: value as TransactionForm["type"] })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="income">Income</SelectItem>
                      <SelectItem value="expense">Expense</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label htmlFor="description">Description</Label>
                  <Input
                    id="description"
                    value={form.description}
                    onChange={(event) => setForm({ ...form, description: event.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="date">Date</Label>
                  <Input
                    id="date"
                    type="date"
                    value={form.date}
                    onChange={(event) => setForm({ ...form, date: event.target.value })}
                  />
                </div>
                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? "Saving..." : "Add"}
                </Button>
              </form>
            </CardContent>
          </Card>
          <Card className="bg-slate-900 text-white">
            <CardHeader>
              <CardTitle className="text-white">Import CSV</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm text-slate-200">
                Upload statements from your bank or budgeting app. We&apos;ll auto-categorize each line item.
              </p>
              <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-white/40 px-3 py-2 text-sm font-medium">
                <Upload className="h-4 w-4" /> Choose CSV or PDF
                <input type="file" accept=".csv,.pdf" className="hidden" onChange={handleUpload} />
              </label>
              {importMessage && <p className="text-xs text-slate-300">{importMessage}</p>}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Inbox className="h-4 w-4" /> Tips
              </CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-slate-600">
              Uploads require columns labeled Date, Description, Amount, and Type. We&apos;ll infer categories automatically
              using AI keywords.
            </CardContent>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
