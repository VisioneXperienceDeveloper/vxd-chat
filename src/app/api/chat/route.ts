import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenerativeAI, Content, Part } from "@google/generative-ai";

export async function POST(request: NextRequest) {
  try {
    const { messages, media, groupContext } = await request.json();

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: 'GEMINI_API_KEY is not configured. Please set it in your .env.local file.' },
        { status: 500 }
      );
    }

    const ai = new GoogleGenerativeAI(apiKey);

    // Build conversation history
    const contents: Content[] = [];

    // Add group context if available
    if (groupContext && groupContext.length > 0) {
      contents.push({
        role: 'user',
        parts: [{
          text: `[System context from related conversations in this group]:\n${groupContext.map((m: { role: string; content: string }) => `${m.role}: ${m.content}`).join('\n')}\n\n[Current conversation follows]`
        }],
      });
      contents.push({
        role: 'model',
        parts: [{ text: 'I understand the context from related conversations. I\'ll use this context to provide better answers.' }],
      });
    }

    // Add conversation messages
    for (const msg of messages) {
      const parts: Part[] = [];

      if (msg.content) {
        parts.push({ text: msg.content });
      }

      if (msg.media && msg.media.length > 0) {
        for (const m of msg.media) {
          if (m.base64 && m.mimeType) {
            parts.push({
              inlineData: {
                mimeType: m.mimeType,
                data: m.base64.split(',').pop() || m.base64,
              },
            });
          }
        }
      }

      if (parts.length > 0) {
        contents.push({
          role: msg.role === 'user' ? 'user' : 'model',
          parts,
        });
      }
    }

    // Try models in order of preference
    const models = ['gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-1.5-flash', 'gemini-1.5-pro'];

    // Stream response
    const stream = new ReadableStream({
      async start(controller) {
        let lastError: unknown = null;

        for (const model of models) {
          try {
            const generativeModel = ai.getGenerativeModel({ model });
            const response = await generativeModel.generateContentStream({
              contents,
            });

            for await (const chunk of response.stream) {
              const text = chunk.text();
              if (text) {
                controller.enqueue(new TextEncoder().encode(text));
              }
            }
            controller.close();
            return; // Success, exit
          } catch (error: unknown) {
            lastError = error;
            const errorStr = error instanceof Error ? error.message : String(error);

            // If rate limited, try next model
            if (errorStr.includes('429') || errorStr.includes('RESOURCE_EXHAUSTED') || errorStr.includes('quota')) {
              continue;
            }

            // For other errors, report immediately
            controller.enqueue(new TextEncoder().encode(
              `❌ API 오류: ${errorStr}\n\n` +
              `💡 해결 방법:\n` +
              `- API 키가 올바른지 확인하세요\n` +
              `- https://ai.google.dev 에서 할당량을 확인하세요`
            ));
            controller.close();
            return;
          }
        }

        // All models rate limited
        const errorStr = lastError instanceof Error ? lastError.message : String(lastError);
        controller.enqueue(new TextEncoder().encode(
          `⏳ API 할당량 초과 (Rate Limit)\n\n` +
          `모든 Gemini 모델의 무료 할당량이 초과되었습니다.\n\n` +
          `💡 해결 방법:\n` +
          `1. 약 1분 후에 다시 시도하세요\n` +
          `2. Ollama (로컬 AI)로 전환하세요 (헤더의 모델 선택기 사용)\n` +
          `3. Google AI Studio에서 유료 플랜으로 업그레이드하세요\n\n` +
          `🔗 할당량 확인: https://ai.google.dev/gemini-api/docs/rate-limits`
        ));
        controller.close();
      },
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Transfer-Encoding': 'chunked',
      },
    });
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Internal server error';
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}
