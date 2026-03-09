import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenerativeAI } from "@google/generative-ai";

export async function POST(request: NextRequest) {
  try {
    const { selectedText, question, messageContext } = await request.json();

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: 'GEMINI_API_KEY is not configured.' },
        { status: 500 }
      );
    }

    const ai = new GoogleGenerativeAI(apiKey);

    const prompt = `You are a helpful side assistant. The user is reading an AI response and has selected some text to ask a follow-up question about it.

Selected text from the response:
"${selectedText}"

${messageContext ? `Full message context:\n${messageContext}\n` : ''}

User's question: ${question}

Please provide a concise, helpful answer. Keep it brief but informative. Use markdown formatting when appropriate.`;

    const generativeModel = ai.getGenerativeModel({ model: 'gemini-2.5-flash' });
    const response = await generativeModel.generateContentStream({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
    });

    const stream = new ReadableStream({
      async start(controller) {
        try {
          for await (const chunk of response.stream) {
            const text = chunk.text();
            if (text) {
              controller.enqueue(new TextEncoder().encode(text));
            }
          }
          controller.close();
        } catch (error: unknown) {
          const errorMessage = error instanceof Error ? error.message : 'Stream error';
          controller.enqueue(new TextEncoder().encode(`\n\n[Error: ${errorMessage}]`));
          controller.close();
        }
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
