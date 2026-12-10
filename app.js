(() => {
  const monthPicker = document.querySelector("#monthPicker");
  const incomeInput = document.querySelector("#incomeInput");
  const savingsInput = document.querySelector("#savingsInput");
  const savingsType = document.querySelector("#savingsType");
  const expenseForm = document.querySelector("#expenseForm");
  const expenseName = document.querySelector("#expenseName");
  const expenseType = document.querySelector("#expenseType");
  const expenseAmount = document.querySelector("#expenseAmount");
  const expenseList = document.querySelector("#expenseList");
  const liveRegion = document.querySelector("#liveRegion");
  const currency = new Intl.NumberFormat(undefined, {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0
  });
  const preciseCurrency = new Intl.NumberFormat(undefined, {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });

  const now = new Date();
  const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  monthPicker.value = currentMonth;

  function makeStarterMonth() {
    return {
      income: 5200,
      savings: 600,
      savingsType: "Investment",
      expenses: [
        { id: createId(), name: "Rent", type: "fixed", amount: 1650 },
        { id: createId(), name: "Groceries", type: "variable", amount: 470 },
        { id: createId(), name: "Dining out", type: "variable", amount: 230 },
        { id: createId(), name: "Car payment", type: "fixed", amount: 320 },
        { id: createId(), name: "Transportation", type: "variable", amount: 140 },
        { id: createId(), name: "Internet & phone", type: "fixed", amount: 120 },
        { id: createId(), name: "Subscriptions", type: "fixed", amount: 58 },
        { id: createId(), name: "Health & wellness", type: "variable", amount: 85 }
      ]
    };
  }

  function createId() {
    return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
  }

  let months = {};
  let month = currentMonth;
  let data;

  async function readStoredData() {
    try {
      const response = await fetch("/api/months");
      if (!response.ok) throw new Error("The Python server could not load saved data.");
      const parsed = await response.json();
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        throw new Error("Saved finance data has an invalid shape.");
      }
      return parsed;
    } catch (error) {
      console.error("Could not load saved finance data.", error);
      liveRegion.textContent = "Could not load your saved data. A starter month was loaded.";
      return { [currentMonth]: makeStarterMonth() };
    }
  }

  function blankMonth() {
    return { income: 0, savings: 0, savingsType: "Investment", expenses: [] };
  }

  async function save() {
    try {
      const response = await fetch(`/api/months/${encodeURIComponent(month)}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
      });
      if (!response.ok) throw new Error("The Python server could not save data.");
    } catch (error) {
      console.error("Could not save finance data.", error);
      liveRegion.textContent = "Your changes could not be saved.";
    }
  }

  function money(amount) {
    return currency.format(amount);
  }

  function render() {
    data = months[month] ?? (months[month] = blankMonth());
    incomeInput.value = data.income || "";
    savingsInput.value = data.savings || "";
    savingsType.value = data.savingsType || "Investment";
    const savingsNotes = {
      Investment: "A steady contribution can help you invest in your future.",
      "Savings account": "A little set aside now can build a handy safety net.",
      Donation: "Your generosity is part of your plan, too."
    };
    document.querySelector("#savingsNote").textContent =
      savingsNotes[data.savingsType] ?? savingsNotes.Investment;

    const expenses = data.expenses.reduce((total, expense) => total + expense.amount, 0);
    const fixed = data.expenses.filter((expense) => expense.type === "fixed").reduce((total, expense) => total + expense.amount, 0);
    const variable = expenses - fixed;
    const leftover = data.income - expenses - data.savings;
    const spendingShare = data.income > 0 ? Math.min((expenses / data.income) * 100, 100) : 0;
    const fixedShare = expenses > 0 ? (fixed / expenses) * spendingShare : 0;
    const variableShare = expenses > 0 ? (variable / expenses) * spendingShare : 0;

    document.querySelector("#leftoverAmount").textContent = money(leftover);
    document.querySelector("#incomeSummary").textContent = money(data.income);
    document.querySelector("#expensesSummary").textContent = money(expenses);
    document.querySelector("#savingsSummary").textContent = money(data.savings);
    const balanceStatus = document.querySelector(".balance-status");
    balanceStatus.innerHTML = leftover < 0
      ? "<span></span> Needs a tweak"
      : "<span></span> Looking good";
    balanceStatus.classList.toggle("needs-tweak", leftover < 0);
    document.querySelector("#spendingTotal").textContent = money(expenses);
    document.querySelector("#fixedSummary").textContent = money(fixed);
    document.querySelector("#variableSummary").textContent = money(variable);
    document.querySelector("#fixedProgress").style.width = `${fixedShare}%`;
    document.querySelector("#variableProgress").style.width = `${variableShare}%`;
    document.querySelector(".spending-progress").setAttribute(
      "aria-label",
      `${spendingShare.toFixed(0)}% of take-home income is used by expenses`
    );
    document.querySelector("#expenseCount").textContent = String(data.expenses.length);
    renderExpenses();
    renderSuggestion(leftover);
  }

  function renderExpenses() {
    expenseList.replaceChildren();
    if (data.expenses.length === 0) {
      const empty = document.createElement("p");
      empty.className = "empty-expenses";
      empty.textContent = "No expenses yet. Add one below to get started.";
      expenseList.append(empty);
      return;
    }

    const sortedExpenses = [...data.expenses].sort((a, b) => b.amount - a.amount);
    for (const expense of sortedExpenses) {
      const row = document.createElement("div");
      row.className = "expense-row";

      const name = document.createElement("div");
      name.className = "expense-name";
      const symbol = document.createElement("span");
      symbol.className = "expense-symbol";
      symbol.setAttribute("aria-hidden", "true");
      symbol.textContent = expense.name.trim().charAt(0).toUpperCase();
      const label = document.createElement("span");
      label.className = "expense-name-text";
      label.textContent = expense.name;
      name.append(symbol, label);

      const type = document.createElement("span");
      type.className = `type-pill ${expense.type}`;
      type.textContent = expense.type === "fixed" ? "Fixed" : "Variable";

      const amount = document.createElement("span");
      amount.className = "expense-amount";
      amount.textContent = money(expense.amount);

      const remove = document.createElement("button");
      remove.className = "remove-expense";
      remove.type = "button";
      remove.textContent = "×";
      remove.setAttribute("aria-label", `Remove ${expense.name}`);
      remove.addEventListener("click", () => {
        data.expenses = data.expenses.filter((item) => item.id !== expense.id);
        save();
        render();
        liveRegion.textContent = `${expense.name} removed.`;
      });

      row.append(name, type, amount, remove);
      expenseList.append(row);
    }
  }

  function renderSuggestion(leftover) {
    const title = document.querySelector("#suggestionTitle");
    const text = document.querySelector("#suggestionText");
    const footnote = document.querySelector("#suggestionFootnote");
    const largest = [...data.expenses].sort((a, b) => b.amount - a.amount)[0];
    const largestVariable = data.expenses
      .filter((expense) => expense.type === "variable")
      .sort((a, b) => b.amount - a.amount)[0];

    if (data.income === 0 && data.expenses.length === 0) {
      title.textContent = "Your money has potential.";
      text.textContent = "Add your income and expenses to get a thoughtful suggestion for your month.";
      footnote.textContent = "A small change can make a big difference.";
      return;
    }

    if (leftover < 0) {
      title.textContent = "Let's give your budget some breathing room.";
      text.textContent = `You're planning ${money(Math.abs(leftover))} more than your take-home income. Start by reviewing ${largest?.name ?? "your expenses"} and your savings contribution.`;
      footnote.textContent = "A small adjustment can help balance the month.";
      return;
    }

    if (largestVariable) {
      const trimAmount = largestVariable.amount * 0.1;
      title.textContent = `A little room in ${largestVariable.name.toLowerCase()}.`;
      text.textContent = `${largestVariable.name} is your biggest flexible expense at ${money(largestVariable.amount)}. Cutting it by 10% could free up ${preciseCurrency.format(trimAmount)} this month.`;
      footnote.textContent = largest && largest.type === "fixed"
        ? `${largest.name} is your largest bill at ${money(largest.amount)}.`
        : "Small changes are easier to stick with.";
      return;
    }

    if (largest) {
      title.textContent = "Take a look at your biggest bill.";
      text.textContent = `${largest.name} is your largest expense at ${money(largest.amount)}. Checking in on recurring costs can reveal room to save.`;
      footnote.textContent = "Your plan is a great place to start.";
      return;
    }

    title.textContent = "There's room to make a plan.";
    text.textContent = `You have ${money(leftover)} unassigned after your savings plan. Consider giving some of it a goal.`;
    footnote.textContent = "Your future self might thank you.";
  }

  function updateNumber(input, key) {
    const amount = Number(input.value);
    data[key] = Number.isFinite(amount) && amount >= 0 ? amount : 0;
    save();
    render();
  }

  incomeInput.addEventListener("input", () => updateNumber(incomeInput, "income"));
  savingsInput.addEventListener("input", () => updateNumber(savingsInput, "savings"));
  savingsType.addEventListener("change", () => {
    data.savingsType = savingsType.value;
    save();
    render();
  });
  monthPicker.addEventListener("change", () => {
    if (!monthPicker.value) return;
    month = monthPicker.value;
    render();
    save();
  });
  expenseForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const name = expenseName.value.trim();
    const amount = Number(expenseAmount.value);
    if (!name || !Number.isFinite(amount) || amount <= 0) {
      liveRegion.textContent = "Enter an expense name and an amount greater than zero.";
      return;
    }
    data.expenses.push({ id: createId(), name, type: expenseType.value, amount });
    save();
    render();
    expenseForm.reset();
    expenseName.focus();
    liveRegion.textContent = `${name} added.`;
  });

  async function start() {
    months = await readStoredData();
    monthPicker.value = currentMonth;
    render();
  }

  start();
})();
