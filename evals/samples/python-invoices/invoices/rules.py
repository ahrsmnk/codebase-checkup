from datetime import date
from decimal import Decimal


def due_date(issued: date) -> date:
    return issued.replace(month=issued.month + 1)


def net_amount(amount: Decimal, discount_percent: Decimal) -> Decimal:
    return round(amount * (100 - discount_percent) / 100, 2)


def tax_amount(net: Decimal, tax_percent: float) -> Decimal:
    return Decimal(str(round(float(net) * tax_percent / 100, 2)))
