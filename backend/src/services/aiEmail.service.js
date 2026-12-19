// backend/src/services/aiEmail.service.js
// Fast AI Copywriter & Per-User Email Personalizer powered by Groq (fast primary) + Gemini (fallback)

async function callGroq(promptText, timeoutMs = 15000) {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) return null;

  const models = [
    process.env.GROQ_MODEL,
    'openai/gpt-oss-120b',
    'openai/gpt-oss-20b',
    'llama-3.3-70b-versatile',
  ].filter(Boolean);

  let lastErr = null;
  for (const model of models) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          temperature: 0.7,
          max_tokens: 1200,
          response_format: { type: 'json_object' },
          messages: [
            {
              role: 'system',
              content: 'You are an expert EdTech email marketing copywriter for Mentara Learning. Always return valid JSON only.',
            },
            { role: 'user', content: promptText },
          ],
        }),
      });

      if (!res.ok) {
        const errText = await res.text().catch(() => '');
        lastErr = new Error(`Groq (${model}) error ${res.status}: ${errText.slice(0, 180)}`);
        continue;
      }

      const data = await res.json();
      const content = data?.choices?.[0]?.message?.content || '';
      if (content) return content;
    } catch (err) {
      lastErr = err;
    } finally {
      clearTimeout(timer);
    }
  }

  if (lastErr) throw lastErr;
  return null;
}

async function callGemini(promptText, timeoutMs = 20000) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  const models = [
    'gemini-3.5-flash-lite',
    process.env.GEMINI_MODEL,
    'gemini-3.8-flash',
  ].filter(Boolean);

  let lastErr = null;
  for (const model of models) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, {
        method: 'POST',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: promptText }] }],
          generationConfig: {
            temperature: 0.7,
            maxOutputTokens: 2048,
            responseMimeType: 'application/json',
            thinkingConfig: { thinkingBudget: 0 },
          },
        }),
      });

      if (!res.ok) {
        const errText = await res.text().catch(() => '');
        lastErr = new Error(`Gemini (${model}) error ${res.status}: ${errText.slice(0, 180)}`);
        continue;
      }

      const data = await res.json();
      const parts = data?.candidates?.[0]?.content?.parts || [];
      const textPart = parts.find((p) => typeof p?.text === 'string' && !p.thought) || parts[0];
      if (textPart?.text) return textPart.text;
    } catch (err) {
      lastErr = err;
    } finally {
      clearTimeout(timer);
    }
  }

  if (lastErr) throw lastErr;
  return null;
}

function parseJsonSafe(rawText) {
  if (!rawText) return null;
  const cleaned = String(rawText)
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  try {
    return JSON.parse(cleaned);
  } catch (_) {
    const match = cleaned.match(/\{[\s\S]*\}/);
    if (match) {
      try {
        return JSON.parse(match[0]);
      } catch (_) {
        return null;
      }
    }
    return null;
  }
}

async function invokeAiJson(promptText) {
  const providers = [
    { name: 'Groq', fn: () => callGroq(promptText) },
    { name: 'Gemini', fn: () => callGemini(promptText) },
  ];

  let lastErr = null;
  for (const p of providers) {
    try {
      const raw = await p.fn();
      const parsed = parseJsonSafe(raw);
      if (parsed && typeof parsed === 'object') {
        return parsed;
      }
      if (raw) {
        lastErr = new Error(`${p.name} returned unparseable JSON`);
      }
    } catch (err) {
      lastErr = err;
      console.warn(`[AI Email] ${p.name} failed, trying next provider:`, err.message);
    }
  }

  throw lastErr || new Error('No AI provider succeeded (check GROQ_API_KEY / GEMINI_API_KEY)');
}

/**
 * Generates a high-converting email campaign draft using Mentara personalization tokens
 */
async function generateCampaignDraft({ prompt, tone = 'Engaging & Warm', campaignType = 'marketing', audienceSummary = 'Platform Students & Teachers' }) {
  const aiPrompt = `Write a high-converting, human-sounding email for "Mentara Learning" (an interactive e-learning platform for Cambridge Primary & IBDP featuring 3D simulations, curated PDF notes, printable worksheets, video lessons, practice exams, and an AI Voice Tutor).

Campaign Goal: ${prompt}
Tone: ${tone}
Campaign Type: ${campaignType}
Target Audience: ${audienceSummary}

Rules:
- Use personalization variables naturally where relevant: {{first_name}}, {{stage}}, {{curriculum}}, {{plan}}, {{streak}}.
- Keep the email concise (3 to 4 short paragraphs, optionally with 3 crisp bullet points starting with "• ").
- Avoid spammy words like "FREE!!!", "BUY NOW", or excessive ALL CAPS.
- Return STRICT JSON with exactly these keys:
{
  "subject": "Catchy personalized subject line (under 75 chars, may include 1 emoji)",
  "body": "Email body text with \\n\\n between paragraphs",
  "cta_label": "Actionable 2-5 word CTA button text"
}`;

  const result = await invokeAiJson(aiPrompt);
  return {
    subject: String(result.subject || '').trim(),
    body: String(result.body || '').trim(),
    cta_label: String(result.cta_label || 'Explore Mentara Learning').trim(),
  };
}

/**
 * Dynamically tailors an email's subject & body for an individual user's profile & learning state.
 * Falls back cleanly to original text on any API error or timeout.
 */
async function personalizeForUser({ baseSubject, baseBody, user = {}, context = 'general' }) {
  const firstName = String(user.full_name || 'Learner').trim().split(/\s+/)[0] || 'Learner';
  const stage = user.class_name || 'their stage';
  const curriculum = user.curriculum_name || 'Mentara Learning';
  const role = user.role || 'student';
  const plan = user.is_premium ? 'Premium VIP' : 'Free Tier';
  const streak = Number(user.current_streak ?? 0);

  const aiPrompt = `You are personalizing an email from "Mentara Learning" for one specific recipient.

Recipient Profile:
- First Name: ${firstName}
- Role: ${role}
- Curriculum: ${curriculum}
- Enrolled Stage: ${stage}
- Plan: ${plan}
- Current Learning Streak: ${streak} days
- Email Context: ${context}

Original Subject: ${baseSubject}
Original Body:
${baseBody}

Instructions:
- Keep the exact core message and call-to-action intent of the original email.
- Make the opening and encouragement feel genuinely tailored to this person (for example: acknowledge their ${stage} journey, praise their ${streak}-day streak if > 0 or warmly encourage starting a fresh streak if 0, or speak to them as an educator if role is teacher).
- Do NOT invent fake facts, fake scores, or fake discounts.
- Do NOT leave any raw {{...}} placeholders unreplaced.
- Keep length similar to original.
- Return STRICT JSON with keys "subject" and "body".`;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 9000);
    const result = await Promise.race([
      invokeAiJson(aiPrompt),
      new Promise((_, reject) => {
        controller.signal.addEventListener('abort', () => reject(new Error('AI personalization timed out')));
      }),
    ]);
    clearTimeout(timer);

    if (result?.subject && result?.body) {
      return {
        subject: String(result.subject).trim(),
        body: String(result.body).trim(),
        aiPersonalized: true,
      };
    }
  } catch (err) {
    console.warn(`[AI Email] Per-user personalization fallback for ${user.email}:`, err.message);
  }

  return {
    subject: baseSubject,
    body: baseBody,
    aiPersonalized: false,
  };
}

module.exports = {
  generateCampaignDraft,
  personalizeForUser,
};
