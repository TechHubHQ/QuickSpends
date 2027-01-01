const test = require("node:test");
const assert = require("node:assert/strict");
const { cashFlowDayAtPosition, comparisonBarWidths, previousAnalyticsPeriod, ringSegmentAtPosition, summarizeCashFlow } = require("../src/utils/analyticsInsights.ts");

process.env.TZ = "America/New_York";

function day(year, month, date, income, expense) {
  return { date: String(date), fullDate: new Date(year, month - 1, date).toISOString(), income, expense };
}

test("comparison bars use a shared scale, including zero spending", () => {
  assert.deepEqual(comparisonBarWidths(0, 0), [0, 0]);
  assert.deepEqual(comparisonBarWidths(50, 200), [25, 100]);
  assert.deepEqual(comparisonBarWidths(100, 0), [100, 0]);
  assert.deepEqual(comparisonBarWidths(30, 30), [100, 100]);
});

test("previous period has the same calendar days across a daylight-saving change", () => {
  const previous = previousAnalyticsPeriod(new Date(2024, 2, 10), new Date(2024, 2, 16, 12));
  assert.equal(previous.start.getFullYear(), 2024);
  assert.equal(previous.start.getMonth(), 2);
  assert.equal(previous.start.getDate(), 3);
  assert.equal(previous.end.getDate(), 9);
  assert.equal(previous.start.getHours(), 0);
  assert.equal(previous.end.getHours(), 23);
  const leapDay = previousAnalyticsPeriod(new Date(2024, 2, 1), new Date(2024, 2, 1, 12));
  assert.equal(leapDay.start.getMonth(), 1);
  assert.equal(leapDay.start.getDate(), 29);
});

test("weekday totals, cumulative net and comparison use all selected days", () => {
  const result = summarizeCashFlow([
    day(2024, 3, 11, 100, 30),
    day(2024, 3, 12, 0, 10),
    day(2024, 3, 17, 0, 20),
  ], [day(2024, 3, 4, 0, 120)]);

  assert.deepEqual(result.weekdayTotals, [30, 10, 0, 0, 0, 0, 20]);
  assert.deepEqual(result.cumulative, [
    { income: 0, expense: 0, net: 0 },
    { income: 100, expense: 30, net: 70 },
    { income: 100, expense: 40, net: 60 },
    { income: 100, expense: 60, net: 40 },
  ]);
  assert.equal(result.previousExpense, 120);
  assert.equal(result.changePercent, -50);
});

test("empty or zero previous periods do not produce a misleading percentage", () => {
  const empty = summarizeCashFlow([], []);
  assert.equal(empty.changePercent, null);
  assert.deepEqual(empty.cumulative, [{ income: 0, expense: 0, net: 0 }]);
  const expenseOnly = summarizeCashFlow([day(2024, 2, 29, 0, 50)], []);
  assert.equal(expenseOnly.changePercent, null);
  assert.equal(expenseOnly.cumulative[1].net, -50);
});

test("chart taps select the nearest day and clamp at both ends", () => {
  const width = 270;
  assert.equal(cashFlowDayAtPosition(-10, width, 7), 0);
  assert.equal(cashFlowDayAtPosition(width + 10, width, 7), 6);
  assert.equal(cashFlowDayAtPosition((4 + 3 * 292 / 7) / 300 * width, width, 7), 2);
  assert.equal(cashFlowDayAtPosition(width / 2, width, 1), 0);
  assert.equal(cashFlowDayAtPosition(width, width, 365), 364);
});

test("each plotted day remains selectable across the full year", () => {
  const width = 270;
  for (const dayCount of [1, 7, 30, 365]) {
    for (let index = 0; index < dayCount; index++) {
      const position = (4 + (index + 1) * 292 / dayCount) / 300 * width;
      assert.equal(cashFlowDayAtPosition(position, width, dayCount), index);
    }
  }
});

test("ring taps select clockwise segments and ignore the hole and outside", () => {
  const values = [50, 25, 25];
  assert.equal(ringSegmentAtPosition(52, 14, values), 0);
  assert.equal(ringSegmentAtPosition(90, 52, values), 0);
  assert.equal(ringSegmentAtPosition(52, 90, values), 1);
  assert.equal(ringSegmentAtPosition(14, 52, values), 2);
  assert.equal(ringSegmentAtPosition(52, 52, values), null);
  assert.equal(ringSegmentAtPosition(52, 0, values), null);
});

test("ring taps skip zero segments and handle single and empty categories", () => {
  assert.equal(ringSegmentAtPosition(52, 14, [0, 10, 0]), 1);
  assert.equal(ringSegmentAtPosition(14, 52, [0, 10, 0]), 1);
  assert.equal(ringSegmentAtPosition(52, 14, [0, 0, 0]), null);
});
