import { chat } from '@forge/llm';
import type { VerdictLLM } from './checks/pipeline';
import { buildJudgePrompt } from './checks/prompt';
import { parseVerdict, UNAVAILABLE } from './checks/verdict';

/** Forge-hosted model that judges each candidate decision. Sonnet 5.5 takes no temperature parameter. */
export const JUDGE_MODEL = 'claude-sonnet-5-5';

export const forgeLlm: VerdictLLM = {
  async judge(change, decision) {
    try {
      const res = await chat({
        model: JUDGE_MODEL,
        messages: [{ role: 'user', content: buildJudgePrompt(change, decision) }],
        max_completion_tokens: 400,
      });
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
