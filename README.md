# Monday — Monthly Finance Tracker

A simple, responsive monthly finance tracker that runs in your browser. Track take-home income, fixed and variable expenses, and a monthly plan for an investment, savings account, or donation. The overview calculates what's left and suggests ways to adjust your largest flexible expenses.

## Main Features
**Monthly Income & Expense Tracking:** Enter take-home pay, categorize expenses as fixed or variable, and track a monthly savings/investment plan.
**Automatic Leftover Calculation & Suggestions:** Calculates remaining funds after expenses and savings, and highlights ways to adjust flexible spending.
**Persistent Server Storage (`months.json`):** Saves and loads financial data by month (`YYYY-MM`) using a Python standard library HTTP server.
**Data Validation & Summary Endpoint:** Validates incoming financial figures and non-empty expense names, and provides a `/api/summary` endpoint for monthly totals.

## Run the Python version

```bash
python3 app.py
```

Then open http://127.0.0.1:8000.

The app uses only the Python standard library. Data is saved on the server in `months.json`, organized by month. The first visit includes sample figures you can edit or remove.
