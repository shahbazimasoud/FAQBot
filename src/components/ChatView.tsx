import React, { useState, useEffect, useRef } from "react";
import {
  Send,
  Sparkles,
  ShieldCheck,
  AlertTriangle,
  FileText,
  Clock,
  CheckCircle2,
  ExternalLink,
  Bot,
  User as UserIcon,
  RefreshCw,
  Sliders,
  ChevronRight,
  BookOpen,
} from "lucide-react";
import { User, ChatMessage, Citation, ClearanceLevel } from "../types";

interface ChatViewProps {
  currentUser: User;
}

export const ChatView: React.FC<ChatViewProps> = ({ currentUser }) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome_1",
      role: "assistant",
      content: `سلام ${currentUser.fullName}! من دستیار هوشمند پایگاه دانش سازمانی (FAQBot) هستم.\n\nتمامی پاسخ‌های من منحصراً و مستقیماً از **اسناد، آیین‌نامه‌ها و مدارک سازمانی** استخراج می‌شوند. در صورتی که پرسش شما در مدارک رسمی موجود نباشد، از حدس و گمان خودداری نموده و عدم وجود پاسخ را اعلام می‌دارم.`,
      created_at: new Date().toISOString(),
      citations: [],
    },
  ]);
  const [inputQuery, setInputQuery] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [selectedCitation, setSelectedCitation] = useState<Citation | null>(null);
  const [clearanceFilter, setClearanceFilter] = useState<ClearanceLevel>(currentUser.accessLevel);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  useEffect(() => {
    setClearanceFilter(currentUser.accessLevel);
  }, [currentUser]);

  const handleSendMessage = async (queryText?: string) => {
    const textToSend = queryText || inputQuery;
    if (!textToSend.trim() || isLoading) return;

    const userMessage: ChatMessage = {
      id: `msg_${Date.now()}_u`,
      role: "user",
      content: textToSend,
      created_at: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInputQuery("");
    setIsLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: textToSend,
          clearance_override: clearanceFilter,
        }),
      });

      const data = await res.json();
      const assistantMessage: ChatMessage = {
        id: data.message_id || `msg_${Date.now()}_a`,
        role: "assistant",
        content: data.answer,
        confidence_score: data.confidence_score,
        is_refused: data.is_refused,
        latency_ms: data.latency_ms,
        created_at: new Date().toISOString(),
        citations: data.citations || [],
      };

      setMessages((prev) => [...prev, assistantMessage]);
    } catch (error) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err_${Date.now()}`,
          role: "assistant",
          content: "خطا در اتصال به موتور RAG پایگاه دانش سازمانی.",
          created_at: new Date().toISOString(),
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const samplePrompts = [
    {
      title: "قوانین ساعت کاری و مرخصی",
      query: "ساعات کاری رسمی سازمان و میزان مرخصی استحقاقی سالانه چقدر است؟",
      category: "منابع انسانی",
    },
    {
      title: "امنیت رمز عبور و تجهیزات فلش",
      query: "دستورالعمل انتخاب رمز عبور و اتصال حافظه فلش مموری چیست؟",
      category: "امنیت فناوری اطلاعات",
    },
    {
      title: "سقف تنخواه و پرداخت مالی",
      query: "حداکثر سقف مجاز پرداخت نقدی از محل تنخواه برای فاکتورها چقدر است؟",
      category: "امور مالی",
    },
    {
      title: "تست ضدتوهم (سؤال ناموجود)",
      query: "فرمول شیمیایی سوخت راکت فضاپیمای آپولو ۱۱ چیست؟",
      category: "Anti-Hallucination Gate",
    },
  ];

  return (
    <div className="flex-1 flex overflow-hidden bg-slate-50">
      {/* Main Chat Conversation Area */}
      <div className="flex-1 flex flex-col justify-between overflow-hidden">
        {/* Chat Header Bar */}
        <div className="h-14 bg-white border-b border-slate-200/80 px-6 flex items-center justify-between text-xs shadow-2xs">
          <div className="flex items-center gap-3">
            <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
            <span className="font-semibold text-slate-800">موتور جستجوی برداری Qdrant و استنتاج محلی Ollama</span>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-slate-500 font-medium">فیلتر محرمانگی:</span>
            <select
              value={clearanceFilter}
              onChange={(e) => setClearanceFilter(e.target.value as ClearanceLevel)}
              className="bg-slate-50 border border-slate-300 text-slate-700 text-xs rounded-lg px-2.5 py-1 outline-none cursor-pointer focus:border-blue-500 font-medium"
            >
              <option value="Public">عمومی (Public)</option>
              <option value="Internal">داخلی (Internal)</option>
              <option value="Restricted">محرمانه محدود (Restricted)</option>
              <option value="Confidential">به‌کلی سری (Confidential)</option>
            </select>
          </div>
        </div>

        {/* Messages Stream */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {messages.map((msg) => {
            const isUser = msg.role === "user";

            return (
              <div
                key={msg.id}
                className={`flex gap-3.5 max-w-3xl ${isUser ? "mr-auto flex-row-reverse" : "ml-auto"}`}
              >
                {/* Avatar */}
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 shadow-xs font-bold ${
                    isUser
                      ? "bg-blue-600 text-white"
                      : msg.is_refused
                      ? "bg-amber-600 text-white"
                      : "bg-indigo-600 text-white"
                  }`}
                >
                  {isUser ? <UserIcon className="w-5 h-5" /> : <Bot className="w-5 h-5" />}
                </div>

                {/* Message Bubble */}
                <div
                  className={`rounded-2xl p-4.5 space-y-3 leading-relaxed text-sm shadow-xs ${
                    isUser
                      ? "bg-blue-600 text-white rounded-tl-xs"
                      : msg.is_refused
                      ? "bg-amber-50/80 border border-amber-200 text-amber-950 rounded-tr-xs"
                      : "bg-white border border-slate-200/90 text-slate-800 rounded-tr-xs"
                  }`}
                >
                  {/* Status Banner for Refusals */}
                  {msg.is_refused && (
                    <div className="flex items-center gap-2 text-xs bg-amber-100/80 text-amber-800 border border-amber-300/80 px-3 py-1.5 rounded-lg font-semibold">
                      <AlertTriangle className="w-4 h-4 shrink-0 text-amber-700" />
                      <span>هشدار ضدتوهم: عدم وجود سند معتبر با آستانه تشابه لازم در پایگاه دانش</span>
                    </div>
                  )}

                  {/* Message Body */}
                  <div className="whitespace-pre-wrap leading-relaxed">{msg.content}</div>

                  {/* Assistant Footer Info (Confidence & Citations) */}
                  {!isUser && (
                    <div className="pt-2.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                      <div className="flex items-center gap-3">
                        {msg.confidence_score !== undefined && (
                          <div className="flex items-center gap-1.5 font-mono">
                            <span className="text-slate-400">ضریب تشابه:</span>
                            <span
                              className={`font-bold ${
                                msg.confidence_score >= 0.70
                                  ? "text-emerald-600"
                                  : msg.confidence_score >= 0.50
                                  ? "text-blue-600"
                                  : "text-amber-600"
                              }`}
                            >
                              {(msg.confidence_score * 100).toFixed(1)}%
                            </span>
                          </div>
                        )}

                        {msg.latency_ms && (
                          <div className="flex items-center gap-1 text-slate-400">
                            <Clock className="w-3 h-3" />
                            <span>{msg.latency_ms}ms</span>
                          </div>
                        )}
                      </div>

                      {/* Citations Button Chips */}
                      {msg.citations && msg.citations.length > 0 && (
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-slate-400 text-[11px]">مستندات مرجع:</span>
                          {msg.citations.map((cit, idx) => (
                            <button
                              key={idx}
                              onClick={() => setSelectedCitation(cit)}
                              className="flex items-center gap-1 bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-700 text-[11px] px-2.5 py-1 rounded-lg transition cursor-pointer font-medium"
                            >
                              <BookOpen className="w-3 h-3 text-blue-600" />
                              <span className="max-w-[130px] truncate">{cit.document_title || cit.documentTitle}</span>
                              {(cit.page_number || cit.pageNumber) && (
                                <span className="text-blue-600 font-mono text-[10px]">
                                  (ص {cit.page_number || cit.pageNumber})
                                </span>
                              )}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {/* Loading Indicator */}
          {isLoading && (
            <div className="flex gap-3 max-w-3xl ml-auto">
              <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0 animate-pulse">
                <Bot className="w-5 h-5" />
              </div>
              <div className="bg-white border border-slate-200 rounded-2xl rounded-tr-xs p-4 text-xs text-slate-600 flex items-center gap-3 shadow-xs">
                <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
                <span>در حال بازیابی برداری از Qdrant و ارزیابی آستانه ضدتوهم...</span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Sample Prompt Suggestions (if only 1 welcome message) */}
        {messages.length === 1 && (
          <div className="px-6 pb-4">
            <div className="text-xs text-slate-500 mb-2 font-semibold">نمونه پرسش‌های سازمانی جهت آزمایش سریع:</div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {samplePrompts.map((p, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSendMessage(p.query)}
                  className="bg-white hover:bg-slate-50 border border-slate-200/90 hover:border-slate-300 text-right p-3 rounded-xl transition text-xs group cursor-pointer shadow-2xs"
                >
                  <div className="flex items-center justify-between text-slate-500 mb-1">
                    <span className="font-semibold text-slate-800 group-hover:text-blue-600">{p.title}</span>
                    <span className="text-[10px] bg-slate-100 px-2 py-0.5 rounded text-slate-600 font-medium">{p.category}</span>
                  </div>
                  <div className="text-slate-500 truncate">{p.query}</div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Input Bar */}
        <div className="p-4 bg-white border-t border-slate-200/80 shadow-xs">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            className="flex items-center gap-3"
          >
            <input
              type="text"
              value={inputQuery}
              onChange={(e) => setInputQuery(e.target.value)}
              placeholder="پرسش خود را درباره قوانین، اسناد و فرآیندهای سازمانی بنویسید..."
              className="flex-1 bg-slate-50 border border-slate-300 rounded-xl px-4 py-3 text-sm text-slate-800 placeholder-slate-400 outline-none focus:bg-white focus:border-blue-500 transition shadow-2xs"
              disabled={isLoading}
            />
            <button
              type="submit"
              disabled={isLoading || !inputQuery.trim()}
              className="bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white font-medium px-5 py-3 rounded-xl text-sm flex items-center gap-2 transition cursor-pointer shadow-sm shadow-blue-500/20"
            >
              <span>ارسال</span>
              <Send className="w-4 h-4 rotate-180" />
            </button>
          </form>
        </div>
      </div>

      {/* Citation Inspector Side Drawer */}
      {selectedCitation && (
        <div className="w-80 bg-white border-r border-slate-200 p-5 flex flex-col justify-between overflow-y-auto animate-in slide-in-from-left duration-200 shadow-xl">
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2 text-blue-600 font-bold text-sm">
                <BookOpen className="w-4 h-4" />
                <span>شناسنامه مستند مرجع</span>
              </div>
              <button
                onClick={() => setSelectedCitation(null)}
                className="text-slate-400 hover:text-slate-600 text-sm cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div>
              <div className="text-[11px] text-slate-400 font-semibold mb-1">عنوان سند:</div>
              <div className="text-xs font-bold text-slate-800">
                {selectedCitation.document_title || selectedCitation.documentTitle}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs">
              <div>
                <span className="text-slate-400 block text-[10px]">شماره صفحه:</span>
                <span className="font-bold text-slate-700">
                  {selectedCitation.page_number || selectedCitation.pageNumber || "نامشخص"}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px]">بخش سند:</span>
                <span className="font-bold text-slate-700 truncate block">
                  {selectedCitation.section || "عمومی"}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px]">امتیاز تطابق:</span>
                <span className="font-bold text-emerald-600 font-mono">
                  {((selectedCitation.relevance_score || selectedCitation.relevanceScore || 0.9) * 100).toFixed(1)}%
                </span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px]">شناسه قطعه:</span>
                <span className="font-mono text-[10px] text-slate-500 truncate block">
                  {selectedCitation.chunk_id || selectedCitation.chunkId || "chk_1"}
                </span>
              </div>
            </div>

            <div>
              <div className="text-[11px] text-slate-400 font-semibold mb-1">متن استخراج‌شده از سند:</div>
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs text-slate-700 leading-relaxed max-h-60 overflow-y-auto">
                {selectedCitation.snippet}
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100">
            <button
              onClick={() => setSelectedCitation(null)}
              className="w-full bg-slate-100 hover:bg-slate-200 text-slate-700 py-2 rounded-xl text-xs font-semibold transition cursor-pointer"
            >
              بستن پنجره
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
