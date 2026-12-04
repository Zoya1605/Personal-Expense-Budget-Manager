# Personal Expense & Budget Manager

A full-stack personal finance web application built with **HTML5, CSS3, JavaScript (ES6+), and PHP** for tracking daily expenses, managing monthly budgets, and analyzing spending across categories.

## Features

- **Full CRUD Operations:** Add, edit, and delete expense entries via a RESTful PHP JSON API (`GET`, `POST`, `PUT`, `DELETE`).
- **Real-Time Search, Filtering & Sorting:** Filter transactions by category, search by title/notes, and sort by date or amount dynamically without page reloads.
- **Interactive Budget KPIs:** Live tracking of Monthly Budget, Total Spent, Remaining Balance with progress bar indicator, and Top Spending Category.
- **Category Breakdown:** Visual horizontal progress bars showing percentage share per spending category.
- **Client & Server Validation:** Frontend JavaScript form validation paired with backend PHP input sanitization and HTTP status handling.
- **Graceful Local Fallback:** Automatically switches to browser `localStorage` if opened directly without a PHP server running.

## Tech Stack

- **Frontend:** HTML5, CSS3 (CSS Grid & Flexbox), Vanilla JavaScript (`Fetch API`)
- **Backend:** PHP 8+ REST API with JSON file persistence (`data/expenses.json`)

## Project Structure

```text
Personal-Expense-Budget-Manager/
├── index.html          # Main application dashboard & forms
├── style.css           # Responsive styling and KPI card layout
├── app.js              # Frontend state management, validation & Fetch CRUD
├── api.php             # PHP REST endpoint (GET, POST, PUT, DELETE)
├── data/
│   └── expenses.json   # Persistent JSON storage with sample records
└── README.md           # Project documentation
```

## How to Run Locally

1. **Using PHP Built-in Server (Recommended):**
   ```bash
   cd Personal-Expense-Budget-Manager
   php -S localhost:8000
   ```
   Open `http://localhost:8000` in your browser.

2. **Using XAMPP / WAMP / Laragon:**
   - Copy the `Personal-Expense-Budget-Manager` folder into `htdocs` (or `www`).
   - Start Apache and visit `http://localhost/Personal-Expense-Budget-Manager/`.
