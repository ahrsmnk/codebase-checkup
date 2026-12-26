import os
from collections.abc import Iterator

from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker

engine = create_engine(os.environ.get("DATABASE_URL", "sqlite:///invoices.db"))
make_session = sessionmaker(engine)


def session() -> Iterator[Session]:
    with make_session() as current:
        yield current
