from __future__ import annotations

from typing import Any

from openai import OpenAI

from backend.config import get_settings

settings = get_settings()


def _client() -> OpenAI | None:
    if not settings.openai_api_key:
        return None
    return OpenAI(api_key=settings.openai_api_key)


def _chat_completion(messages: list[dict[str, str]], temperature: float) -> str:
    client = _client()
    if not client:
        return ""

    try:
        completion = client.chat.completions.create(
            model=settings.openai_model,
            messages=messages,
            temperature=temperature,
        )
    except Exception:  # pragma: no cover - defensive
        return ""

    first_choice = completion.choices[0]
    return (first_choice.message.content or "").strip()


def generate_budget_insights(snapshot: str) -> str:
    """Return concise budget recommendations using GPT."""

    messages = [
        {
            "role": "system",
            "content": (
                "You are WealthWise, an AI financial coach. Using the summary below, give "
                "3 actionable recommendations focusing on budgeting, savings, and risk."
            ),
        },
        {"role": "user", "content": snapshot},
    ]
    response = _chat_completion(messages, temperature=0.4)
    return response or "Add your OpenAI API key to enable AI-powered recommendations."


def financial_coach_reply(user_prompt: str, context: str) -> str:
    messages = [
        {
            "role": "system",
            "content": (
                "You are a personal finance mentor for Gen Z and college students. "
                "Keep answers concise, encouraging, and grounded in the user's data."
            ),
        },
        {"role": "user", "content": f"Context: {context}\nQuestion: {user_prompt}"},
    ]
    response = _chat_completion(messages, temperature=0.5)
    return response or "Connect your OpenAI API key to chat with the AI coach."
