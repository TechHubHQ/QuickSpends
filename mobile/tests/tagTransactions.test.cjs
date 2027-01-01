const test = require("node:test");
const assert = require("node:assert/strict");
const { groupTransactionsByTag, replaceTagSelection } = require("../src/utils/tagTransactions.ts");

test("editing or clearing one link type preserves the other", () => {
    const tag = { id: "tag", is_event: false };
    const event = { id: "event", is_event: true };
    const otherEvent = { id: "other-event", is_event: true };
    assert.deepEqual(replaceTagSelection([tag, event], [otherEvent], true), [tag, otherEvent]);
    assert.deepEqual(replaceTagSelection([tag, event], [], false), [event]);
    assert.deepEqual(replaceTagSelection([tag, event], [], true), [tag]);
});

test("groups both legacy and junction links without duplicating a transaction", () => {
    const transactions = [
        { id: "one", tag_id: "event", date: "2027-01-02", amount: 10 },
        { id: "two", tag_id: "tag", date: "2027-01-03", amount: 20 },
        { id: "one", tag_id: "event", date: "2027-01-02", amount: 10 },
    ];
    const links = [
        { transaction_id: "one", tag_id: "event" },
        { transaction_id: "one", tag_id: "tag" },
        { transaction_id: "two", tag_id: "event" },
    ];
    const grouped = groupTransactionsByTag(transactions, links, ["event", "tag", "empty"]);
    assert.deepEqual(grouped.get("event").map(t => t.id), ["two", "one"]);
    assert.deepEqual(grouped.get("tag").map(t => t.id), ["two", "one"]);
    assert.deepEqual(grouped.get("empty"), []);
});

test("ignores junction links whose transactions or tags are absent", () => {
    const grouped = groupTransactionsByTag(
        [{ id: "one", date: "2027-01-01", tag_id: null }],
        [{ transaction_id: "missing", tag_id: "event" }, { transaction_id: "one", tag_id: "other" }],
        ["event"],
    );
    assert.deepEqual(grouped.get("event"), []);
});
