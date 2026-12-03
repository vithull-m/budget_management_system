import { formatCurrency } from "../utils/format";

function MonthlyCharts({ monthlyTrend = [], expensesByCategory = [] }) {
  const maxTrendValue = Math.max(
    1,
    ...monthlyTrend.flatMap((item) => [item.income, item.expense])
  );

  return (
    <div className="two-col-grid">
      <div className="card">
        <h2 className="card-title">6-Month Income vs Expense Trend</h2>
        {monthlyTrend.length === 0 ? (
          <p className="empty-state">No trend data available.</p>
        ) : (
          <>
            <div className="bar-chart">
              {monthlyTrend.map((item) => {
                const incomeHeight = Math.round((item.income / maxTrendValue) * 150);
                const expenseHeight = Math.round((item.expense / maxTrendValue) * 150);
                return (
                  <div key={item.label} className="bar-group">
                    <div className="bars-pair">
                      <div
                        className="bar income"
                        style={{ height: `${incomeHeight}px` }}
                        title={`Income: ${formatCurrency(item.income)}`}
                      />
                      <div
                        className="bar expense"
                        style={{ height: `${expenseHeight}px` }}
                        title={`Expense: ${formatCurrency(item.expense)}`}
                      />
                    </div>
                    <span className="bar-label">{item.label.split(" ")[0]}</span>
                  </div>
                );
              })}
            </div>
            <div className="chart-legend">
              <span>
                <span className="legend-dot" style={{ backgroundColor: "var(--income-color)" }} />
                Income
              </span>
              <span>
                <span className="legend-dot" style={{ backgroundColor: "var(--expense-color)" }} />
                Expense
              </span>
            </div>
          </>
        )}
      </div>

      <div className="card">
        <h2 className="card-title">Monthly Expenses by Category</h2>
        {expensesByCategory.length === 0 ? (
          <p className="empty-state">No expenses recorded for this month.</p>
        ) : (
          <div>
            {expensesByCategory.map((item) => (
              <div key={item.categoryId || item.categoryName} style={{ marginBottom: "0.9rem" }}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: "0.9rem",
                  }}
                >
                  <span>{item.categoryName}</span>
                  <span>
                    {formatCurrency(item.totalAmount)} ({item.percentage}%)
                  </span>
                </div>
                <div className="progress-track">
                  <div
                    className="progress-fill danger"
                    style={{ width: `${Math.min(100, item.percentage)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default MonthlyCharts;
