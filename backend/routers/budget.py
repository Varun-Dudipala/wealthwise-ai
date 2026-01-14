from datetime import date

from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session

from backend import models, schemas
from backend.database import get_db
from backend.routers.auth import get_current_user
from backend.services.ai_service import generate_budget_insights

router = APIRouter(prefix="/budget", tags=["budget"])


@router.get("/summary", response_model=schemas.BudgetSummary)
def get_summary(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    income = (
        db.query(func.coalesce(func.sum(models.Transaction.amount), 0.0))
        .filter(
            models.Transaction.user_id == current_user.id,
            models.Transaction.type == "income",
            models.Transaction.category != "transfer",
        )
        .scalar()
    )
    expenses = (
        db.query(func.coalesce(func.sum(models.Transaction.amount), 0.0))
        .filter(
            models.Transaction.user_id == current_user.id,
            models.Transaction.type == "expense",
            models.Transaction.category != "transfer",
        )
        .scalar()
    )
    savings_rate = ((income - expenses) / income * 100) if income else 0.0

    category_totals = (
        db.query(models.Transaction.category, func.sum(models.Transaction.amount).label("total"))
        .filter(models.Transaction.user_id == current_user.id, models.Transaction.type == "expense")
        .group_by(models.Transaction.category)
        .order_by(func.sum(models.Transaction.amount).desc())
        .limit(5)
        .all()
    )
    top_categories = [{"category": name, "total": float(total)} for name, total in category_totals]

    return schemas.BudgetSummary(
        total_income=float(income or 0.0),
        total_expenses=float(expenses or 0.0),
        savings_rate=round(savings_rate, 2),
        opening_balance=current_user.opening_balance or 0.0,
        closing_balance=current_user.closing_balance or 0.0,
        top_categories=top_categories,
    )


@router.get("/analysis")
def get_analysis(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    summary = get_summary(db=db, current_user=current_user)
    snapshot = (
        f"Income: ${summary.total_income:.2f}. Expenses: ${summary.total_expenses:.2f}. "
        f"Savings rate: {summary.savings_rate}%. Top categories: {summary.top_categories}."
    )
    recommendations = generate_budget_insights(snapshot)
    return {"summary": summary, "recommendations": recommendations}


@router.get("/risk", response_model=schemas.RiskAssessment)
def get_risk(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    last_30_days = date.today().replace(day=1)
    monthly_expenses = (
        db.query(func.coalesce(func.sum(models.Transaction.amount), 0.0))
        .filter(
            models.Transaction.user_id == current_user.id,
            models.Transaction.type == "expense",
            models.Transaction.category != "transfer",
            models.Transaction.date >= last_30_days,
        )
        .scalar()
    )
    monthly_expenses = float(monthly_expenses or 0.0)
    monthly_income = current_user.monthly_income or 0.0
    surplus = max(monthly_income - monthly_expenses, 0.0)
    emergency_months = round((surplus * 3) / monthly_expenses, 2) if monthly_expenses else 0.0

    utilization = (monthly_expenses / monthly_income * 100) if monthly_income else 100.0
    health_score = max(0.0, 100 - utilization)
    recommendation = (
        "Increase recurring savings contributions to build a 3-month emergency fund."
        if emergency_months < 3
        else "Great job maintaining a healthy buffer! Keep automating your savings."
    )

    return schemas.RiskAssessment(
        health_score=round(health_score, 1),
        emergency_months=emergency_months,
        recommendation=recommendation,
    )
