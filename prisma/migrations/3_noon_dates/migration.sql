-- Expenses and payments saved before the T12:00:00 convention (imported data, up to March 2026) sit at midnight UTC,
-- which a browser west of UTC (Brazil) shows as the day before, so they landed in the wrong day and month on screen
-- while the server's month totals (UTC) kept them in the right month. Same day at noon: the UTC date, the month
-- totals and the balances stay as they are.
UPDATE "Expense" SET "date" = "date" + INTERVAL '12 hours' WHERE "date"::time = '00:00:00';
UPDATE "Settlement" SET "date" = "date" + INTERVAL '12 hours' WHERE "date"::time = '00:00:00';
