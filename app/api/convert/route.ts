import { NextRequest } from 'next/server';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get('audio') as unknown as File | null;
    const voice = (formData.get('voice') as string) || 'alloy';
    const apiKey = process.env.OPENAI_API_KEY;

    if (!file) return new Response('no file', { status: 400 });
    if (!apiKey) return new Response('missing OPENAI_API_KEY', { status: 500 });

    // 1) Transcribe via Whisper
    const transcribeRes = await fetch('https://api.openai.com/v1/audio/transcriptions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`
      },
      body: buildWhisperFormData(file)
    });
    if (!transcribeRes.ok) return new Response(await transcribeRes.text(), { status: 500 });
    const { text } = await transcribeRes.json();

    // 2) TTS back into chosen voice
    const ttsRes = await fetch('https://api.openai.com/v1/audio/speech', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ model: 'gpt-4o-mini-tts', voice, input: text, format: 'mp3' })
    });
    if (!ttsRes.ok) return new Response(await ttsRes.text(), { status: 500 });

    const arr = new Uint8Array(await ttsRes.arrayBuffer());
    return new Response(arr, { headers: { 'Content-Type': 'audio/mpeg' } });
  } catch (e: any) {
    return new Response(e?.message || 'error', { status: 500 });
  }
}

function buildWhisperFormData(file: File) {
  const fd = new FormData();
  fd.append('file', file);
  fd.append('model', 'whisper-1');
  return fd;
}
