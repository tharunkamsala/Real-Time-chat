# Maintenance Runbook

This project now exposes a small maintenance endpoint for cron-style jobs. It cleans stale link previews, prunes old drafts, and requeues recently failed scheduled messages.

## Endpoint

```
POST /api/maintenance/cleanup
Headers: x-cron-secret: <CRON_SECRET>
```

Set `CRON_SECRET` in your environment and pass the same value in the header.

## What it does

- Deletes `link_previews` older than 7 days.
- Deletes `message_drafts` older than 30 days.
- Sets recently failed `scheduled_messages` (last 7 days, already due) back to `pending`.

## Scheduling

- Local dev: `curl -X POST -H "x-cron-secret: $CRON_SECRET" http://localhost:3000/api/maintenance/cleanup`
- Vercel/hosted: use a cron provider (e.g., GitHub Actions, cron-job.org) to call the endpoint on a cadence (daily is fine).

## Troubleshooting

- 401: header missing or `CRON_SECRET` not configured.
- 500: check server logs; ensure `SUPABASE_SERVICE_ROLE_KEY` is set so the cleanup can bypass RLS.

## Notes

- All actions are idempotent: running twice just reports zero additional changes.
- Counts of affected rows are returned in the JSON response.***
