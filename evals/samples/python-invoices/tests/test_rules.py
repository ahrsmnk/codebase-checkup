from datetime import date
from decimal import Decimal

from invoices.rules import due_date, net_amount, tax_amount


def test_due_date():
    assert due_date(date(2027, 3, 10)) == date(2027, 4, 10)


def test_amounts():
    assert net_amount(Decimal("200.00"), Decimal("10")) == Decimal("180.00")
    assert tax_amount(Decimal("180.00"), 20) == Decimal("36.0")
