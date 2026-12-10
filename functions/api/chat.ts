import {
  buildTranGiaoSystemInstruction,
  type AdvisorPageContext,
} from '../../src/data/consultantPrompt.ts';

interface ChatMessageInput {
  role: 'user' | 'assistant';
  content: string;
}

interface CloudflareEnv {
  GEMINI_API_KEY?: string;
  GEMINI_MODEL?: string;
}

interface CloudflareContext {
  request: Request;
  env: CloudflareEnv;
}

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
    },
  });
}

export async function onRequestPost(context: CloudflareContext): Promise<Response> {
  try {
    const apiKey = context.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      return jsonResponse(
        {
          error:
            'Chưa cấu hình biến môi trường GEMINI_API_KEY trên Cloudflare Pages.',
        },
        500
      );
    }

    const body = (await context.request.json().catch(() => ({}))) as {
      messages?: unknown;
      context?: AdvisorPageContext;
    };

    if (!Array.isArray(body.messages) || body.messages.length === 0) {
      return jsonResponse({ error: 'Nội dung tin nhắn không hợp lệ.' }, 400);
    }

    const cleanedMessages: ChatMessageInput[] = body.messages
      .slice(-16)
      .filter(
        (m): m is ChatMessageInput =>
          Boolean(m) &&
          typeof m === 'object' &&
          ((m as ChatMessageInput).role === 'user' ||
            (m as ChatMessageInput).role === 'assistant') &&
          typeof (m as ChatMessageInput).content === 'string' &&
          (m as ChatMessageInput).content.trim().length > 0
      )
      .map((m) => ({
        role: m.role,
        content: m.content.trim().slice(0, 2000),
      }));

    if (
      cleanedMessages.length === 0 ||
      cleanedMessages[cleanedMessages.length - 1].role !== 'user'
    ) {
      return jsonResponse({ error: 'Vui lòng nhập câu hỏi cần tư vấn.' }, 400);
    }

    const model = context.env.GEMINI_MODEL?.trim() || 'gemini-2.5-flash';
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const upstreamRes = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        system_instruction: {
          parts: [{ text: buildTranGiaoSystemInstruction(body.context) }],
        },
        contents: cleanedMessages.map((msg) => ({
          role: msg.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: msg.content }],
        })),
      }),
    });

    if (!upstreamRes.ok) {
      if (upstreamRes.status === 429) {
        return jsonResponse(
          {
            error:
              'Hệ thống tư vấn đang có nhiều lượt hỏi cùng lúc. Bạn thử lại sau ít giây nhé.',
          },
          429
        );
      }
      return jsonResponse(
        {
          error:
            'Không thể kết nối trợ lý tư vấn lúc này. Bạn có thể nhắn Zalo 0909.401.496 để được hỗ trợ ngay.',
        },
        502
      );
    }

    const data = (await upstreamRes.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };

    const reply = data.candidates?.[0]?.content?.parts
      ?.map((p) => p.text ?? '')
      .join('')
      .trim();

    if (!reply) {
      return jsonResponse(
        { error: 'Trợ lý chưa nhận được phản hồi phù hợp. Bạn thử hỏi lại nhé.' },
        502
      );
    }

    return jsonResponse({ reply });
  } catch {
    return jsonResponse(
      {
        error:
          'Không thể kết nối trợ lý tư vấn lúc này. Bạn có thể nhắn Zalo 0909.401.496 để được hỗ trợ ngay.',
      },
      500
    );
  }
}
