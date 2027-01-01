export type BudgetPeriod = "monthly" | "yearly";

export function getBudgetPeriodBounds(period: BudgetPeriod, now: Date) {
    const year = now.getFullYear();
    const month = period === "yearly" ? 0 : now.getMonth();
    return {
        start: new Date(year, month, 1),
        end: new Date(year, period === "yearly" ? 12 : month + 1, 1),
    };
}

export function getBudgetStatus(amount: number, spent: number) {
    if (amount <= 0) return "No budget";
    if (spent > amount) return "Over budget";
    if (spent === amount) return "Limit reached";
    if (spent >= amount * 0.8) return "Near limit";
    return "Within budget";
}
