import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const { messages, model } = await request.json();

    const ollamaUrl = process.env.OLLAMA_URL || 'http://localhost:11434';

    // Convert messages to Ollama format
    const ollamaMessages = messages.map((msg: { role: string; content: string }) => ({
      role: msg.role === 'assistant' ? 'assistant' : 'user',
      content: msg.content,
    }));

    const response = await fetch(`${ollamaUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: model || 'llama3.2',
        messages: ollamaMessages,
        stream: true,
      }),
    });

    if (!response.ok) {
      return NextResponse.json(
        { error: `Ollama is not available. Make sure Ollama is running at ${ollamaUrl}` },
        { status: 502 }
      );
    }

    const stream = new ReadableStream({
      async start(controller) {
        const reader = response.body?.getReader();
        if (!reader) {
          controller.close();
          return;
        }
        const decoder = new TextDecoder();
        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            const text = decoder.decode(value, { stream: true });
            const lines = text.split('\n').filter(Boolean);
            for (const line of lines) {
              try {
                const json = JSON.parse(line);
                if (json.message?.content) {
                  controller.enqueue(new TextEncoder().encode(json.message.content));
                }
              } catch {}
            }
          }
        } catch {}
        controller.close();
      },
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Transfer-Encoding': 'chunked',
      },
    });
  } catch {
    return NextResponse.json(
      { error: 'Failed to connect to Ollama. Make sure it is running locally.' },
      { status: 502 }
    );
  }
}
