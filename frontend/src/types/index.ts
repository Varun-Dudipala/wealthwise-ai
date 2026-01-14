export type User = {
  id: number;
  email: string;
  full_name?: string | null;
  monthly_income: number;
  created_at: string;
};

export type Transaction = {
  id: number;
  amount: number;
  category: string;
  type: "income" | "expense";
  description?: string | null;
  date: string;
  source: string;
  created_at: string;
};

export type BudgetSummary = {
  total_income: number;
  total_expenses: number;
  savings_rate: number;
  opening_balance?: number;
  closing_balance?: number;
  top_categories: { category: string; total: number }[];
};

export type BudgetAnalysis = {
  summary: BudgetSummary;
  recommendations: string;
};

export type RiskAssessment = {
  health_score: number;
  emergency_months: number;
  recommendation: string;
};

export type Goal = {
  id: number;
  title: string;
  target_amount: number;
  current_amount: number;
  deadline?: string | null;
  created_at: string;
};
