/**
 * Queue names shared across services (see repo-structure.md).
 * Uppercase keys match cross-service events; camelCase keys are used by opportunity pipeline code.
 */
export const QUEUES = {
  INTENT_CREATED: "intent.created",
  INTENT_NORMALIZED: "intent.normalized",
  OPPORTUNITY_MATCHED: "opportunity.matched",
  PLAN_CREATED: "plan.created",
  DRAFT_READY: "draft.ready",
  DRAFT_APPROVED: "draft.approved",
  TRACKING_UPDATE: "tracking.update",
  NOTIFICATION_SEND: "notification.send",

  /** Opportunity scrape/normalize worker (this repo). */
  opportunityPipeline: "opportunity.pipeline",
  intentLifecycle: "intent.lifecycle",
  notificationOutbox: "notification.outbox",
  connectionsImport: "connections.import",
} as const;

export type QueueName = (typeof QUEUES)[keyof typeof QUEUES];
