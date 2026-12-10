#!/usr/bin/env python3
"""Python web server for the Monday monthly finance tracker."""
# ==============================================================================
# AI DEVELOPMENT LOG
# ==============================================================================
# Copilot Prompt 1: I want to build a monthly personal finance tracker web app called Monday with a Python backend that saves data to a JSON file. Help me plan it out.
# Copilot Prompt 2: Write a Python server using ThreadingHTTPServer that serves index.html, styles.css, and app.js and saves data to months.json.
# Copilot Prompt 3: Explain how the ThreadingHTTPServer and do_PUT method save changes to months.json.
# Copilot Prompt 4: What edge cases could break valid_month_data when someone submits bad JSON?
# Copilot Prompt 5: Help me test my /api/months endpoint with different inputs to make sure error handling works.
#
# One problem or bug I encountered: When restarting the server in Codespaces, Python crashed with "OSError: [Errno 98] Address already in use" on port 8000.
# How I fixed it: I stopped the older background server process using port 8000 before starting app.py again.
# One change I made myself without Copilot: I updated the starter_month() income and savings figures to match a realistic student budget ($1,800 income and $20 savings), added a .strip() check in valid_month_data() to reject blank expense names, and added a /api/summary GET endpoint to calculate monthly totals and leftover funds.
# One feature of my project that I am most proud of: Automatically validating and saving each month's income, fixed/variable expenses, and savings plan to months.json so data persists across page reloads.
#
# ==============================================================================
# PROGRAM EXPLANATION
# ==============================================================================
# 1. What does your program do?
# Answer: My program is a monthly personal finance tracker called "Monday." It runs a Python web server that lets users enter their monthly take-home income, track fixed and variable expenses, set a savings plan, view a summary of remaining funds, and automatically save all data to a local months.json file.
#
# 2. Explain two important functions in your program:
# Answer: `read_months()` checks if `months.json` exists and loads the saved financial records, or generates default starter data if the file is missing or corrupted. `valid_month_data()` checks incoming month data before saving to ensure income, savings, and expenses are valid non-negative numbers and that expense names are not blank.
#
# 3. What was one problem you encountered while building the project?
# Answer: While testing updates to `app.py`, I ran into `OSError: [Errno 98] Address already in use` because a previous instance of the server was still occupying port 8000. I also noticed changes to `app.py` did not appear in the browser until I saved the file and restarted the server. I resolved both by stopping the old process and restarting `python app.py`.
#
# 4. What did Copilot help you with the most?
# Answer: Copilot helped me the most with setting up the Python `ThreadingHTTPServer` and handling `do_GET` and `do_PUT` routes so the frontend HTML/JS interface could read and update data in `months.json`.
# ==============================================================================
from __future__ import annotations

import json
import mimetypes
import re
from datetime import datetime
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlparse


ROOT = Path(__file__).resolve().parent
DATA_FILE = ROOT / "months.json"
MONTH_PATTERN = re.compile(r"^\d{4}-\d{2}$")


def blank_month() -> dict:
    return {
        "income": 0,
        "savings": 0,
        "savingsType": "Investment",
        "expenses": [],
    }


def starter_month() -> dict:
    now = datetime.now()
    current = f"{now.year}-{now.month:02d}"
    return {
        current: {
            "income": 1800,
            "savings": 20,
            "savingsType": "Investment",
            "expenses": [
                {"id": "rent", "name": "Rent", "type": "fixed", "amount": 1650},
                {"id": "groceries", "name": "Groceries", "type": "variable", "amount": 470},
                {"id": "dining", "name": "Dining out", "type": "variable", "amount": 230},
                {"id": "car", "name": "Car payment", "type": "fixed", "amount": 320},
                {"id": "transport", "name": "Transportation", "type": "variable", "amount": 140},
                {"id": "internet", "name": "Internet & phone", "type": "fixed", "amount": 120},
                {"id": "subscriptions", "name": "Subscriptions", "type": "fixed", "amount": 58},
                {"id": "health", "name": "Health & wellness", "type": "variable", "amount": 85},
            ],
        }
    }


