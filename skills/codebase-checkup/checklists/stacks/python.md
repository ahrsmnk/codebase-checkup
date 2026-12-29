---
detect: pyproject.toml, requirements*.txt, setup.py, Pipfile, uv.lock, poetry.lock, manage.py
---

# Python

First the common part, then only the frameworks that the project uses.

## Common
- **Routes**: list all with their permission check. Look for records that are loaded by ID with no owner or tenant filter.
- **Errors**: `except Exception` or a bare `except` that hides, `assert` for a rule or a permission (`-O` removes it), status 200 for a failure.
- **Types**: `Any`, `# type: ignore`, `cast`, functions without types in the costly flows. Does the type checker run in CI, and in which mode?
- **Values**: default arguments that can change, `or` for a default where 0 or an empty text is valid, a generator that is used 2 times.
- **Numbers and time**: `float` for money, `Decimal(float)`, `round` rounds a half to the even digit, `datetime.now()` and `utcnow()` without a zone, a mix of dates with and without a zone.
- **Async**: a blocking call (`requests`, a synchronous driver, `time.sleep`) in `async def`, a coroutine without `await`, `create_task` without a kept reference, one database session used in parallel.
- **Shared state**: module variables with data of a request, memory caches and locks with more than one worker process.
- **Outside calls**: `requests` without a `timeout`, a missing `raise_for_status`, repeats of requests that must not repeat, URLs from outside.
- **SQLAlchemy**: a session with the wrong lifetime, no rollback after an error, lazy loading for each row or in async code, `text()` with text from outside, a commit in the middle of an operation. Alembic: several heads, differences between the models and the migrations.
- **Security**: `pickle`, `yaml.load`, `eval`, `subprocess` with `shell=True`, templates from text of the user, paths from outside, archives that write outside the folder, `random` for tokens, `hashlib` for passwords, `re` with repeats that overlap on text from outside, `verify=False`.
- **Jobs** (Celery, RQ, Dramatiq, APScheduler): tasks that are not safe to repeat, a task that starts before the transaction ends, no time limit, objects in place of IDs as arguments, results and errors that nobody reads, a scheduler that runs in each worker, `acks_late` and the visibility timeout.
- **Packages**: no lock file or no hashes, a range without an upper limit in an application, a second index without a source for each package.
- **Commands**: a virtual environment in the work folder, never the Python of the system. Install with the tool of the lock file (`uv sync --frozen`, `poetry sync`, `pip install --require-hashes`). A source package runs code at installation: use `--only-binary :all:` or the same option of the tool first, and say which packages failed. Then `pytest`, `ruff check`, `mypy` or `pyright` as the project configures them, `pip list --outdated`, and `pip-audit` or `osv-scanner` if they are installed.

## Django, Django REST Framework
- `python manage.py check --deploy` and `makemigrations --check --dry-run`, with dummy settings and no real database. `DEBUG`, `ALLOWED_HOSTS`, `SECRET_KEY`, secure cookies.
- Views without `login_required` or a permission class, `DEFAULT_PERMISSION_CLASSES`, `get_queryset` without the owner, `fields = "__all__"`, `csrf_exempt`, `mark_safe`, `.raw()` and `.extra()`.
- A query for each row (`select_related`, `prefetch_related`), `get_or_create` without a unique rule, read and save without `F()` or `select_for_update`, `transaction.atomic` that catches its own error, side effects outside `on_commit`.
- `QuerySet.update`, `bulk_create`, and SQL do not call `save` or the signals: which rule is lost? Migrations with `RunPython` on large tables or without a way back.

## FastAPI, Starlette
- Routers and routes without the sign-in dependency. No `response_model`: does the answer show internal fields?
- `def` and `async def`: which routes block the event loop, and which use up the thread pool?
- Pydantic: conversion that is not wanted, `extra` fields, `exclude_unset` in partial updates, rules of the installed major version.
- `BackgroundTasks` for work that must not be lost. Dependencies with `yield`: when does the transaction end, before or after the answer? CORS with each origin and credentials. Is the public documentation on purpose?

## Flask
- `debug=True`, the development server in production, `SECRET_KEY` in the code, no CSRF protection for forms with cookies, no input schema.
- Decorators in the wrong order: a sign-in check **above** `@app.route` does not protect the route. Blueprints without the check of their neighbors.
- Work in a thread without the application context, extensions without maintenance.
