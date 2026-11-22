# Revolut X TWAP Test Plan (Mock / No Live Orders)

These tests validate deterministic local helpers only. They do not call Revolut X, create orders, cancel orders, or activate live trading.

## Covered cases
- Reconstruct one TWAP parent order and its linked_ids tranche references.
- Deduplicate linked IDs and reject malformed/missing IDs.
- Build a cancellation path for one explicit venue order ID; never use cancel-all for targeted cancellation.
- Parse Retry-After in milliseconds and cap the wait.
- Retry only idempotent read-only GET requests on 429/502/503/504.
- Never automatically retry POST order creation or DELETE cancellation. After timeout/429, reconcile order state before any human-approved action because the venue may have accepted the request despite the client not receiving the response.

## Required adapter integration tests (next phase)
1. Mock GET TWAP details returning linked_ids; fetch parent and every linked tranche and reconcile status/fills without double-counting.
2. Simulate a partially filled tranche and calculate remaining quantity from confirmed fills only.
3. Simulate stale/missing linked order data and block new order decisions.
4. Mock targeted DELETE for parent or selected tranche and verify exact ID/path; assert cancel-all is never called.
5. Simulate cancellation racing with a fill; require post-cancel order/fill reconciliation and never assume cancellation succeeded from the HTTP response alone.
6. Simulate HTTP 429 with Retry-After: 250; wait exactly 250 ms in the adapter scheduler, with bounded attempts and no busy loop.
7. Simulate POST timeout/429 with unknown venue outcome; assert no automatic POST replay and require GET reconciliation.
8. Verify request signing timestamp/nonce and rate limiting in the authenticated adapter using mocked transport only.

## Safety boundary
The official Place Order REST schema does not currently document a TWAP creation payload. Do not invent one or emulate TWAP with repeated market orders. Keep TWAP creation and all live execution disabled until an official supported submission contract, adapter tests, security review, and separate final owner authorization are complete.