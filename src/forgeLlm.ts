import { chat } from '@forge/llm';
import type { VerdictLLM } from './checks/pipeline';
import { buildJudgePrompt } from './checks/prompt';
import type { ChangeSummary, Decision, VerdictResult } from './decisions/model';

const UNCLEAR: VerdictResult = { verdict: 'unclear', quote: '', confidence: 'low' };

class ForgeHostedLlm implements VerdictLLM {
  async judge(change: ChangeSummary, decision: Decision): Promise<VerdictResult> {
    let raw: string;
    try {
      const res = await chat({
        model: 'claude-sonnet-4-5-20250929',
        messages: [
          { role: 'user', content: [{ type: 'text', text: buildJudgePrompt(change, decision) }] },
        ],
        max_completion_tokens: 400,
        temperature: 0,
      });
      const content = res.choices?.[0]?.message?.content;
      raw = typeof content === 'string' ? content : (content ?? []).map((c) => c.text ?? '').join('');
    } catch (e) {
      console.warn(`tripwire: llm judge failed for ${decision.id}: ${e}`);
      return UNCLEAR;
    }
    try {
      const parsed = JSON.parse(raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1));
      const verdict = parsed.verdict === 'conflicts' || parsed.verdict === 'complies' ? parsed.verdict : 'unclear';
      return {
        verdict,
        quote: typeof parsed.quote === 'string' ? parsed.quote : '',
        clause: typeof parsed.clause === 'string' ? parsed.clause : undefined,
        confidence: parsed.confidence === 'high' ? 'high' : 'low',
      };
    } catch {
      return UNCLEAR;
    }
  }
}

export function createLlm(): VerdictLLM {
  return new ForgeHostedLlm();
}
