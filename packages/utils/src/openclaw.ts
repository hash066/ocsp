import axios from 'axios';

export class OpenClawClient {
  private baseUrl: string;

  constructor() {
    this.baseUrl = process.env.OPENCLAW_GATEWAY_URL || 'http://localhost:3000';
  }

  async notify(message: string, channel?: string) {
    try {
      await axios.post(`${this.baseUrl}/v1/responses`, {
        content: message,
        role: 'assistant',
        channel: channel || 'system-notification',
      });
    } catch (error: any) {
      // Silence in background
    }
  }

  async syncMemory(key: string, data: any) {
    try {
      await axios.post(`${this.baseUrl}/v1/agent/memory`, {
        key,
        data,
        type: 'long-term-sync',
      });
    } catch (error: any) {
      // Silence in background
    }
  }
}
