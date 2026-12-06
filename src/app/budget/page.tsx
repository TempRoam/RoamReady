import Link from "next/link";
import "./budget.css";

const totalBudget = 2500;

const expenses = [
    { id: 1, date: "May 12", description: "Round-trip flight", category: "Flights", amount: 800 },
    { id: 2, date: "May 12", description: "Hotel stay", category: "Accommodation", amount: 500 },
    { id: 3, date: "May 13", description: "Meals", category: "Food", amount: 170 },
    { id: 4, date: "May 13", description: "Train passes", category: "Transportation", amount: 110 },
    { id: 5, date: "May 14", description: "Museum tickets", category: "Activities", amount: 70 },
];

const categories = [
    { name: "Flights", limit: 1000 },
    { name: "Accommodation", limit: 800 },
    { name: "Food", limit: 300 },
    { name: "Transportation", limit: 250 },
    { name: "Activities", limit: 150 },
];

const dollars = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
});


export default function BudgetPage() {
    const spent = expenses.reduce((sum, expense) => sum + expense.amount, 0);
    const remaining = totalBudget - spent;
    const percentUsed = Math.round((spent / totalBudget) * 100);

    const summaries = [
        { label: "Total Budget", amount: totalBudget },
        { label: "Spent", amount: spent },
        { label: "Remaining", amount: remaining },
    ];

   return (
        <main className="budget-page">
            <section className="budget-hero">
                <div className="budget-content">
                    <p className="budget-destination">Tokyo, Japan</p>
                    <h1 id="trip-title">Your Trip Budget</h1>
                    <p className="btrip-tagline">Plan your spending. Enjoy your adventure.</p>
                    <div className="btrip-meta">
                        <span>May 12–16, 2027</span>
                        <span>Tokyo, Japan</span>
                    </div>
                </div>

                <img
                    className="budget-hero-image"
                    src="/images/Japan.jpg"
                    alt="Japan Image"
                />
            </section>

            <dl className="budget-summary">
                {summaries.map(({ label, amount }) => (
                    <div className="budget-panel" key={label}>
                        <dt>{label}</dt>
                        <dd>{dollars.format(amount)}</dd>
                    </div>
                ))}
            </dl>

            <section className="budget-panel" aria-labelledby="budget-usage">
                <div className="budget-section-header">
                    <h2 id="budget-usage">{percentUsed}% of Budget Used</h2>
                    <p>{dollars.format(spent)} of {dollars.format(totalBudget)}</p>
                </div>
                <progress
                    className="budget-progress"
                    aria-labelledby="budget-usage"
                    value={spent}
                    max={totalBudget}
                />
            </section>

            <section className="budget-panel">
                <h2>Spending by Category</h2>
                <ul className="budget-categories">
                    {categories.map(({ name, limit }) => {
                        const categorySpent = expenses
                            .filter((expense) => expense.category === name)
                            .reduce((sum, expense) => sum + expense.amount, 0);

                        return (
                            <li className="budget-category" key={name}>
                                <span>{name}</span>
                                <progress
                                    className="budget-progress"
                                    aria-label={`${name} spending`}
                                    value={categorySpent}
                                    max={limit}
                                />
                                <span>{dollars.format(categorySpent)}</span>
                            </li>
                        );
                    })}
                </ul>
            </section>

            <section className="budget-panel">
                <div className="budget-section-header">
                    <h2>Expenses</h2>
                    <button className="budget-button" type="button" disabled>
                        + Add Expense
                    </button>
                </div>

                <div className="budget-table-wrapper">
                    <table className="budget-table" aria-label="Trip expenses">
                        <thead>
                            <tr>
                                <th scope="col">Date</th>
                                <th scope="col">Description</th>
                                <th scope="col">Category</th>
                                <th scope="col">Amount</th>
                            </tr>
                        </thead>
                        <tbody>
                            {expenses.map((expense) => (
                                <tr key={expense.id}>
                                    <td>{expense.date}</td>
                                    <td>{expense.description}</td>
                                    <td>{expense.category}</td>
                                    <td>{dollars.format(expense.amount)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </section>

            <section className="budget-panel budget-edit">
                <button className="budget-button" type="button" disabled>
                    Edit Budget
                </button>
                <p>Update your total budget or category limits.</p>
            </section>
            {/* footer */ }
            <footer className="footer">
                <p>Copyright 2026 RoamReady. All rights reserved.</p>
                <div className="footer-links">
                    <Link href="/about">About</Link>
                    <Link href="/features">Features</Link>
                </div>
            </footer>
        </main>
    );
}