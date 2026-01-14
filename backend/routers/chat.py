from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session

from backend import models, schemas
from backend.database import get_db
from backend.routers.auth import get_current_user
from backend.services.ai_service import financial_coach_reply

router = APIRouter(prefix="/chat", tags=["chat"])


def _user_context(db: Session, user: models.User) -> str:
    income = (
        db.query(func.coalesce(func.sum(models.Transaction.amount), 0.0))
        .filter(models.Transaction.user_id == user.id, models.Transaction.type == "income")
        .scalar()
    )
    expenses = (
        db.query(func.coalesce(func.sum(models.Transaction.amount), 0.0))
        .filter(models.Transaction.user_id == user.id, models.Transaction.type == "expense")
        .scalar()
    )
    goal = (
        db.query(models.Goal)
        .filter(models.Goal.user_id == user.id)
        .order_by(models.Goal.created_at.desc())
        .first()
    )
    goal_summary = f"Goal: {goal.title} target ${goal.target_amount}" if goal else "No goals yet"
    return (
        f"Monthly income: {user.monthly_income}. Recorded income: {income}. Expenses: {expenses}. "
        f"{goal_summary}."
    )


@router.post("", response_model=dict)
def chat_with_coach(
    payload: schemas.ChatRequest,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    context = _user_context(db, current_user)
    reply = financial_coach_reply(payload.message, context)
    return {"reply": reply, "context": context}
