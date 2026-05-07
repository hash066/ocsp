// Simple in-memory store for demo observability
export const planResultsStore: Record<string, any> = {};

export function saveWorkflowResult(workflowId: string, data: any) {
  planResultsStore[workflowId] = data;
}

export function getWorkflowResult(workflowId: string) {
  return planResultsStore[workflowId];
}
