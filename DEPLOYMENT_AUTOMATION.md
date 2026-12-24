# Roma B2B — Automatic deployment

Owner-approved on 2026-12-24.

- A cron job on the hosting account runs every 5 minutes (minute 4, 9, 14, ...).
- It fast-forwards the live `/business` checkout to `origin/main`.
- The live homepage (`/`) is served from `business/index.html` by the root router, so it follows `main` too.

## Safety rules
- Fast-forward only: it never resets, rebases or overwrites local edits on the server.
- Every added or modified PHP file in the new commit must pass `php -l`, or nothing is deployed.
- Blocked or failed runs are logged and leave the site unchanged.
- Anything merged to `main` goes live within about 5 minutes. Use a branch and a pull request for work that is not ready.

## Operations
- Log and script live outside the web root, next to the deploy backups.
- To pause: delete the cron job in hPanel.
- To roll back: `git reset --keep <previous sha>` in the live checkout, using the previous SHA from the log, then revert the commit on `main` so it is not redeployed.
