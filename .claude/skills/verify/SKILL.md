---
name: verify
description: Check a Home Share change in the real app - builds web and server, starts them on a throwaway Postgres, seeds a house through the API and looks at the screens. Use once, when a change to src/, server/ or prisma/ is finished, before saying it works.
---

# Verify Home Share

Tests and type checks do not replace this: it runs the built app the way production serves it (Rust server plus `dist/`).

All commands run from the repository root, in Git Bash. Container `homeshare-verify-pg` on 5443, app on 8097. Never point any of this at `homeshare_dev` or production (rule of the project `CLAUDE.md`, Conventions); the script sets its own `DATABASE_URL`.

1. `bash .claude/skills/verify/verify.sh up`: database, migrations, web build, server build.
2. `bash .claude/skills/verify/verify.sh serve`: run it as a background command. Step 3 waits until it answers.
3. `bash .claude/skills/verify/verify.sh seed`: two people, one house, one expense of 100 split in two, one shopping item. Checks the 50 / -50 balance and that a request without login (401), a negative amount and a payer that is not a number (400) are refused. Prints the username to use next.
4. Screens, with `pw-chrome` in your own tab, on `http://127.0.0.1:8097` (not `localhost`, so a `localhost` login in the same browser is kept). Put the printed username in `USER` and, in `SHOTS`, a folder outside the repository that your browser tool can write to:

```js
async (page) => {
  const B = 'http://127.0.0.1:8097', USER = '<username>', SHOTS = '<folder>', out = { failed: [] };
  const onResponse = r => { if (r.url().startsWith(B) && r.status() >= 500) out.failed.push(`${r.status()} ${r.url()}`); };
  const onError = e => out.failed.push(`pageerror: ${e.message}`);
  page.on('response', onResponse); page.on('pageerror', onError);
  try {
    await page.goto(B + '/auth/login', { timeout: 30000 });
    out.login = await page.evaluate(async username => (await fetch('/api/auth/login', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ username, password: 'verify-password-123' }),
    })).status, USER);
    for (const [path, text] of [['/expenses', 'Verify groceries'], ['/balances', 'Verify Member'], ['/shopping', 'Verify milk']]) {
      await page.goto(B + path, { timeout: 30000 });
      out[path] = await page.getByText(text).first().waitFor({ timeout: 15000 }).then(() => 'ok', () => 'NOT FOUND');
      await page.waitForTimeout(800); // entry animation
      await page.screenshot({ path: `${SHOTS}/homeshare-verify${path.replaceAll('/', '-')}.png` });
    }
    await page.evaluate(() => fetch('/api/auth/logout', { method: 'POST' }));
  } finally { page.off('response', onResponse); page.off('pageerror', onError); }
  return out;
}
```

   Expected: `login` 200, every path `ok`, `failed` empty (a `pageerror` can come from a browser extension: the console log shows `chrome-extension://` as its source). Open the screenshots and look at them.
5. **Now check the change itself.** Steps 3 and 4 only prove that the app still stands. Do what the change is about, in the screen or the API, and also one case that must be refused or stay as it was.
6. `bash .claude/skills/verify/verify.sh down`: stops the server and the container. Always run it, also after a failure.

Report what was run, the result of each step and what was not covered.

Known noise: console errors about `fonts.gstatic.com` blocked by the CSP come from a browser extension, not from the app.
