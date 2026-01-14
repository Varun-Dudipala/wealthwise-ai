from __future__ import annotations

import csv
import io
import re
from datetime import date, datetime

import pdfplumber

CATEGORY_KEYWORDS = {
    "food": {"restaurant", "uber eats", "coffee", "grocery", "dining"},
    "transport": {"uber", "lyft", "gas", "metro", "transit"},
    "entertainment": {"netflix", "spotify", "movie", "game", "concert"},
    "housing": {"rent", "airbnb", "mortgage"},
    "utilities": {"electric", "water", "wifi", "internet", "utility"},
    "transfer": {"online transfer", "transfer to", "transfer from", "payment to chase card", "payment from"},
}

DATE_FORMATS = ("%Y-%m-%d", "%m/%d/%Y", "%m/%d/%y")
DATE_PATTERN = re.compile(r"\d{1,2}[/-]\d{1,2}[/-]\d{2,4}")


# 1) Try standard "Date Desc Amount Balance"
# 2) Try "Date Desc Amount" (Balance optional)
# 3) Handle varying whitespace
# 4) Handle dates without year (MM/DD)
LINE_REGEX = re.compile(
    r"^(?P<date>\d{1,2}[/-]\d{1,2}(?:[/-]\d{2,4})?)\s+"  # Year is now optional
    r"(?P<description>.+?)\s+"
    r"(?P<amount>-?\(?\$?[\d,]+(?:\.\d{2})?\)?)"
    r"(?:\s+(?P<balance>-?\$?[\d,]+(?:\.\d{2})?))?$"
)


def infer_category(description: str) -> str:
    description_lower = description.lower()
    for category, keywords in CATEGORY_KEYWORDS.items():
        if any(keyword in description_lower for keyword in keywords):
            return category
    return "other"


def _parse_date(value: str | None) -> date:
    if not value:
        return date.today()
        
    today = date.today()
    
    # Try formats with year first
    for fmt in DATE_FORMATS:
        try:
            dt = datetime.strptime(value, fmt)
            return dt.date()
        except ValueError:
            continue
            
    # Try formats without year (MM/DD)
    # We assume the transaction is from the current year or last year
    # A better approach would be to extract the statement period from the PDF,
    # but for now, we'll use a heuristic.
    short_formats = ("%m/%d", "%m-%d")
    for fmt in short_formats:
        try:
            dt = datetime.strptime(value, fmt)
            # Default to current year
            dt = dt.replace(year=today.year)
            # If the resulting date is in the future, it might be from last year 
            # (e.g. parsing a Dec stmt in Jan), but this is a rough heuristic.
            # For this demo, assuming current year is fine.
            return dt.date()
        except ValueError:
            continue
            
    return today


def _parse_amount(value: str) -> float:
    if not value:
        return 0.0
    cleaned = value.replace("$", "").replace(",", "").replace("cr", "").replace("CR", "").strip()
    if cleaned.startswith("(") and cleaned.endswith(")"):
        cleaned = f"-{cleaned[1:-1]}"
    try:
        return float(cleaned)
    except ValueError:
        return 0.0


def parse_csv(file_bytes: bytes) -> list[dict]:
    decoded = file_bytes.decode("utf-8")
    reader = csv.DictReader(io.StringIO(decoded))
    transactions: list[dict] = []
    for row in reader:
        description = row.get("description") or row.get("Description") or "Imported"
        amount_raw = row.get("amount") or row.get("Amount") or "0"
        type_raw = row.get("type") or row.get("Type") or "expense"
        date_raw = row.get("date") or row.get("Date")
        amount = _parse_amount(str(amount_raw))
        parsed_date = _parse_date(date_raw)

        transactions.append(
            {
                "amount": abs(amount),
                "type": type_raw.lower() if amount >= 0 else "expense",
                "category": infer_category(description),
                "description": description,
                "date": parsed_date,
                "source": "csv",
            }
        )
    return transactions


def _line_to_transaction(line: str) -> dict | None:
    match = LINE_REGEX.match(line)
    if not match:
        return None
    description = match.group("description").strip()
    
    # Filter out common header/footer noise that might match the regex
    if description.lower() in ("beginning balance", "ending balance", "total", "amount", "balance"):
        return None
        
    amount = _parse_amount(match.group("amount"))
    # If amount is 0, it might be a meaningful 0 transaction, but usually it's noise in PDFs
    if amount == 0.0:
        return None
        
    return {
        "amount": abs(amount),
        "type": "income" if amount >= 0 else "expense",
        "category": infer_category(description),
        "description": description,
        "date": _parse_date(match.group("date")),
        "source": "pdf",
    }


def parse_pdf(file_bytes: bytes) -> tuple[int, list[dict], float, float]:
    """
    Parses a PDF file bytes and returns a tuple of:
    (number_of_transactions, list_of_transaction_dicts, opening_balance, closing_balance)
    """
    transactions = []
    opening_balance = 0.0
    closing_balance = 0.0
    seen: set[tuple[str, str, float]] = set() # Keep track of seen transactions to avoid duplicates

    with pdfplumber.open(io.BytesIO(file_bytes)) as pdf:
        full_text = ""
        for page in pdf.pages:
            # Try layout=True first, it preserves visual structure which helps with table rows
            text = page.extract_text(layout=True)
            if not text:
                text = page.extract_text() or ""
            
            full_text += text + "\n" # Accumulate text for balance extraction later
            
            # Process transactions for the current page
            pending_line: str | None = None
            for raw_line in text.splitlines():
                line = raw_line.strip()
                if not line:
                    continue
                
                # Pre-cleaning: Remove common Chase year headers like "2024" floating around
                if line.isdigit() and len(line) == 4:
                    continue

                tx = _line_to_transaction(line)
                if tx:
                    key = (tx["date"].isoformat(), tx["description"], tx["amount"])
                    if key not in seen:
                        seen.add(key)
                        transactions.append(tx)
                    pending_line = None
                else:
                    # Some descriptions wrap to the next line; append to last tx
                    # But be careful not to merge unrelated lines. 
                    # Only merge if the previous line was a transaction and this line DOES NOT look like a date.
                    if transactions and not DATE_PATTERN.match(line.split()[0]):
                        # Heuristic: If it's short or looks like a continuation
                        transactions[-1]["description"] = (
                            transactions[-1]["description"] + " " + line.strip()
                        )
                    pending_line = line

        # Regex for balances. Chase typically handles this at the summary section.
        try:
            # Flexible regex to catch "Beginning Balance $X,XXX.XX"
            bg_match = re.search(r"Beginning Balance\s+\$([\d,]+\.\d{2})", full_text)
            if bg_match:
                opening_balance = float(bg_match.group(1).replace(",", ""))
            
            end_match = re.search(r"Ending Balance\s+\$([\d,]+\.\d{2})", full_text)
            if end_match:
                closing_balance = float(end_match.group(1).replace(",", ""))
        except Exception:
            pass

    return len(transactions), transactions, opening_balance, closing_balance
