let expenses = JSON.parse(localStorage.getItem("expenses")) || [];

// Elements
const expenseForm = document.getElementById("expense-form");
const expenseList = document.getElementById("expense-list");
const startDate = document.getElementById("start-date");
const endDate = document.getElementById("end-date");

const darkModeToggle = document.getElementById("darkModeToggle");

// Chart.js elements
const ctx = document.getElementById("expenseChart").getContext("2d");
const chartPeriodSelect = document.getElementById("chartPeriod");
let expenseChart = null;

// Modal elements
const editModal = document.getElementById("editModal");
const editForm = document.getElementById("editForm");
const editNameInput = document.getElementById("editName");
const editAmountInput = document.getElementById("editAmount");
const editDateInput = document.getElementById("editDate");
const closeBtn = document.querySelector(".closeBtn");

let currentEditIndex = null;

// Save to localStorage
function saveExpenses() {
  localStorage.setItem("expenses", JSON.stringify(expenses));
}

// Group expenses by date (filtered by date range if set)
function getFilteredExpenses() {
  const start = startDate.value;
  const end = endDate.value;

  if (!start && !end) return expenses;

  return expenses.filter(exp => {
    if (start && exp.date < start) return false;
    if (end && exp.date > end) return false;
    return true;
  });
}

// Render expenses grouped by date with totals
function renderExpenses() {
  const filtered = getFilteredExpenses();

  // Group by date
  const grouped = filtered.reduce((acc, exp) => {
    if (!acc[exp.date]) acc[exp.date] = [];
    acc[exp.date].push(exp);
    return acc;
  }, {});

  // Clear list
  expenseList.innerHTML = "";

  // Sort dates ascending
  Object.keys(grouped).sort().forEach(date => {
    const dailyExpenses = grouped[date];
    const total = dailyExpenses.reduce((sum, e) => sum + e.amount, 0);

    const dateHeader = document.createElement("div");
    dateHeader.className = "expense-date-group";
    dateHeader.textContent = `📅 ${date} — Total: ৳${total.toFixed(2)}`;
    expenseList.appendChild(dateHeader);

  dailyExpenses.forEach(exp => {
  const idx = expenses.indexOf(exp);
  const item = document.createElement("div");
  item.className = "expense-item";
  item.innerHTML = `
    <div class="expense-info">• ${exp.name} ৳${exp.amount.toFixed(2)}</div>
    <div class="expense-actions">
      <button onclick="editExpense(${idx})" aria-label="Edit expense">✏️</button>
      <button onclick="deleteExpense(${idx})" aria-label="Delete expense">🗑️</button>
    </div>
  `;
  expenseList.appendChild(item);
});

  });
}

// Add expense handler
function addExpense(e) {
  e.preventDefault();

  const name = document.getElementById("expense-name").value.trim();
  const amount = parseFloat(document.getElementById("expense-amount").value);
  const date = document.getElementById("expense-date").value;

  if (!name || isNaN(amount) || !date) {
    alert("Please fill all fields correctly.");
    return;
  }

  expenses.push({ name, amount, date });
  saveExpenses();
  expenseForm.reset();
  renderExpenses();
  renderChart(chartPeriodSelect.value);
  updateTotalAmount();
}

// Delete expense with confirmation
function deleteExpense(index) {
  if (confirm("Are you sure you want to delete this expense?")) {
    expenses.splice(index, 1);
    saveExpenses();
    renderExpenses();
    renderChart(chartPeriodSelect.value);
    updateTotalAmount();
  }
}

// Edit expense - open modal
function editExpense(index) {
  currentEditIndex = index;
  const exp = expenses[index];
  editNameInput.value = exp.name;
  editAmountInput.value = exp.amount;
  editDateInput.value = exp.date;
  editModal.style.display = "block";
}

// Close modal
function closeModal() {
  editModal.style.display = "none";
  currentEditIndex = null;
}

// Modal close handlers
closeBtn.onclick = closeModal;
window.onclick = function(event) {
  if (event.target === editModal) closeModal();
};

