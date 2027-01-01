const test = require("node:test");
const assert = require("node:assert/strict");
const { getBudgetPeriodBounds, getBudgetStatus } = require("../src/utils/budgetPeriod.ts");

test("monthly and yearly periods have exclusive local end boundaries", () => {
    const now = new Date(2028, 1, 20, 12);
    const monthly = getBudgetPeriodBounds("monthly", now);
    const yearly = getBudgetPeriodBounds("yearly", now);
    assert.equal(monthly.start.getTime(), new Date(2028, 1, 1).getTime());
    assert.equal(monthly.end.getTime(), new Date(2028, 2, 1).getTime());
    assert.equal(yearly.start.getTime(), new Date(2028, 0, 1).getTime());
    assert.equal(yearly.end.getTime(), new Date(2029, 0, 1).getTime());
});

test("budget status reflects spending thresholds without implying a pace", () => {
    assert.equal(getBudgetStatus(0, 10), "No budget");
    assert.equal(getBudgetStatus(100, 79.99), "Within budget");
    assert.equal(getBudgetStatus(100, 80), "Near limit");
    assert.equal(getBudgetStatus(100, 100), "Limit reached");
    assert.equal(getBudgetStatus(100, 101), "Over budget");
});
