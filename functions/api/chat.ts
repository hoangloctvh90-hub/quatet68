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

    const customModel = context.env.GEMINI_MODEL?.trim();
    const candidateModels = customModel
      ? [customModel, 'gemini-3.5-flash-lite', 'gemini-4-hydrogen']
      : ['gemini-3.5-flash-lite', 'gemini-4-hydrogen'];

    const requestBody = JSON.stringify({
      system_instruction: {
        parts: [{ text: buildTranGiaoSystemInstruction(body.context) }],
      },
      contents: cleanedMessages.map((msg) => ({
        role: msg.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: msg.content }],
      })),
    });

    let lastStatus = 502;
    let lastUpstreamMsg = '';

    for (const modelName of candidateModels) {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        modelName
      )}:generateContent?key=${encodeURIComponent(apiKey)}`;

      for (let attempt = 0; attempt < 2; attempt++) {
        if (attempt > 0) {
          await new Promise((r) => setTimeout(r, 500));
        }

        const upstreamRes = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: requestBody,
        });

        if (upstreamRes.ok) {
          const data = (await upstreamRes.json()) as {
            candidates?: Array<{
              content?: { parts?: Array<{ text?: string }> };
            }>;
          };

          const reply = data.candidates?.[0]?.content?.parts
            ?.map((p) => p.text ?? '')
            .join('')
            .trim();

          if (reply) {
            return jsonResponse({ reply });
          }
          lastStatus = 502;
          break;
        }

        lastStatus = upstreamRes.status;
        const errJson = (await upstreamRes.json().catch(() => ({}))) as {
          error?: { message?: string };
        };
        lastUpstreamMsg = errJson.error?.message || '';

        // Stop immediately if the API key itself is invalid/unauthorized
        if (lastStatus === 400 || lastStatus === 401 || lastStatus === 403) {
          return jsonResponse(
            {
              error: `GEMINI_API_KEY trên Cloudflare chưa hợp lệ hoặc chưa được cấp quyền (${lastStatus}). Bạn kiểm tra lại mã key trong Variables and Secrets nhé.`,
            },
            lastStatus
          );
        }

        // If model name is not found (404), skip retrying same model and move to next candidate
        if (lastStatus === 404) {
          break;
        }
      }
    }

    if (lastStatus === 429 || lastStatus === 503) {
      return jsonResponse(
        {
          error:
            'Hệ thống AI đang quá tải tạm thời. Bạn bấm "Thử gửi lại" sau vài giây hoặc nhắn Zalo 0909.401.496 nhé.',
        },
        lastStatus
      );
    }

    return jsonResponse(
      {
        error: lastUpstreamMsg
          ? `Lỗi kết nối AI (${lastStatus}): ${lastUpstreamMsg}`
          : `Chưa thể kết nối trợ lý tư vấn lúc này (mã ${lastStatus}). Bạn có thể nhắn Zalo 0909.401.496 để được hỗ trợ ngay.`,
      },
      502
    );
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
