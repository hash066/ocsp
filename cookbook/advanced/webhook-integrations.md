# 🚀 Webhook Integrations

> Connect YouGet pipeline events to external tools like Slack, Discord, and Notion.

---

## Pipeline Events

YouGet emits events at each stage of the outreach pipeline via BullMQ. You can subscribe to these events to trigger external actions.

| Event | Payload | When It Fires |
|---|---|---|
| `intent.created` | `{ intentId, userId, rawText }` | User submits onboarding intent |
| `opportunity.discovered` | `{ opportunityId, title, url }` | New lead scraped |
| `strategy.selected` | `{ planId, strategyType, confidence }` | Strategy engine makes a decision |
| `draft.generated` | `{ draftId, channel, variants[] }` | Message-gen produces drafts |
| `draft.approved` | `{ draftId, approvedVariant }` | User approves a draft |
| `message.dispatched` | `{ attemptId, channel, status }` | Message sent via channel |
| `interaction.received` | `{ channel, fromName, content }` | Inbound response detected |

## Example: Slack Notification on Draft Ready

```typescript
import { Worker } from "bullmq";
import { QUEUES } from "@oscp/queue";

const slackWebhook = process.env.SLACK_WEBHOOK_URL;

const worker = new Worker(
  QUEUES.DRAFT_READY,
  async (job) => {
    const { draftId, channel, variants } = job.data;
    const topVariant = variants.find(v => v.recommended) || variants[0];

    await fetch(slackWebhook, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text: `📨 New draft ready for approval`,
        blocks: [
          {
            type: "section",
            text: {
              type: "mrkdwn",
              text: `*Channel:* ${channel}\n*Confidence:* ${topVariant.confidenceScore}\n*Preview:* ${topVariant.content.slice(0, 100)}...`,
            },
          },
        ],
      }),
    });
  },
  { connection: redisConnection }
);
```

## Example: Notion Database Update on Strategy Selection

```typescript
// When a strategy is selected, create a row in your Notion "Outreach Tracker" database
const notionWorker = new Worker(
  "strategy.selected",
  async (job) => {
    const { planId, strategyType, targetName, confidence } = job.data;

    await fetch("https://api.notion.com/v1/pages", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${process.env.NOTION_API_KEY}`,
        "Content-Type": "application/json",
        "Notion-Version": "2022-06-28",
      },
      body: JSON.stringify({
        parent: { database_id: process.env.NOTION_DB_ID },
        properties: {
          "Target": { title: [{ text: { content: targetName } }] },
          "Strategy": { select: { name: strategyType } },
          "Confidence": { number: confidence },
          "Status": { select: { name: "Pending Approval" } },
        },
      }),
    });
  },
  { connection: redisConnection }
);
```

## Supported Integrations

| Tool | Integration Type | Status |
|---|---|---|
| Slack | Webhook (incoming) | Ready |
| Discord | Webhook (incoming) | Ready |
| Notion | REST API | Ready |
| Zapier | Webhook trigger | Via custom endpoint |
| n8n | Webhook trigger | Via custom endpoint |
