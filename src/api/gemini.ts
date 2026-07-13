/**
 * Gemini API integration for the Coach screen.
 * Add your key to .env: EXPO_PUBLIC_GEMINI_API_KEY=...
 */

const GEMINI_API_KEY = process.env.EXPO_PUBLIC_GEMINI_API_KEY ?? '';
const GEMINI_URL =
  'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent';

export type ChatMessage = {
  role: 'user' | 'model';
  text: string;
};

export async function sendToGemini(
  messages: ChatMessage[],
  systemPrompt: string,
): Promise<string> {
  if (!GEMINI_API_KEY) {
    return 'No Gemini API key set. Add EXPO_PUBLIC_GEMINI_API_KEY to your .env file.';
  }

  const contents = messages.map((m) => ({
    role: m.role,
    parts: [{ text: m.text }],
  }));

  const body = {
    system_instruction: { parts: [{ text: systemPrompt }] },
    contents,
    generationConfig: {
      temperature: 0.7,
      maxOutputTokens: 1024,
    },
  };

  const res = await fetch(`${GEMINI_URL}?key=${GEMINI_API_KEY}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Gemini error: ${err}`);
  }

  const json = await res.json();
  return json?.candidates?.[0]?.content?.parts?.[0]?.text ?? 'No response.';
}
