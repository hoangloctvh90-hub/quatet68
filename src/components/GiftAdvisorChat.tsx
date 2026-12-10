import { Fragment, useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import {
  AlertCircle,
  ExternalLink,
  Loader2,
  MessageSquareText,
  RotateCcw,
  Send,
  X,
} from 'lucide-react';
import type { AdvisorPageContext } from '../data/consultantPrompt';
import { ZALO_CONTACTS } from '../data/slides';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

interface GiftAdvisorChatProps {
  context: AdvisorPageContext;
}

const INITIAL_GREETING: ChatMessage = {
  id: 'welcome',
  role: 'assistant',
  content:
    'Chào bạn, mình là trợ lý tư vấn Quà Tết Trân Giao. Bạn cần gợi ý **mẫu hộp đẹp**, chọn quà **hợp mệnh phong thủy / đối tượng biếu tặng**, hay tính **mức số lượng hời nhất** cứ nhắn mình nhé!',
};

const QUICK_PROMPTS = [
  'Tặng đối tác tầm 700k nên chọn set nào sang?',
  'Đặt 18 hộp có cách nào hời hơn không?',
  'Người mệnh Hỏa hoặc Kim hợp mẫu hộp nào?',
  'Quà cho người lớn tuổi không dùng rượu?',
];

function renderFormattedLine(line: string, lineKey: string) {
  const segments = line.split(/(\*\*[^*]+\*\*)/g);
  return (
    <Fragment key={lineKey}>
      {segments.map((segment, idx) => {
        if (segment.startsWith('**') && segment.endsWith('**') && segment.length > 4) {
          return (
            <strong key={`${lineKey}-${idx}`} className="font-semibold text-[#2A0A0B]">
              {segment.slice(2, -2)}
            </strong>
          );
        }
        return <Fragment key={`${lineKey}-${idx}`}>{segment}</Fragment>;
      })}
    </Fragment>
  );
}

function MessageBody({ content, isUser }: { content: string; isUser: boolean }) {
  if (isUser) {
    return <p className="whitespace-pre-wrap leading-relaxed">{content}</p>;
  }

  const lines = content.split('\n');
  return (
    <div className="space-y-1.5 leading-relaxed">
      {lines.map((rawLine, index) => {
        const line = rawLine.trim();
        if (!line) {
          return <div key={`sp-${index}`} className="h-1" aria-hidden="true" />;
        }

        const bulletMatch = line.match(/^[-*•]\s+(.*)$/);
        if (bulletMatch) {
          return (
            <div key={`li-${index}`} className="flex items-start gap-2 pl-0.5">
              <span className="mt-2 w-1 h-1 rounded-full bg-[#781214] shrink-0" aria-hidden="true" />
              <span className="min-w-0 flex-1">
                {renderFormattedLine(bulletMatch[1], `li-${index}`)}
              </span>
            </div>
          );
        }

        return (
          <p key={`p-${index}`}>{renderFormattedLine(line, `p-${index}`)}</p>
        );
      })}
    </div>
  );
}

export function GiftAdvisorChat({ context }: GiftAdvisorChatProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([INITIAL_GREETING]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [streamingMsgId, setStreamingMsgId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [lastFailedText, setLastFailedText] = useState('');

  const listEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const timer = window.setTimeout(() => {
      inputRef.current?.focus();
      listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 60);
    return () => window.clearTimeout(timer);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    listEndRef.current?.scrollIntoView({
      behavior: streamingMsgId ? 'auto' : 'smooth',
    });
  }, [isOpen, messages, isLoading, errorMsg, streamingMsgId]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen]);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  const sendMessage = async (rawText: string, isRetry = false) => {
    const trimmed = rawText.trim();
    if (!trimmed || isLoading || streamingMsgId) return;

    setErrorMsg('');
    setLastFailedText('');

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: trimmed,
    };

    const conversationForApi = isRetry
      ? messages
      : [...messages, userMsg];

    if (!isRetry) {
      setMessages(conversationForApi);
      setInput('');
    }

    const apiMessages = conversationForApi
      .filter((m) => m.id !== 'welcome')
      .map((m) => ({ role: m.role, content: m.content }));

    const controller = new AbortController();
    abortControllerRef.current = controller;
    setIsLoading(true);

    const assistantId = `a-${Date.now()}`;
    let fullTarget = '';
    let shownLen = 0;
    let streamFinished = false;
    let addedBubble = false;
    let typingTimer: number | null = null;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const stopTypingLoop = () => {
      if (typingTimer !== null) {
        window.clearInterval(typingTimer);
        typingTimer = null;
      }
    };

    const ensureAssistantBubble = (initialContent: string) => {
      if (!addedBubble) {
        addedBubble = true;
        setIsLoading(false);
        setStreamingMsgId(assistantId);
        setMessages((prev) => [
          ...prev,
          { id: assistantId, role: 'assistant', content: initialContent },
        ]);
      } else {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId ? { ...m, content: initialContent } : m
          )
        );
      }
    };

    const startTypingLoop = () => {
      if (prefersReducedMotion) {
        shownLen = fullTarget.length;
        ensureAssistantBubble(fullTarget);
        if (streamFinished) setStreamingMsgId(null);
        return;
      }

      if (typingTimer !== null) return;
      typingTimer = window.setInterval(() => {
        if (controller.signal.aborted) {
          stopTypingLoop();
          return;
        }
        if (shownLen < fullTarget.length) {
          const backlog = fullTarget.length - shownLen;
          const step = Math.min(8, Math.max(2, Math.ceil(backlog * 0.12)));
          shownLen = Math.min(fullTarget.length, shownLen + step);
          ensureAssistantBubble(fullTarget.slice(0, shownLen));
        } else if (streamFinished) {
          stopTypingLoop();
          setStreamingMsgId(null);
        }
      }, 22);
    };

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: apiMessages,
          context,
          stream: true,
        }),
        signal: controller.signal,
      });

      const contentType = res.headers.get('content-type') || '';

      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        if (res.status === 404) {
          throw new Error(
            'Chưa tìm thấy cổng kết nối /api/chat (cần có file functions/api/chat.ts trên GitHub).'
          );
        }
        throw new Error(
          data.error ||
            `Chưa thể kết nối trợ lý tư vấn lúc này (mã ${res.status}). Bạn thử lại hoặc nhắn Zalo 0909.401.496 nhé.`
        );
      }

      // Fallback if endpoint returned JSON instead of SSE
      if (!contentType.includes('text/event-stream') || !res.body) {
        const data = (await res.json().catch(() => ({}))) as {
          reply?: string;
          error?: string;
        };
        if (!data.reply) {
          throw new Error(
            data.error ||
              'Trợ lý chưa nhận được phản hồi phù hợp. Bạn thử hỏi lại nhé.'
          );
        }
        fullTarget = data.reply;
        streamFinished = true;
        startTypingLoop();
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let sseBuffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        sseBuffer += decoder.decode(value, { stream: true });
        const lines = sseBuffer.split('\n');
        sseBuffer = lines.pop() ?? '';

        for (const rawLine of lines) {
          const line = rawLine.trim();
          if (!line.startsWith('data:')) continue;
          const payload = line.slice(5).trim();
          if (!payload || payload === '[DONE]') continue;

          let parsed: { delta?: string; error?: string; done?: boolean };
          try {
            parsed = JSON.parse(payload) as {
              delta?: string;
              error?: string;
              done?: boolean;
            };
          } catch {
            continue;
          }

          if (parsed.error) {
            throw new Error(parsed.error);
          }

          if (parsed.delta) {
            fullTarget += parsed.delta;
            startTypingLoop();
          }
        }
      }

      streamFinished = true;
      if (!fullTarget.trim()) {
        throw new Error(
          'Trợ lý chưa nhận được phản hồi phù hợp. Bạn thử hỏi lại nhé.'
        );
      }
      startTypingLoop();
    } catch (err) {
      if ((err as { name?: string })?.name === 'AbortError') {
        stopTypingLoop();
        setIsLoading(false);
        setStreamingMsgId(null);
        return;
      }
      stopTypingLoop();
      setStreamingMsgId(null);
      setIsLoading(false);
      if (addedBubble) {
        setMessages((prev) => prev.filter((m) => m.id !== assistantId));
      }
      const message =
        err instanceof Error && err.message
          ? err.message
          : 'Không thể kết nối trợ lý tư vấn lúc này.';
      setErrorMsg(message);
      setLastFailedText(trimmed);
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
      if (!addedBubble) {
        setIsLoading(false);
      }
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  const handleInputKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void sendMessage(input);
    }
  };

  const handleReset = () => {
    abortControllerRef.current?.abort();
    setMessages([INITIAL_GREETING]);
    setErrorMsg('');
    setLastFailedText('');
    setIsLoading(false);
    setStreamingMsgId(null);
    setInput('');
    inputRef.current?.focus();
  };

  const isBusy = isLoading || Boolean(streamingMsgId);
  const showQuickStarters = messages.length === 1 && !isBusy;

  return (
    <>
      {!isOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label="Mở trợ lý tư vấn chọn Quà Tết"
          className="fixed bottom-4 left-4 lg:left-auto lg:right-5 lg:bottom-5 z-40 h-11 px-4 rounded-xl bg-[#781214] hover:bg-[#5A0D0E] text-[#FFFDF9] border border-[#D4A24C]/40 shadow-lg flex items-center gap-2 text-xs font-semibold whitespace-nowrap transition-transform duration-150 hover:-translate-y-0.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#781214] focus-visible:ring-offset-2"
        >
          <MessageSquareText className="w-4 h-4 text-[#E5B869] shrink-0" />
          <span>Tư vấn chọn quà</span>
        </button>
      )}

      {isOpen && (
        <section
          role="dialog"
          aria-modal="false"
          aria-label="Trợ lý tư vấn Quà Tết Trân Giao"
          className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-5 sm:bottom-5 sm:w-[400px] h-[min(78vh,580px)] z-50 flex flex-col rounded-2xl border border-[#DFCFAF] bg-[#FFFDF9] text-[#2A0A0B] shadow-2xl overflow-hidden"
        >
          {/* Header */}
          <div className="bg-[#781214] text-[#FFFDF9] px-4 py-3 flex items-center justify-between gap-3 shrink-0">
            <div className="min-w-0">
              <h2 className="font-editorial text-sm font-semibold text-[#FFFDF9] truncate">
                Tư vấn Quà Tết Trân Giao
              </h2>
              <p className="text-[11px] text-[#F5E6D0]/90 truncate mt-0.5">
                Chọn mẫu hợp mệnh · Tối ưu ngân sách · Báo mốc hời nhất
              </p>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={handleReset}
                title="Bắt đầu cuộc trò chuyện mới"
                aria-label="Bắt đầu cuộc trò chuyện mới"
                className="w-9 h-9 rounded-lg flex items-center justify-center text-[#F5E6D0] hover:bg-[#5A0D0E] hover:text-white transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                title="Đóng cửa sổ tư vấn"
                aria-label="Đóng cửa sổ tư vấn"
                className="w-9 h-9 rounded-lg flex items-center justify-center text-[#F5E6D0] hover:bg-[#5A0D0E] hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto px-4 py-3.5 space-y-3 bg-[#FAF5EC]/75">
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[86%] rounded-2xl px-3.5 py-2.5 text-[13px] ${
                      isUser
                        ? 'bg-[#781214] text-[#FFFDF9] rounded-br-sm'
                        : 'bg-[#FFFDF9] text-[#2A0A0B] border border-[#E5D8C3] rounded-bl-sm shadow-xs'
                    }`}
                  >
                    <MessageBody content={msg.content} isUser={isUser} />
                  </div>
                </div>
              );
            })}

            {showQuickStarters && (
              <div className="pt-1 space-y-1.5">
                <p className="text-[11px] font-medium text-[#6E494A]">
                  Gợi ý câu hỏi nhanh:
                </p>
                <div className="flex flex-col gap-1.5">
                  {QUICK_PROMPTS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => void sendMessage(q)}
                      className="text-left text-xs font-medium text-[#4A2526] bg-[#FFFDF9] hover:bg-[#F5EBD9] border border-[#E5D8C3] hover:border-[#781214] rounded-xl px-3 py-2 transition-colors cursor-pointer"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {isLoading && (
              <div className="flex justify-start">
                <div className="inline-flex items-center gap-2 rounded-2xl rounded-bl-sm px-3.5 py-2.5 text-xs text-[#6E494A] bg-[#FFFDF9] border border-[#E5D8C3]">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#781214]" />
                  <span>Đang chọn gợi ý phù hợp...</span>
                </div>
              </div>
            )}

            {errorMsg && (
              <div className="rounded-xl border border-[#FCA5A5] bg-[#FEF2F2] p-3 text-xs text-[#991B1B] space-y-2">
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <p className="leading-relaxed">{errorMsg}</p>
                </div>
                {lastFailedText && (
                  <button
                    type="button"
                    onClick={() => void sendMessage(lastFailedText, true)}
                    className="text-xs font-semibold text-[#781214] underline cursor-pointer"
                  >
                    Thử gửi lại
                  </button>
                )}
              </div>
            )}

            <div ref={listEndRef} />
          </div>

          {/* Direct Zalo CTA strip */}
          <div className="px-4 py-2 bg-[#F5EBD9]/75 border-t border-[#E5D8C3] flex items-center justify-between gap-2 text-[11px] text-[#5A3A3B] shrink-0">
            <span className="truncate">Chốt mẫu & nhận báo giá nhanh:</span>
            <a
              href={ZALO_CONTACTS.primaryUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-[#781214] hover:underline whitespace-nowrap shrink-0"
            >
              <span>Zalo {ZALO_CONTACTS.primaryLabel}</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>

          {/* Input Composer */}
          <form
            onSubmit={handleSubmit}
            className="p-3 bg-[#FFFDF9] border-t border-[#E5D8C3] flex items-center gap-2 shrink-0"
          >
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleInputKeyDown}
              placeholder="Hỏi về set quà, mệnh phong thủy, số lượng..."
              maxLength={600}
              disabled={isBusy}
              aria-label="Nhập câu hỏi tư vấn Quà Tết"
              className="flex-1 min-w-0 h-10 px-3 rounded-lg border border-[#DFCFAF] bg-[#FAF5EC] text-[13px] text-[#2A0A0B] placeholder:text-[#8C6869] focus:outline-none focus:border-[#781214] disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={isBusy || !input.trim()}
              aria-label="Gửi câu hỏi"
              className="w-10 h-10 rounded-lg bg-[#781214] hover:bg-[#5A0D0E] disabled:opacity-45 text-white flex items-center justify-center transition-colors shrink-0 cursor-pointer disabled:cursor-not-allowed"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </section>
      )}
    </>
  );
}
