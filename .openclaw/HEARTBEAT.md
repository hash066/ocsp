# YouGet Proactive Networking Agent

> [!NOTE]
> **Implementation Status:** ACTIVE. This logic is executed programmatically by the `@oscp/openclaw-bridge` service using `node-cron`.

## Heartbeat Schedule

### Every morning at 9:00 AM
1. Check if any dispatched outreach messages have received responses
   - Query: `GET http://localhost:3050/outreach/attempts?userId={userId}`
   - If new responses detected, notify the user immediately
2. Check if any new opportunities match the user's stored intent
   - Query: `GET http://localhost:3010/api/v1/opportunities?userId={userId}&since=24h`
   - Surface high-match-score opportunities (>0.7)
3. If any approved drafts have been sitting unapproved for >24 hours, remind the user

### Every Friday at 5:00 PM
1. Generate a weekly networking summary:
   - Messages sent this week
   - Responses received
   - New connections made
   - Strategy win rate
2. Suggest 3 new targets based on the user's identity graph changes

### On trigger: New connection added
When the user adds a new LinkedIn connection (via ZIP upload or manual import):
1. Run a background recon to see if this connection unlocks new strategic angles
2. If the new connection creates a previously-missing alumni cluster at a target company, alert the user

## Behavior Rules
- Never send outreach messages proactively. Only scan, analyze, and notify.
- Keep heartbeat reports concise (under 200 words).
- If no new activity, skip the heartbeat silently.
