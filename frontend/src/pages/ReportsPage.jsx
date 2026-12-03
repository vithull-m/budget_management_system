import { useEffect, useState } from "react";
import SummaryCard from "../components/SummaryCard";
import MonthlyCharts from "../components/MonthlyCharts";
import { getMonthlyReport } from "../services/reportService";
import { formatCurrency, MONTH_OPTIONS } from "../utils/format";

function ReportsPage() {
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    setLoading(true);
    setError("");
    getMonthlyReport(month, year)
      .then((data) => setReport(data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [month, year]);

  return (
    <main className="page-container">
      <div className="page-header">
        <div>
          <h1>Monthly Reports &amp; Charts</h1>
          <p className="page-subtitle">
            Analyze monthly income, expense categories, and 6-month spending trends.
          </p>
        </div>

        <div className="form-actions">
          <select
            aria-label="Report month"
            className="form-control"
            style={{ width: "auto" }}
            value={month}
            onChange={(e) => setMonth(Number(e.target.value))}
          >
            {MONTH_OPTIONS.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>
          <input
            aria-label="Report year"
            type="number"
            className="form-control"
            style={{ width: "100px" }}
            value={year}
            min="2000"
            max="2100"
            onChange={(e) => setYear(Number(e.target.value))}
          />
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <p className="empty-state">Generating monthly report...</p>
      ) : report ? (
        <>
          <section className="stats-grid">
            <SummaryCard
              label="Monthly Income"
              value={formatCurrency(report.summary.totalIncome)}
              variant="income"
            />
            <SummaryCard
              label="Monthly Expenses"
              value={formatCurrency(report.summary.totalExpense)}
              variant="expense"
            />
            <SummaryCard
              label="Net Monthly Savings"
              value={formatCurrency(report.summary.netSavings)}
              variant={report.summary.netSavings < 0 ? "warning" : ""}
            />
          </section>

          <MonthlyCharts
            monthlyTrend={report.monthlyTrend}
            expensesByCategory={report.expensesByCategory}
          />

          <section className="card">
            <h2 className="card-title">Income Breakdown by Category</h2>
            {report.incomeByCategory.length === 0 ? (
              <p className="empty-state">No income recorded for this month.</p>
            ) : (
              <div className="table-responsive">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Category</th>
                      <th>Transactions</th>
                      <th>Amount</th>
                      <th>Share</th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.incomeByCategory.map((item) => (
                      <tr key={item.categoryId || item.categoryName}>
                        <td>{item.categoryName}</td>
                        <td>{item.count}</td>
                        <td className="text-income">{formatCurrency(item.totalAmount)}</td>
                        <td>{item.percentage}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      ) : null}
    </main>
  );
}

export default ReportsPage;
