from datetime import date

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from sqlalchemy.orm import Session

from backend import models, schemas
from backend.database import get_db
from backend.routers.auth import get_current_user
from backend.services.csv_parser import parse_csv, parse_pdf

router = APIRouter(prefix="/transactions", tags=["transactions"])


@router.get("", response_model=list[schemas.TransactionRead])
def list_transactions(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
    month: int | None = None,
    year: int | None = None,
):
    query = db.query(models.Transaction).filter(models.Transaction.user_id == current_user.id)
    if month and year:
        query = query.filter(models.Transaction.date.between(date(year, month, 1), date(year, month, 28)))
    return query.order_by(models.Transaction.date.desc()).all()


@router.post("", response_model=schemas.TransactionRead)
def create_transaction(
    transaction: schemas.TransactionCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    db_tx = models.Transaction(user_id=current_user.id, **transaction.model_dump())
    db.add(db_tx)
    db.commit()
    db.refresh(db_tx)
    return db_tx




@router.delete("")
def delete_all_transactions(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    """
    Delete all transactions for the current user.
    """
    db.query(models.Transaction).filter(models.Transaction.user_id == current_user.id).delete()
    db.commit()
    return {"status": "deleted all"}


@router.delete("/{transaction_id}")
def delete_transaction(
    transaction_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    tx = (
        db.query(models.Transaction)
        .filter(models.Transaction.user_id == current_user.id, models.Transaction.id == transaction_id)
        .first()
    )
    if not tx:
        raise HTTPException(status_code=404, detail="Transaction not found")
    db.delete(tx)
    db.commit()
    return {"status": "deleted"}


@router.post("/upload")
async def upload_transactions(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    filename = (file.filename or "").lower()
    if filename.endswith(".pdf"):
        contents = await file.read()
        count, transactions, opening_bal, closing_bal = parse_pdf(contents)
        
        # Update user balances if found
        if opening_bal > 0 or closing_bal > 0:
            current_user.opening_balance = opening_bal
            current_user.closing_balance = closing_bal
            db.add(current_user)
            
    elif filename.endswith(".csv"):
        # CSV parsing is kept simple for now
        contents = await file.read()
        decoded = contents.decode("utf-8")
        count, transactions = parse_csv(decoded)
    else:
        raise HTTPException(status_code=400, detail="Please upload a CSV or PDF statement")

    for tx in transactions:
        db_tx = models.Transaction(user_id=current_user.id, **tx)
        db.add(db_tx)
    db.commit()
    return {"imported": count}
