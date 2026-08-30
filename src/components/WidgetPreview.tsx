import React, { useState, useEffect } from "react";
import { Code2, Copy, Check, Eye, Palette, MessageSquare, ExternalLink } from "lucide-react";

export const WidgetPreview: React.FC = () => {
  const [widgetConfig, setWidgetConfig] = useState<any>({
    title: "پایگاه دانش هوشمند سازمان",
    subtitle: "پاسخ‌گویی مستند و دقیق به پرسش‌های سازمانی",
    primaryColor: "#0284c7",
    position: "bottom-right",
    placeholder: "سؤال خود را بنویسید...",
    welcomeMessage: "سلام! من دستیار هوشمند سازمانی FAQBot هستم. آماده پاسخ‌گویی بر اساس اسناد رسمی سازمان هستم.",
    allowedDomains: "*",
    isActive: true,
  });

  const [testQuery, setTestQuery] = useState("");
  const [messages, setMessages] = useState<Array<{ role: string; text: string }>>([
    { role: "bot", text: "سلام! من دستیار هوشمند سازمانی FAQBot هستم. آماده پاسخ‌گویی بر اساس اسناد رسمی سازمان هستم." },
  ]);
  const [isLoading, setIsLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const fetchConfig = async () => {
    try {
      const res = await fetch("/api/widget/config");
      const data = await res.json();
      setWidgetConfig(data);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchConfig();
  }, []);

  const handleSendWidgetTest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!testQuery.trim() || isLoading) return;

    const q = testQuery;
    setTestQuery("");
    setMessages((prev) => [...prev, { role: "user", text: q }]);
    setIsLoading(true);

    try {
      const res = await fetch("/api/widget/query", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: q }),
      });
      const data = await res.json();
      setMessages((prev) => [...prev, { role: "bot", text: data.answer }]);
    } catch (e) {
      setMessages((prev) => [...prev, { role: "bot", text: "خطا در ارتباط با سرور." }]);
    } finally {
      setIsLoading(false);
    }
  };

  const snippetCode = `<!-- FAQBot Embeddable Widget Snippet -->
<script 
  src="${window.location.origin}/widget.js" 
  defer
></script>`;

  const handleCopy = () => {
    navigator.clipboard.writeText(snippetCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="flex-1 flex flex-col overflow-y-auto bg-slate-50 p-6 space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">ویجت گفتگوی تعبیه‌پذیر (Embeddable Widget)</h2>
        <p className="text-xs text-slate-500">
          امکان قرار دادن دستیار هوشمند FAQBot در وب‌سایت‌های سازمانی، پرتال‌های پرسنلی و سیستم‌های داخلی با یک خط کد جاوااسکریپت
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Code Snippet & Configuration */}
        <div className="lg:col-span-7 space-y-6">
          {/* Integration Snippet Box */}
          <div className="bg-white border border-slate-200/90 rounded-2xl p-6 space-y-4 shadow-xs">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                <Code2 className="w-4 h-4 text-blue-600" />
                <span>کد جاوااسکریپت جهت درج در صفحات وب</span>
              </h3>
              <button
                onClick={handleCopy}
                className="flex items-center gap-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs px-3 py-1.5 rounded-xl transition cursor-pointer font-medium shadow-2xs"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-slate-500" />}
                <span>{copied ? "کپی شد!" : "کپی کردن کد"}</span>
              </button>
            </div>

            <div className="bg-slate-900 p-4 rounded-xl border border-slate-800 font-mono text-xs text-blue-300 overflow-x-auto text-left dir-ltr">
              {snippetCode}
            </div>

            <div className="text-[11px] text-slate-500 leading-relaxed">
              این ویجت کاملاً سبک، ایزوله و بدون وابستگی است و به صورت خودکار با اسناد دارای سطح دسترسی <b className="text-emerald-700 font-bold">Public</b> ارتباط برقرار می‌نماید.
            </div>
          </div>

          {/* Widget Settings Form */}
          <div className="bg-white border border-slate-200/90 rounded-2xl p-6 space-y-4 text-xs shadow-xs">
            <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
              <Palette className="w-4 h-4 text-indigo-600" />
              <span>شخصی‌سازی ظاهر و پیام اولیه ویجت</span>
            </h3>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-600 mb-1 font-medium">عنوان ویجت:</label>
                <input
                  type="text"
                  value={widgetConfig.title}
                  onChange={(e) => setWidgetConfig({ ...widgetConfig, title: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-800 outline-none focus:border-blue-500 focus:bg-white shadow-2xs font-sans"
                />
              </div>
              <div>
                <label className="block text-slate-600 mb-1 font-medium">رنگ سازمانی اصلی:</label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={widgetConfig.primaryColor}
                    onChange={(e) => setWidgetConfig({ ...widgetConfig, primaryColor: e.target.value })}
                    className="w-10 h-8 bg-transparent border-0 cursor-pointer rounded-lg"
                  />
                  <input
                    type="text"
                    value={widgetConfig.primaryColor}
                    onChange={(e) => setWidgetConfig({ ...widgetConfig, primaryColor: e.target.value })}
                    className="flex-1 bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-800 font-mono outline-none focus:border-blue-500 focus:bg-white shadow-2xs"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-slate-600 mb-1 font-medium">پیام خوش‌آمدگویی:</label>
              <textarea
                rows={2}
                value={widgetConfig.welcomeMessage}
                onChange={(e) => setWidgetConfig({ ...widgetConfig, welcomeMessage: e.target.value })}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-slate-800 outline-none focus:border-blue-500 focus:bg-white font-sans text-xs shadow-2xs"
              />
            </div>
          </div>
        </div>

        {/* Live Widget Interactive Simulator */}
        <div className="lg:col-span-5 flex flex-col items-center">
          <div className="text-xs font-bold text-slate-600 mb-3 flex items-center gap-2">
            <Eye className="w-4 h-4 text-blue-600" />
            <span>پیش‌نمایش زنده و واقعی ویجت (Live Interactive Preview)</span>
          </div>

          <div className="w-full max-w-[380px] h-[520px] bg-white border border-slate-200 rounded-2xl shadow-xl flex flex-col overflow-hidden text-slate-800">
            {/* Widget Simulated Topbar */}
            <div
              style={{ backgroundColor: widgetConfig.primaryColor }}
              className="p-4 flex items-center justify-between text-white shadow-xs"
            >
              <div>
                <div className="font-bold text-sm">{widgetConfig.title}</div>
                <div className="text-[11px] opacity-90">پاسخ‌گویی مستند با هوش مصنوعی محلی</div>
              </div>
              <div className="w-2.5 h-2.5 rounded-full bg-emerald-300 animate-pulse" />
            </div>

            {/* Chat Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3 text-xs bg-slate-50">
              {messages.map((m, idx) => (
                <div
                  key={idx}
                  className={`p-3 rounded-xl max-w-[85%] leading-relaxed ${
                    m.role === "user"
                      ? "bg-blue-600 text-white mr-auto shadow-xs"
                      : "bg-white border border-slate-200 text-slate-800 ml-auto whitespace-pre-wrap shadow-2xs"
                  }`}
                >
                  {m.text}
                </div>
              ))}
              {isLoading && (
                <div className="p-3 rounded-xl max-w-[85%] bg-white border border-slate-200 text-slate-500 ml-auto flex items-center gap-2 shadow-2xs">
                  <div className="w-3 h-3 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
                  <span>در حال جستجوی مدارک...</span>
                </div>
              )}
            </div>

            {/* Input Form */}
            <form onSubmit={handleSendWidgetTest} className="p-3 bg-white border-t border-slate-200 flex gap-2">
              <input
                type="text"
                value={testQuery}
                onChange={(e) => setTestQuery(e.target.value)}
                placeholder="سؤال خود را مطرح کنید..."
                className="flex-1 bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-800 outline-none focus:border-blue-500 focus:bg-white shadow-2xs font-sans"
              />
              <button
                type="submit"
                style={{ backgroundColor: widgetConfig.primaryColor }}
                className="text-white text-xs px-4 py-2 rounded-xl font-bold transition cursor-pointer shadow-xs"
              >
                ارسال
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
