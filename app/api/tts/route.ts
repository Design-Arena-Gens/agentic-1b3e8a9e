import { NextRequest } from 'next/server';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  try {
    const { text, voice = 'alloy', emotion = 'neutral' } = await req.json();
    const apiKey = process.env.OPENAI_API_KEY;

    if (!apiKey) {
      // Fallback: WebSpeech not available server-side; return simple speech-like tone as empty mp3
      return new Response(new Blob([]), { headers: { 'Content-Type': 'audio/mpeg' } });
    }

    const prompt = `[${emotion}] ` + text;

    const resp = await fetch('https://api.openai.com/v1/audio/speech', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini-tts',
        voice,
        input: prompt,
        format: 'mp3'
      })
    });

    if (!resp.ok) {
      const t = await resp.text();
      return new Response(t, { status: 500 });
    }

    const arr = new Uint8Array(await resp.arrayBuffer());
    return new Response(arr, { headers: { 'Content-Type': 'audio/mpeg' } });
  } catch (e: any) {
    return new Response(e?.message || 'error', { status: 500 });
  }
}