def read_months() -> dict:
    if not DATA_FILE.exists():
        months = starter_month()
        write_months(months)
        return months
    try:
        parsed = json.loads(DATA_FILE.read_text(encoding="utf-8"))
        if isinstance(parsed, dict):
            return parsed
    except (json.JSONDecodeError, OSError):
        pass
    months = starter_month()
    write_months(months)
    return months


def write_months(months: dict) -> None:
    DATA_FILE.write_text(json.dumps(months, indent=2), encoding="utf-8")


def valid_month_data(value: object) -> bool:
    if not isinstance(value, dict):
        return False
    income = value.get("income", 0)
    savings = value.get("savings", 0)
    expenses = value.get("expenses", [])
    if not isinstance(income, (int, float)) or income < 0:
        return False
    if not isinstance(savings, (int, float)) or savings < 0:
        return False
    if not isinstance(expenses, list):
        return False
    for expense in expenses:
        if not isinstance(expense, dict):
            return False
        if not isinstance(expense.get("name"), str):
            return False
        if not expense.get("name").strip(): 
            return False
        if expense.get("type") not in ("fixed", "variable"):
            return False
        amount = expense.get("amount")
        if not isinstance(amount, (int, float)) or amount < 0:
            return False
    return True


class MondayHandler(BaseHTTPRequestHandler):
    server_version = "MondayPython/1.0"

    def send_json(self, status: int, payload: object) -> None:
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self) -> None:
        path = unquote(urlparse(self.path).path)
        if path == "/api/months":
            self.send_json(200, read_months())
            return
        if path == "/api/summary":
            months = read_months()
            summary = {}
            for month, data in months.items():
                total_expenses = sum(item["amount"] for item in data.get("expenses", []))
                leftover = data.get("income", 0) - total_expenses - data.get("savings", 0)
                summary[month] = {
                    "income": data.get("income", 0),
                    "total_expenses": total_expenses,
                    "savings": data.get("savings", 0),
                    "leftover": leftover,
                }
            self.send_json(200, summary)
            return
        if path == "/":
            path = "/index.html"

        relative = Path(path.lstrip("/"))
        file_path = (ROOT / relative).resolve()
        if ROOT not in file_path.parents and file_path != ROOT:
            self.send_json(403, {"error": "Forbidden"})
            return
        if not file_path.is_file():
            self.send_json(404, {"error": "Not found"})
            return

        content = file_path.read_bytes()
        content_type = mimetypes.guess_type(file_path.name)[0] or "application/octet-stream"
        self.send_response(200)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(content)))
        self.end_headers()
        self.wfile.write(content)

    def do_PUT(self) -> None:
        path = unquote(urlparse(self.path).path)
        prefix = "/api/months/"
        if not path.startswith(prefix):
            self.send_json(404, {"error": "Not found"})
            return

        month = path[len(prefix):]
        if not MONTH_PATTERN.fullmatch(month):
            self.send_json(400, {"error": "Month must use YYYY-MM format"})
            return

        try:
            length = int(self.headers.get("Content-Length", "0"))
            payload = json.loads(self.rfile.read(length).decode("utf-8"))
        except (json.JSONDecodeError, UnicodeDecodeError, ValueError):
            self.send_json(400, {"error": "Invalid JSON"})
            return
        if not valid_month_data(payload):
            self.send_json(400, {"error": "Invalid month data"})
            return

        months = read_months()
        months[month] = payload
        write_months(months)
        self.send_json(200, payload)

    def log_message(self, format: str, *args: object) -> None:
        print(f"[Monday] {self.address_string()} - {format % args}")


if __name__ == "__main__":
    host = "127.0.0.1"
    port = 8000
    print(f"Monday is running at http://{host}:{port}")
    ThreadingHTTPServer((host, port), MondayHandler).serve_forever()
