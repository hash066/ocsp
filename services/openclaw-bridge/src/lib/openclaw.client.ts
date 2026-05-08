import axios from 'axios';
import WebSocket from 'ws';

export class OpenClawClient {
  private baseUrl: string;
  private wsUrl: string;

  constructor() {
    this.baseUrl = process.env.OPENCLAW_GATEWAY_URL || 'http://localhost:3000';
    this.wsUrl = this.baseUrl.replace('http', 'ws');
  }

  /**
   * Send a proactive notification to the user via OpenClaw's connected channels (Telegram/Discord)
   */
  async notify(message: string, channel?: string) {
    try {
      console.log(`[OpenClaw] Proactive Notification: ${message}`);
      await axios.post(`${this.baseUrl}/v1/responses`, {
        content: message,
        role: 'assistant',
        channel: channel || 'system-notification',
      });
    } catch (error) {
      console.error('[OpenClaw] Failed to send notification:', error.message);
    }
  }

  /**
   * Sync a memory object into the OpenClaw context
   */
  async syncMemory(key: string, data: any) {
    try {
      await axios.post(`${this.baseUrl}/v1/agent/memory`, {
        key,
        data,
        type: 'long-term-sync',
      });
      console.log(`[OpenClaw] Synced memory for ${key}`);
    } catch (error) {
      console.warn('[OpenClaw] Memory sync failed (gateway might be offline):', error.message);
    }
  }

  /**
   * Verify gateway health
   */
  async checkHealth(): Promise<boolean> {
    try {
      const resp = await axios.get(`${this.baseUrl}/health`);
      return resp.status === 200;
    } catch {
      return false;
    }
  }
}
