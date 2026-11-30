import { NextResponse } from 'next/server';
import Groq from 'groq-sdk';

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

export interface StoryboardResponse {
  title: string;
  enhancedPrompt: string;
  shots: string[];
  frames: string[];
}

async function fetchImageAsDataUrl(url: string): Promise<string | null> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 9000);
    const res = await fetch(url, { signal: controller.signal, cache: 'no-store' });
    clearTimeout(timer);

    if (!res.ok) return null;
    const contentType = res.headers.get('content-type') || 'image/jpeg';
    if (!contentType.startsWith('image/')) return null;

    const arrayBuffer = await res.arrayBuffer();
    const base64 = Buffer.from(arrayBuffer).toString('base64');
    return `data:${contentType};base64,${base64}`;
  } catch {
    return null;
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const prompt = (body?.prompt || '').trim();
    const style = (body?.style || 'Cinematic Film').trim();
    const aspectRatio = (body?.aspectRatio || '16:9').trim();

    if (!prompt) {
      return NextResponse.json({ error: 'Prompt is required.' }, { status: 400 });
    }

    if (!process.env.GROQ_API_KEY) {
      return NextResponse.json(
        { error: 'GROQ_API_KEY is missing in .env.local' },
        { status: 500 }
      );
    }

    const completion = await groq.chat.completions.create({
      model: 'openai/gpt-oss-120b',
      temperature: 0.7,
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'system',
          content:
            'You are a video storyboard planner. Return strictly valid JSON with keys: "title" (short string), "enhancedPrompt" (1-2 sentence improved visual prompt), and "shots" (array of 3 concise visual scene descriptions for opening, middle, and ending shots).',
        },
        {
          role: 'user',
          content: `Prompt: ${prompt}\nStyle: ${style}\nAspect Ratio: ${aspectRatio}`,
        },
      ],
    });

    const raw = completion.choices[0]?.message?.content || '{}';
    const cleaned = raw.replace(/^```json\s*|\s*```$/g, '').trim();

    let parsed: Partial<StoryboardResponse> = {};
    try {
      parsed = JSON.parse(cleaned) as Partial<StoryboardResponse>;
    } catch {
      parsed = {};
    }

    const shots =
      Array.isArray(parsed.shots) && parsed.shots.length > 0
        ? parsed.shots.slice(0, 3).map(String)
        : [
            `${prompt} — wide establishing shot, ${style}`,
            `${prompt} — close-up action shot, ${style}`,
            `${prompt} — dramatic wide closing shot, ${style}`,
          ];

    const dims =
      {
        '16:9': { w: 1280, h: 720 },
        '9:16': { w: 720, h: 1280 },
        '1:1': { w: 960, h: 960 },
      }[aspectRatio as '16:9' | '9:16' | '1:1'] || { w: 1280, h: 720 };

    const seedBase = Date.now();
    const fetchedFrames = await Promise.all(
      shots.map((shot, idx) => {
        const encoded = encodeURIComponent(
          `${shot}, ${style}, cinematic photography, no text, no watermark`
        );
        const url = `https://image.pollinations.ai/prompt/${encoded}?width=${dims.w}&height=${dims.h}&nologo=true&seed=${seedBase + idx}`;
        return fetchImageAsDataUrl(url);
      })
    );

    const frames = fetchedFrames.filter((item): item is string => Boolean(item));

    const payload: StoryboardResponse = {
      title: parsed.title ? String(parsed.title) : 'AI Generated Video',
      enhancedPrompt: parsed.enhancedPrompt ? String(parsed.enhancedPrompt) : prompt,
      shots,
      frames,
    };

    return NextResponse.json(payload);
  } catch (err: unknown) {
    console.error('API /generate error:', err);
    const message = err instanceof Error ? err.message : 'Failed to generate storyboard.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}