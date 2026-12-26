import hashlib
import logging
from datetime import date
from decimal import Decimal
from pathlib import Path
from typing import Annotated

from fastapi import Depends, FastAPI, Header, HTTPException
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field
from sqlalchemy import func, select, text
from sqlalchemy.orm import Session

from invoices.database import session
from invoices.models import Company, Customer, Invoice
from invoices.rules import due_date, net_amount, tax_amount
from invoices.tax import tax_percent

FILES = Path("files")
MONTHLY_REPORT = text(
    "SELECT strftime('%m', issued) AS month, SUM(net) AS net FROM invoices "
    "WHERE company_id = :company AND strftime('%Y', issued) = :year GROUP BY month ORDER BY month"
)

app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
log = logging.getLogger("invoices")

Database = Annotated[Session, Depends(session)]


def current_company(database: Database, authorization: Annotated[str, Header()] = "") -> Company:
    token = authorization.removeprefix("Bearer ")
    company = database.scalar(select(Company).where(Company.token_hash == hashlib.sha256(token.encode()).hexdigest()))
    if company is None:
        raise HTTPException(401, "sign in")
    return company


CurrentCompany = Annotated[Company, Depends(current_company)]


class NewInvoice(BaseModel):
    customer_id: int
    amount: Decimal = Field(gt=0, max_digits=10, decimal_places=2)
    issued: date
    discount_percent: Decimal | None = Field(None, ge=0, le=100)


class InvoiceView(BaseModel):
    id: int
    number: int
    issued: date
    due: date
    net: Decimal
    tax: Decimal
    paid: Decimal


class PaymentLine(BaseModel):
    number: int
    amount: Decimal = Field(gt=0, max_digits=10, decimal_places=2)


@app.get("/status")
def status() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/invoices")
async def create_invoice(body: NewInvoice, company: CurrentCompany, database: Database) -> InvoiceView:
    customer = database.scalar(select(Customer).where(Customer.id == body.customer_id, Customer.company_id == company.id))
    if customer is None:
        raise HTTPException(404, "no such customer")
    discount = body.discount_percent or customer.discount_percent
    net = net_amount(body.amount, discount)
    tax = tax_amount(net, await tax_percent(customer.country))
    last_number = database.scalar(select(func.max(Invoice.number)).where(Invoice.company_id == company.id)) or 0
    invoice = Invoice(
        company_id=company.id,
        customer_id=customer.id,
        number=last_number + 1,
        issued=body.issued,
        due=due_date(body.issued),
        net=net,
        tax=tax,
        paid=Decimal(0),
    )
    database.add(invoice)
    database.commit()
    return InvoiceView.model_validate(invoice, from_attributes=True)


@app.get("/invoices/{invoice_id}")
def get_invoice(invoice_id: int, database: Database, _: CurrentCompany) -> InvoiceView:
    invoice = database.get(Invoice, invoice_id)
    if invoice is None:
        raise HTTPException(404, "no such invoice")
    return InvoiceView.model_validate(invoice, from_attributes=True)


@app.get("/attachments/{name:path}")
def get_attachment(name: str, company: CurrentCompany) -> FileResponse:
    path = FILES / str(company.id) / name
    if not path.is_file():
        raise HTTPException(404, "no such file")
    return FileResponse(path)


@app.get("/reports/{year}")
def monthly_report(year: int, company: CurrentCompany, database: Database) -> list[dict[str, str]]:
    rows = database.execute(MONTHLY_REPORT, {"company": company.id, "year": str(year)})
    return [{"month": row.month, "net": f"{row.net:.2f}"} for row in rows]


@app.post("/payments/import")
def import_payments(lines: list[PaymentLine], company: CurrentCompany, database: Database) -> dict[str, int]:
    for line in lines:
        try:
            invoice = database.scalars(
                select(Invoice).where(Invoice.company_id == company.id, Invoice.number == line.number).with_for_update()
            ).one()
            invoice.paid += line.amount
            database.commit()
        except Exception:
            database.rollback()
    return {"stored": len(lines)}
