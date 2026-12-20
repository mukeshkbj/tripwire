import { randomUUID } from 'node:crypto';
import { chat } from '@forge/llm';
import type { VerdictLLM } from './checks/pipeline';
import { buildJudgePrompt } from './checks/prompt';
import { parseVerdict, UNAVAILABLE } from './checks/verdict';

/** Forge-hosted model that judges each candidate decision. Sonnet 5.5 takes no temperature parameter. */
export const JUDGE_MODEL = 'claude-sonnet-5-5';
const TIMEOUT_MS = 15_000;

function timeout(ms: number): Promise<never> {
  return new Promise((_, reject) => setTimeout(() => reject(new Error(`timed out after ${ms} ms`)), ms));
}

export const forgeLlm: VerdictLLM = {
  async judge(change, decision) {
    const prompt = buildJudgePrompt(change, decision, randomUUID().slice(0, 8));
    try {
      const res = await Promise.race([
        chat({
          model: JUDGE_MODEL,
          messages: [
            { role: 'system', content: prompt.system },
            { role: 'user', content: prompt.user },
          ],
          max_completion_tokens: 800,
        }),
        timeout(TIMEOUT_MS),
      ]);
      const content = res.choices?.[0]?.message?.content;
      const raw = typeof content === 'string' ? content : (content ?? []).map((c) => c.text ?? '').join('');
      return parseVerdict(raw);
    } catch (e) {
      const detail = (e as { context?: { responseText?: string } }).context?.responseText ?? String(e);
      console.warn(`tripwire: llm judge failed for ${decision.id}: ${detail}`);
      return UNAVAILABLE;
    }
  },
};
