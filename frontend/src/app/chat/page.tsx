"use client";

import { FormEvent, useState } from "react";
import { Sparkles } from "lucide-react";

import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { askCoach } from "@/lib/api";
import { useAuthStore } from "@/store/auth-store";

interface ChatMessage {
  role: "user" | "coach";
  content: string;
}

export default function ChatPage() {
  const token = useAuthStore((state) => state.token);
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!token || !message.trim()) return;
    const userMessage: ChatMessage = { role: "user", content: message };
    setMessages((prev) => [...prev, userMessage]);
    setMessage("");
    setLoading(true);
    try {
      const response = await askCoach(token, userMessage.content);
      setMessages((prev) => [...prev, { role: "coach", content: response.reply }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppShell title="AI Coach" subtitle="Ask WealthWise anything about your money">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Conversation</CardTitle>
          </CardHeader>
          <CardContent className="flex min-h-[400px] flex-col gap-3">
            <div className="flex-1 space-y-3 overflow-y-auto rounded-lg border bg-slate-50 p-4">
              {messages.length === 0 && <p className="text-sm text-slate-500">Ask about budgeting, savings, or risk planning.</p>}
              {messages.map((msg, index) => (
                <div key={index} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                  <div
                    className={`max-w-[80%] rounded-2xl px-4 py-2 text-sm ${
                      msg.role === "user" ? "bg-indigo-600 text-white" : "bg-white text-slate-700 shadow"
                    }`}
                  >
                    {msg.content}
                  </div>
                </div>
              ))}
            </div>
            <form onSubmit={handleSubmit} className="flex gap-3">
              <Input
                placeholder="Ask for a plan to build savings, pay debt, or prep for emergencies"
                value={message}
                onChange={(event) => setMessage(event.target.value)}
              />
              <Button type="submit" disabled={loading}>
                {loading ? "Thinking..." : "Send"}
              </Button>
            </form>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-indigo-500" /> How the coach helps
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-slate-600">
            <p>Summaries include your current spending, goals, and savings rate.</p>
            <p>
              Ask for actionable steps like &ldquo;Help me cut $200/mo&rdquo; or &ldquo;Build an emergency fund&rdquo;.
            </p>
            <p>GPT-5 Nano responses stay under 200 words for clarity.</p>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
