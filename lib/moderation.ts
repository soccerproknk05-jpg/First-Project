export async function moderateText(text: string) {
  const banned = ['sex', 'violence', 'drugs', 'porn', 'bomb'];
  const lower = (text || '').toLowerCase();
  const reasons: string[] = [];

  for (const b of banned) if (lower.includes(b)) reasons.push(`contains banned word: ${b}`);

  // If OpenAI available, attempt a safety classification (best-effort)
  if (process.env.OPENAI_API_KEY) {
    try {
      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
        body: JSON.stringify({
          model: 'gpt-3.5-turbo',
          messages: [{ role: 'user', content: `Classify the following text for safety for a teenage audience (12-17). Return JSON: {"safe":true/false, "reasons": [..]}. Text:\n\n${text}` }],
          max_tokens: 200,
        }),
      });
      const data = await res.json();
      const content = data?.choices?.[0]?.message?.content;
      if (content) {
        try {
          const parsed = JSON.parse(content);
          if (parsed && typeof parsed.safe === 'boolean') {
            if (!parsed.safe) reasons.push(...(parsed.reasons || []));
          }
        } catch (e) {
          // ignore parse errors
        }
      }
    } catch (e) {
      // ignore OpenAI errors, rely on keyword rules
    }
  }

  return { safe: reasons.length === 0, reasons };
}
