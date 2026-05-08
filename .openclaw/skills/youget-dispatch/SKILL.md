---
name: youget-dispatch
description: >
  Dispatch an approved outreach message through the appropriate channel
  (LinkedIn DM, Gmail email, or WhatsApp). Tracks delivery status and
  logs the outreach attempt for follow-up management.
  Use this ONLY after the user has approved a draft from youget-draft.
version: 1.0.0
---

# YouGet Dispatch — Multi-Channel Message Delivery

## When to Use
- ONLY after the user has explicitly approved a draft message
- User says "send it", "dispatch", "go ahead", "ship it"

## Workflow

### Step 1: Dispatch via Channel
Send the approved draft through Message Dispatch:

```
POST http://localhost:3050/dispatch/send
Content-Type: application/json

{
  "draftId": "{from approved draft}",
  "userId": "{user id}",
  "channel": "{linkedin_dm | email | whatsapp}",
  "recipientIdentifier": "{linkedin url or email}",
  "content": "{approved draft text}",
  "subject": "{email subject if channel is email}"
}
```

### Step 2: Track Status
Check delivery status:

```
GET http://localhost:3050/outreach/attempts?userId={userId}
```

### Step 3: Report to User

```
✅ Message dispatched!
Channel: {channel}
Recipient: {target name}
Status: {sent | queued | failed}
Trace ID: {traceId}
```

## Rules
- NEVER dispatch without explicit user approval. This is the most critical rule.
- If dispatch fails, report the error and suggest retry or alternative channel.
- After successful dispatch, suggest monitoring for responses.
- Log every attempt for the 30-day nurture tracking system.
