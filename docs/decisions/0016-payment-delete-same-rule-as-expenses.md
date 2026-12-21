# Deleting a payment follows the expense rule: who recorded it, who paid it, or a house admin

- Status: accepted
- Date: 2026-12-18

**Decision:** `DELETE /api/settlements/{id}` is allowed only for the member who recorded the payment (`createdById`),
the member who paid it (`fromUserId`), or an admin of the house. Anyone else gets **403** `NOT_SETTLEMENT_OWNER`, and
the Balances screen hides the ✕ for them. Recording a payment stays open to every member.

## Context and Problem Statement

Expenses could be edited or deleted only by their payer or a house admin (`NOT_EXPENSE_OWNER`), but any member could
delete any recorded payment, including one between two other people. Deleting a payment silently brings a settled
debt back, so it is at least as sensitive as deleting an expense. Found in the general review of 2026-12-18.

## Decision Drivers

- The same mental model for both money records: who created or paid it, or the admin.
- A member who is neither payer, recorder nor admin must not be able to erase a payment between other people.
- No migration: `createdById` and `fromUserId` already exist on every row.

## Considered Options

1. **Recorder, payer or admin (chosen).**
2. Keep it open to every member — ❌ the inconsistency above; a recipient could undo a payment they received.
3. Admin only — ❌ the person who just recorded a wrong payment could not fix their own mistake.
4. Also restrict recording — ❌ any member may log a cash payment they witnessed; recording does not remove anything.

## Decision Outcome

Option 1. Server check in `server/src/routes/settlements.rs` (`delete`), the same rule mirrored in
`src/app/(app)/balances/page.tsx` (`canDelete`), translated `ApiErrors.NOT_SETTLEMENT_OWNER`, db test
`only_the_recorder_payer_or_admin_deletes_a_payment`.

### Consequences

- A recipient who recorded a payment they received can still delete that record (they are its recorder). Accepted: the
  payer and an admin can see it in Activity, and it lets the author fix a mistaken record without an admin.

- A payment recorded before this change keeps its `createdById` (or null for very old rows): for those, only the payer
  or an admin can delete it.