// Save edited expense
editForm.onsubmit = function(e) {
  e.preventDefault();

  const updatedName = editNameInput.value.trim();
  const updatedAmount = parseFloat(editAmountInput.value);
  const updatedDate = editDateInput.value;

  if (!updatedName || isNaN(updatedAmount) || !updatedDate) {
    alert("Please fill all fields correctly.");
    return;
  }

  expenses[currentEditIndex] = {
    name: updatedName,
    amount: updatedAmount,
    date: updatedDate,
  };

  saveExpenses();
  renderExpenses();
  renderChart(chartPeriodSelect.value);
  updateTotalAmount();
  closeModal();
};

// Chart functions

function getWeekNumber(d) {
  d = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(),0,1));
  return Math.ceil(((d - yearStart) / 86400000 + 1)/7);
}

function groupExpensesByPeriod(period) {
  const filtered = getFilteredExpenses();

  const grouped = {};

  filtered.forEach(exp => {
    let key;
    const date = new Date(exp.date);
    if (period === "day") {
      key = exp.date;
    } else if (period === "week") {
      const year = date.getFullYear();
      const week = getWeekNumber(date);
      key = `${year}-W${week}`;
    } else if (period === "month") {
      key = `${date.getFullYear()}-${(date.getMonth()+1).toString().padStart(2,"0")}`;
    }

    if (!grouped[key]) grouped[key] = 0;
    grouped[key] += exp.amount;
  });

  return grouped;
}

function renderChart(period = "month") {
  const grouped = groupExpensesByPeriod(period);
  const labels = Object.keys(grouped).sort();
  const data = labels.map(label => grouped[label]);

  if (expenseChart) expenseChart.destroy();

  expenseChart = new Chart(ctx, {
    type: "bar",
    data: {
      labels,
      datasets: [{
        label: `Expenses per ${period}`,
        data,
        backgroundColor: "rgba(54, 162, 235, 0.6)",
        borderColor: "rgba(54, 162, 235, 1)",
        borderWidth: 1,
        borderRadius: 5,
      }],
    },
    options: {
      scales: {
        y: {
          beginAtZero: true,
          ticks: {
            callback: value => `৳${value}`,
          },
        },
      },
      plugins: {
        legend: {
          display: true,
          labels: {
            font: { size: 14 },
          },
        },
        tooltip: {
          callbacks: {
            label: ctx => `৳${ctx.parsed.y.toFixed(2)}`,
          },
        },
      },
    },
  });
}

// Update total amount display based on filtered expenses
function updateTotalAmount() {
  const filtered = getFilteredExpenses();
  const total = filtered.reduce((sum, exp) => sum + exp.amount, 0);
  document.getElementById("totalAmount").textContent = `Total Amount: ৳${total.toFixed(2)}`;
}

// Dark mode toggle
function loadDarkMode() {
  if(localStorage.getItem('darkMode') === 'enabled'){
    document.body.classList.add('dark-mode');
    darkModeToggle.textContent = '☀️ Light Mode';
  }
}

function toggleDarkMode() {
  document.body.classList.toggle('dark-mode');
  if(document.body.classList.contains('dark-mode')){
    darkModeToggle.textContent = '☀️ Light Mode';
    localStorage.setItem('darkMode', 'enabled');
  } else {
    darkModeToggle.textContent = '🌙 Dark Mode';
    localStorage.setItem('darkMode', 'disabled');
  }
}

// Event listeners
expenseForm.addEventListener("submit", addExpense);
startDate.addEventListener("change", () => {
  renderExpenses();
  renderChart(chartPeriodSelect.value);
  updateTotalAmount();
});
endDate.addEventListener("change", () => {
  renderExpenses();
  renderChart(chartPeriodSelect.value);
  updateTotalAmount();
});
chartPeriodSelect.addEventListener("change", () => {
  renderChart(chartPeriodSelect.value);
});

darkModeToggle.addEventListener("click", toggleDarkMode);

loadDarkMode();
renderExpenses();
renderChart(chartPeriodSelect.value);
updateTotalAmount();
