import { BudgetAnalysis, BudgetSummary, Goal, RiskAssessment, Transaction, User } from "@/types";

type TransactionPayload = {
  amount: number;
  category: string;
  type: "income" | "expense";
  description?: string;
  date: string;
};

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

async function apiFetch<T>(
  endpoint: string,
  options: RequestInit = {},
  token?: string | null,
): Promise<T> {
  const headers: HeadersInit = {
    Accept: "application/json",
    ...(options.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
    ...(options.headers ?? {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    if (response.status === 401) {
      if (typeof window !== "undefined") {
        localStorage.removeItem("ww_token");
        window.location.href = "/auth/login";
      }
    }
    const message = await response.text();
    // Parse JSON error if possible
    try {
      const json = JSON.parse(message);
      throw new Error(json.detail || message || "Request failed");
    } catch {
      throw new Error(message || "Request failed");
    }
  }

  if (response.status === 204) {
    return {} as T;
  }

  return response.json();
}

export async function registerUser(payload: {
  email: string;
  password: string;
  full_name?: string;
  monthly_income: number;
}): Promise<User> {
  return apiFetch<User>("/auth/register", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function loginUser(payload: { email: string; password: string }): Promise<string> {
  const data = await apiFetch<{ access_token: string }>("/auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return data.access_token;
}

export async function fetchCurrentUser(token: string) {
  return apiFetch<User>("/auth/me", {}, token);
}

export async function fetchTransactions(token: string) {
  return apiFetch<Transaction[]>("/transactions", {}, token);
}

export async function createTransaction(token: string, payload: TransactionPayload) {
  return apiFetch<Transaction>(
    "/transactions",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    token,
  );
}

export async function deleteTransaction(token: string, transactionId: number) {
  return apiFetch(`/transactions/${transactionId}`, { method: "DELETE" }, token);
}


export async function deleteAllTransactions(token: string) {
  return apiFetch("/transactions", { method: "DELETE" }, token);
}

export async function uploadTransactions(token: string, file: File) {
  const formData = new FormData();
  formData.append("file", file);
  return apiFetch<{ imported: number }>(
    "/transactions/upload",
    {
      method: "POST",
      body: formData,
    },
    token,
  );
}

export async function getBudgetSummary(token: string) {
  return apiFetch<BudgetSummary>("/budget/summary", {}, token);
}

export async function getBudgetAnalysis(token: string) {
  return apiFetch<BudgetAnalysis>("/budget/analysis", {}, token);
}

export async function getRiskAssessment(token: string) {
  return apiFetch<RiskAssessment>("/budget/risk", {}, token);
}

export async function askCoach(token: string, message: string) {
  return apiFetch<{ reply: string; context: string }>(
    "/chat",
    {
      method: "POST",
      body: JSON.stringify({ message }),
    },
    token,
  );
}

export async function fetchGoals(token: string) {
  return apiFetch<Goal[]>("/goals", {}, token);
}

export async function createGoal(
  token: string,
  payload: {
    title: string;
    target_amount: number;
    current_amount: number;
    deadline?: string | null;
  },
) {
  return apiFetch<Goal>(
    "/goals",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    token,
  );
}
