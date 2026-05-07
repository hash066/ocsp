import fs from 'fs';
import path from 'path';
import { Variant } from '@repo/types';
import Anthropic from '@anthropic-ai/sdk';

export class DraftService {
  private guideContent: string;
  private anthropic: Anthropic;

  constructor() {
    this.anthropic = new Anthropic({
      apiKey: process.env.ANTHROPIC_API_KEY,
    });

    try {
      this.guideContent = fs.readFileSync(path.join(__dirname, '../../../COLD OUTREACH MEGA-GUIDE.md'), 'utf-8');
    } catch (e) {
      this.guideContent = 'Fallback system instructions...';
    }
  }

  async generateDrafts(context: any): Promise<Variant[]> {
    const { targetPersona, tacticId, targetPostUrl, asset } = context;

    let hookInstruction = 'Start naturally.';
    if (targetPostUrl) {
      hookInstruction = `CRITICAL: The input contains a Target Post URL (${targetPostUrl}). You MUST start the message by referencing a specific technical detail from that post. DO NOT say "I saw your profile".`;
    }

    let noAskInstruction = '';
    if (tacticId === 'indirect') {
      noAskInstruction = `CRITICAL: This is an Indirect tactic. The message MUST contain a question mark "?" but ZERO mentions of "hiring", "job", or "internship".`;
    }

    const systemPrompt = `
      You are an expert cold outreach message generator.
      Review the MEGA-GUIDE below to understand styles, anti-AI rules, and tone:
      ${this.guideContent}
      
      Generate 3 distinct variants of an outreach message:
      1. Direct/Cracked
      2. Indirect/Conversational
      3. Value-First
      
      Context:
      Target Persona: ${targetPersona}
      Tactic: ${tacticId}
      Proof of Work Asset: ${JSON.stringify(asset)}
      
      ${hookInstruction}
      ${noAskInstruction}
      
      Format your response strictly as a JSON array of variants matching this schema, with no markdown code blocks outside the JSON:
      [
        { 
          "id": "uuid", 
          "style": "string", 
          "content": "string", 
          "rationale": "string", 
          "sequenceStep": 1, 
          "confidenceScore": 0.9 
        }
      ]
    `;

    const response = await this.anthropic.messages.create({
      model: 'claude-3-haiku-20240307',
      max_tokens: 1500,
      system: "You are an expert cold outreach generator.",
      messages: [
        { role: 'user', content: systemPrompt }
      ]
    });

    try {
      const text = (response.content[0] as any).text;
      const jsonMatch = text.match(/\[\s*\{.*\}\s*\]/s);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
      return JSON.parse(text);
    } catch (err) {
      console.error("Failed to parse LLM output as JSON:", err);
      throw new Error("Invalid generation from LLM");
    }
  }
}
