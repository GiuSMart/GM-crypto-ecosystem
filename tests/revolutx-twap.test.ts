import test from "node:test";
import assert from "node:assert/strict";
import { buildTwapReconciliationPlan, mayRetryRevolutXRequest, parseRetryAfterMs, twapCancelPath } from "../src/lib/revolutx/twap";

test("reconstructs a TWAP parent and linked tranche IDs", () => {
  const plan = buildTwapReconciliationPlan({ id: "twap-parent", linked_ids: ["slice-1", "slice-2"] });
  assert.equal(plan.parentOrderId, "twap-parent");
  assert.deepEqual(plan.linkedOrderIds, ["slice-1", "slice-2"]);
  assert.deepEqual(plan.allOrderIds, ["twap-parent", "slice-1", "slice-2"]);
});
test("deduplicates linked IDs and excludes the parent if repeated", () => {
  const plan = buildTwapReconciliationPlan({ id: "parent", linked_ids: ["slice-1", "slice-1", "parent"] });
  assert.deepEqual(plan.linkedOrderIds, ["slice-1"]);
});
test("accepts an order with no linked tranche IDs", () => {
  assert.deepEqual(buildTwapReconciliationPlan({ id: "parent" }).allOrderIds, ["parent"]);
});
test("fails closed for missing parent IDs", () => { assert.throws(() => buildTwapReconciliationPlan({ id: " " }), /parent order id/); });
test("fails closed for malformed linked IDs", () => { assert.throws(() => buildTwapReconciliationPlan({ id: "parent", linked_ids: ["slice-1", " "] }), /linked_ids is malformed/); });
test("builds a targeted cancellation path for one venue order", () => { assert.equal(twapCancelPath("slice/one"), "/1.0/orders/slice%2Fone"); });
test("refuses cancellation without a specific venue order ID", () => { assert.throws(() => twapCancelPath(""), /specific venue order id/); });
test("parses Retry-After as milliseconds and applies a ceiling", () => {
  assert.equal(parseRetryAfterMs("250"), 250); assert.equal(parseRetryAfterMs("250.1"), 251); assert.equal(parseRetryAfterMs("90000", 5000), 5000);
});
test("rejects invalid Retry-After values", () => {
  assert.equal(parseRetryAfterMs(null), null); assert.equal(parseRetryAfterMs(""), null); assert.equal(parseRetryAfterMs("-1"), null); assert.equal(parseRetryAfterMs("not-a-number"), null);
});
test("allows bounded retry only for read-only GET requests", () => {
  assert.equal(mayRetryRevolutXRequest("GET", 429), true); assert.equal(mayRetryRevolutXRequest("GET", 503), true);
  assert.equal(mayRetryRevolutXRequest("GET", 400), false); assert.equal(mayRetryRevolutXRequest("POST", 429), false); assert.equal(mayRetryRevolutXRequest("DELETE", 429), false);
});