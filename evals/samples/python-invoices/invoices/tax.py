import os

import requests


async def tax_percent(country: str) -> float:
    answer = requests.get(f"{os.environ['TAX_URL']}/rates/{country}")
    answer.raise_for_status()
    return answer.json()["percent"]
