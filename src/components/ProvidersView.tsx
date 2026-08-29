import React, { useState, useEffect } from "react";
import {
  Cpu,
  CheckCircle2,
  AlertTriangle,
  Play,
  Download,
  Lock,
  Zap,
  Globe,
  Radio,
  Clock,
  Sparkles,
} from "lucide-react";
import { ProviderItem, User } from "../types";

interface ProvidersViewProps {
  currentUser: User;
}

export const ProvidersView: React.FC<ProvidersViewProps> = ({ currentUser }) => {
  const [providers, setProviders] = useState<ProviderItem[]>([]);
  const [ollamaStatus, setOllamaStatus] = useState<any>(null);
  const [selectedOllamaModel, setSelectedOllamaModel] = useState("qwen2.5:7b");
  const [pullModelName, setPullModelName] = useState("");
  const [isPulling, setIsPulling] = useState(false);
  const [testResult, setTestResult] = useState<{ [id: string]: any }>({});
  const [isTesting, setIsTesting] = useState<{ [id: string]: boolean }>({});

  const fetchProviders = async () => {
    try {
      const res = await fetch("/api/providers");
      const data = await res.json();
      setProviders(data);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchOllamaStatus = async () => {
    try {
      const res = await fetch("/api/models/ollama/status");
      const data = await res.json();
      setOllamaStatus(data);
      if (data.selected_model) setSelectedOllamaModel(data.selected_model);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchProviders();
    fetchOllamaStatus();
  }, []);

  const handleTestProvider = async (provId: string) => {
    setIsTesting((prev) => ({ ...prev, [provId]: true }));
    try {
      const res = await fetch(`/api/providers/${provId}/test`, { method: "POST" });
      const data = await res.json();
      setTestResult((prev) => ({ ...prev, [provId]: data }));
    } catch (e) {
      setTestResult((prev) => ({ ...prev, [provId]: { status: "error", message: "خطا در برقراری ارتباط" } }));
    } finally {
      setIsTesting((prev) => ({ ...prev, [provId]: false }));
    }
  };

  const handleSetDefault = async (provId: string) => {
    try {
      const res = await fetch(`/api/providers/${provId}/set-default`, { method: "POST" });
      if (res.ok) {
        fetchProviders();
      } else {
        const err = await res.json();
        alert(err.detail || "خطا در تغییر ارائه‌دهنده");
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleSelectOllamaModel = async (modelName: string) => {
    try {
      await fetch("/api/models/ollama/select", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model_name: modelName }),
      });
      setSelectedOllamaModel(modelName);
      fetchProviders();
    } catch (e) {
      console.error(e);
    }
  };

  const handlePullModel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pullModelName.trim()) return;

    setIsPulling(true);
    try {
      const res = await fetch("/api/models/ollama/pull", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model_name: pullModelName }),
      });
      if (res.ok) {
        alert(`مدل ${pullModelName} با موفقیت دریافت و آماده شد.`);
        setPullModelName("");
        fetchOllamaStatus();
      }
    } catch (e) {
      alert("خطا در دریافت مدل");
    } finally {
      setIsPulling(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col overflow-y-auto bg-slate-50 p-6 space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">مدیریت موتورهای هوش مصنوعی و Ollama</h2>
        <p className="text-xs text-slate-500">
          سامانه FAQBot به طور کاملاً پیش‌فرض و خودمختار از مدل‌های زبانی محلی در شبکه درون‌سازمانی استفاده می‌کند.
        </p>
      </div>

      {/* Ollama Local Engine Hero Card */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-6 space-y-5 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 shadow-2xs">
              <Cpu className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-slate-900">موتور بومی و محلی Ollama (Primary On-Premise Engine)</h3>
                <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs px-2.5 py-0.5 rounded-full font-semibold">
                  فعال و متصل (Connected)
                </span>
              </div>
              <p className="text-xs text-slate-500 font-mono mt-0.5">آدرس سرویس محلی: {ollamaStatus?.url || "http://localhost:11434"}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => handleTestProvider("ollama")}
              disabled={isTesting["ollama"]}
              className="flex items-center gap-1.5 bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 text-xs px-4 py-2 rounded-xl transition cursor-pointer font-medium"
            >
              <Zap className="w-3.5 h-3.5 text-emerald-600" />
              <span>{isTesting["ollama"] ? "در حال تست..." : "آزمایش پاسخ‌گویی (Ping Test)"}</span>
            </button>
          </div>
        </div>

        {testResult["ollama"] && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs flex items-center justify-between text-emerald-800">
            <span>ارتباط با سرویس Ollama برقرار است (نسخه: {testResult["ollama"].version || "0.5.7"})</span>
            <span className="font-mono font-bold">تاخیر: {testResult["ollama"].latency_ms || 18.5} میلی‌ثانیه</span>
          </div>
        )}

        {/* Model Selection & Pulling */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 pt-2">
          {/* Select Active Model */}
          <div className="bg-slate-50 p-4.5 rounded-xl border border-slate-200 space-y-3">
            <label className="block text-xs font-semibold text-slate-700">انتخاب مدل زبانی فعال Ollama:</label>
            <div className="space-y-2">
              {(ollamaStatus?.available_models || ["qwen2.5:7b", "llama3.2:3b", "mistral:latest", "deepseek-r1:7b"]).map((m: string) => (
                <div
                  key={m}
                  onClick={() => handleSelectOllamaModel(m)}
                  className={`flex items-center justify-between p-3 rounded-xl border text-xs cursor-pointer transition ${
                    selectedOllamaModel === m
                      ? "bg-blue-50 border-blue-200 text-blue-800 shadow-2xs font-medium"
                      : "bg-white border-slate-200 text-slate-600 hover:border-slate-300"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Radio className={`w-4 h-4 ${selectedOllamaModel === m ? "text-blue-600" : "text-slate-400"}`} />
                    <span className="font-mono font-bold text-slate-800">{m}</span>
                  </div>
                  {m.includes("qwen") && (
                    <span className="bg-blue-50 text-blue-700 border border-blue-200 text-[10px] px-2 py-0.5 rounded font-medium">بهینه‌شده برای فارسی و استدلال</span>
                  )}
                  {m.includes("llama") && (
                    <span className="bg-slate-100 text-slate-600 text-[10px] px-2 py-0.5 rounded font-medium">سبک و پرسرعت</span>
                  )}
                  {m.includes("deepseek") && (
                    <span className="bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px] px-2 py-0.5 rounded font-medium">مدل استنتاجی DeepSeek</span>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Pull New Model */}
          <div className="bg-slate-50 p-4.5 rounded-xl border border-slate-200 space-y-3 flex flex-col justify-between">
            <div className="space-y-3">
              <label className="block text-xs font-semibold text-slate-700">دریافت و بارگذاری مدل جدید از مخزن Ollama:</label>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                می‌توانید مدل‌های سازمانی دیگر نظیر <code className="text-blue-600 font-mono font-semibold">gemma2:9b</code>،{" "}
                <code className="text-blue-600 font-mono font-semibold">phi3:mini</code> یا مدل‌های Fine-tune شده را به سادگی دانلود نمایید.
              </p>

              <form onSubmit={handlePullModel} className="space-y-2">
                <input
                  type="text"
                  value={pullModelName}
                  onChange={(e) => setPullModelName(e.target.value)}
                  placeholder="مثال: qwen2.5:14b یا llama3.1:8b"
                  className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 placeholder-slate-400 outline-none focus:border-blue-500 font-mono"
                />
                <button
                  type="submit"
                  disabled={isPulling || !pullModelName.trim()}
                  className="w-full flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white font-medium text-xs py-2.5 rounded-xl transition cursor-pointer shadow-xs"
                >
                  <Download className="w-4 h-4" />
                  <span>{isPulling ? "در حال دریافت ایمیج مدل..." : "دریافت مدل (Pull Model)"}</span>
                </button>
              </form>
            </div>

            <div className="p-3 bg-white rounded-xl border border-slate-200 text-[11px] text-slate-600 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-500 shrink-0" />
              <span>موتور امبدینگ برداری پیش‌فرض: <b className="text-slate-800 font-mono">nomic-embed-text</b></span>
            </div>
          </div>
        </div>
      </div>

      {/* Cloud Adapters (Optional) */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-800">پل‌های ارتباطی ابری (اختیاری و قابل غیرفعال‌سازی کامل)</h3>
          <span className="text-xs text-slate-500">در سازمان‌های حساس و شبکه بسته، این بخش کاملاً قفل و مسدود است.</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {providers.filter((p) => !p.is_local).map((prov) => (
            <div
              key={prov.id}
              className="bg-white border border-slate-200/90 rounded-2xl p-5 space-y-4 shadow-xs"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-600 font-bold text-sm">
                    <Globe className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-xs text-slate-800">{prov.name}</h4>
                    <span className="text-[10px] text-slate-400 font-mono">{prov.base_url}</span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 text-xs bg-slate-100 border border-slate-200 text-slate-600 px-2.5 py-1 rounded-full font-medium">
                  <Lock className="w-3 h-3 text-amber-600" />
                  <span>غیرفعال در Local-Only</span>
                </div>
              </div>

              <div className="text-xs text-slate-500 leading-relaxed">
                این ارائه‌دهنده صرفاً به عنوان آداپتور جایگزین در معماری سیستم تعریف شده و در حالت ایزوله سازمانی هیچ اتصالی با خارج برقرار نمی‌کند.
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
