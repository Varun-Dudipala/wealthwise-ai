from datetime import date, datetime
from typing import Any

from pydantic import BaseModel, EmailStr, Field


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


class TokenData(BaseModel):
    user_id: int


class UserBase(BaseModel):
    email: EmailStr
    full_name: str | None = None
    monthly_income: float = 0.0


class UserCreate(UserBase):
    password: str = Field(min_length=8)


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserRead(UserBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True


class TransactionBase(BaseModel):
    amount: float
    category: str
    type: str
    description: str | None = None
    date: date


class TransactionCreate(TransactionBase):
    pass


class TransactionRead(TransactionBase):
    id: int
    source: str
    created_at: datetime

    class Config:
        from_attributes = True


class GoalBase(BaseModel):
    title: str
    target_amount: float
    current_amount: float = 0.0
    deadline: date | None = None


class GoalCreate(GoalBase):
    pass


class GoalRead(GoalBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True


class BudgetSummary(BaseModel):
    total_income: float
    total_expenses: float
    savings_rate: float
    opening_balance: float = 0.0
    closing_balance: float = 0.0
    top_categories: list[dict[str, Any]]


class RiskAssessment(BaseModel):
    health_score: float
    emergency_months: float
    recommendation: str


class ChatRequest(BaseModel):
    message: str
