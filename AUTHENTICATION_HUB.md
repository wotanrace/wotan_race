# Authentication and deployment hub

This is the first-stop map for agents working in this repository. It records where access comes from and the safe way to verify it. It must never contain passwords, access tokens, API keys, OAuth refresh tokens, bot tokens, or HMAC secrets.

## GitHub

- Repository: `wotanrace/wotan_race`, default branch `main`.
- Use the connected GitHub MCP tools for repository reads and writes when direct Git network access is unavailable. The user’s GitHub browser tab is a separate session and does not authenticate the local Git CLI.
- Local Git is available from the Codex runtime Git path. Before committing, inspect the full worktree and stage only the intended files. Fetch the latest `main` before publishing; never force-update `main`.
- Website publishing runs through `.github/workflows/pages.yml` when website paths are pushed to `main`.

## Google Apps Script

- Owner account used by this project: `wotanrace@gmail.com`.
- Apps Script project ID: `1G6gzR9IpjmsEUeI9LR5_C0TKj9_lVitDjKg_qQbffXio_M2sgOlligeG`.
- Live web app deployment used by the Worker: `AKfycbz_0RRAwsRq3jG3UlBWY3poXK7LUMGs9nHGmEaozK_zJtQ6xe5ByP2-VlBMI7mhOho7Yw`.
- Authoritative local mirror and backup: `apps-script/local/Code.js` and `apps-script/local/appsscript.json`.
- `apps-script/.clasp.json` points clasp at that mirror. The authenticated clasp profile is stored outside the repository in the user profile; do not inspect or expose its contents.
- Read live Apps Script content and deployments using the official Apps Script API / clasp. Compare live content with the local mirror before editing. `projects.updateContent` replaces all files, so preserve the manifest and every project file. Push the complete mirror, then update the existing web app deployment ID above; verify the API reports the new version and same deployment URL.
- The browser session, clasp OAuth credentials, and script HMAC property are distinct credentials. Never substitute one for another.
- `reset_password.bat` uses the existing clasp OAuth session to verify `wotanrace@gmail.com`; it must never prompt for or store the Discord/Worker HMAC secret. Its short-lived Google access token is held only in memory and sent over HTTPS to the Apps Script endpoint.

## Cloudflare Workers

- Account: Wotan Race (account ID is present in the Wrangler config files; do not print or move secrets from local Wrangler state).
- Main Bayview worker: `wotan-bayview-live`, configured by `cloudflare/wrangler.jsonc`.
- Bayview shard worker: `wotan-bayview-shard-2`, configured by `cloudflare/wrangler.bayview-shard2.jsonc`.
- Nationality / Discord worker: `quiet-credit-fb04`, configured by `cloudflare/wrangler.quiet-credit.jsonc`.
- Use each service’s own config and the already-authorized Cloudflare dashboard session or an authenticated Wrangler CLI. Verify the intended production service before deploying. Do not deploy a shard or another Worker as a substitute.
- Cloudflare HMAC environment secrets are set outside source control. Never place their values in repository files, logs, or chat.

## Current access check

- A visible tab is not enough to conclude shell authentication is missing. Check the relevant browser tab and CLI/API path separately.
- If direct shell networking fails, use the connected official service API or request the command’s network access through the execution tool. Do not fall back to hand-editing a production editor when the official API is available.
- After publication, update the local mirror from the deployed source and record the commit/deployment IDs here only if they are non-secret and useful to the next agent.
