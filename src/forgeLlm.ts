import { randomUUID } from 'node:crypto';
import { chat } from '@forge/llm';
import type { VerdictLLM } from './checks/pipeline';
import { buildJudgePrompt, buildShortlistPrompt, type JudgePrompt } from './checks/prompt';
import { parseShortlist, parseVerdict, UNAVAILABLE } from './checks/verdict';

/** Forge-hosted model that judges each candidate decision. Sonnet 5.5 takes no temperature parameter. */
export const JUDGE_MODEL = 'claude-sonnet-5-5';
const TIMEOUT_MS = 15_000;

function timeout(ms: number): Promise<never> {
  return new Promise((_, reject) => setTimeout(() => reject(new Error(`timed out after ${ms} ms`)), ms));
}

async function ask(prompt: JudgePrompt, maxTokens: number): Promise<string> {
  const res = await Promise.race([
    chat({
      model: JUDGE_MODEL,
      messages: [
        { role: 'system', content: prompt.system },
        { role: 'user', content: prompt.user },
      ],
      max_completion_tokens: maxTokens,
    }),
    timeout(TIMEOUT_MS),
  ]);
  const content = res.choices?.[0]?.message?.content;
  return typeof content === 'string' ? content : (content ?? []).map((c) => c.text ?? '').join('');
}

const detail = (e: unknown) => (e as { context?: { responseText?: string } }).context?.responseText ?? String(e);

export const forgeLlm: VerdictLLM = {
  async judge(change, decision) {
    try {
      return parseVerdict(await ask(buildJudgePrompt(change, decision, randomUUID().slice(0, 8)), 800));
    } catch (e) {
      console.warn(`tripwire: llm judge failed for ${decision.id}: ${detail(e)}`);
      return UNAVAILABLE;
    }
  },
  async shortlist(change, decisions) {
    try {
      const raw = await ask(buildShortlistPrompt(change, decisions, randomUUID().slice(0, 8)), 200);
      return parseShortlist(raw, decisions.map((d) => d.id));
    } catch (e) {
      console.warn(`tripwire: llm shortlist failed: ${detail(e)}`);
      return null;
    }
  },
};
