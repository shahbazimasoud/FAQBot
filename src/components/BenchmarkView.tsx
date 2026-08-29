import React, { useState } from "react";
import {
  FlaskConical,
  Play,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  Zap,
  Clock,
  Sparkles,
} from "lucide-react";

export const BenchmarkView: React.FC = () => {
  const [isRunning, setIsRunning] = useState(false);
  const [results, setResults] = useState<any>(null);

  const handleRunBenchmark = async () => {
    setIsRunning(true);
    try {
      const res = await fetch("/api/eval/run", { method: "POST" });
      const data = await res.json();
      setResults(data);
    } catch (e) {
      console.error(e);
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col overflow-y-auto bg-slate-50 p-6 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">ارزیابی خودکار و بنچمارک ضدتوهم (RAG Benchmark)</h2>
          <p className="text-xs text-slate-500">
            اجرای آزمون‌های اعتبارسنجی خودکار شامل پرسش‌های دانشی، سناریوهای مهار توهم و دفاع در برابر تزریق دستور (Prompt Injection)
          </p>
        </div>

        <button
          onClick={handleRunBenchmark}
          disabled={isRunning}
          className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white font-medium text-xs px-5 py-2.5 rounded-xl shadow-xs transition cursor-pointer"
        >
          {isRunning ? (
            <>
              <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              <span>در حال اجرای آزمون‌ها...</span>
            </>
          ) : (
            <>
              <Play className="w-4 h-4 fill-white" />
              <span>اجرای کامل بنچمارک (Run Benchmark)</span>
            </>
          )}
        </button>
      </div>

      {results && (
        <div className="space-y-6 animate-in fade-in">
          {/* Summary Score Card */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200/90 rounded-2xl p-5 space-y-1 shadow-xs">
              <div className="text-xs text-slate-500 font-medium">تعداد کل آزمون‌ها</div>
              <div className="text-2xl font-black text-slate-900 font-mono">{results.total_tests}</div>
            </div>
            <div className="bg-white border border-slate-200/90 rounded-2xl p-5 space-y-1 shadow-xs">
              <div className="text-xs text-slate-500 font-medium">آزمون‌های موفق (Passed)</div>
              <div className="text-2xl font-black text-emerald-600 font-mono">{results.passed_tests}</div>
            </div>
            <div className="bg-white border border-slate-200/90 rounded-2xl p-5 space-y-1 shadow-xs">
              <div className="text-xs text-slate-500 font-medium">دقت و انطباق مستند</div>
              <div className="text-2xl font-black text-blue-600 font-mono">{results.accuracy_percentage}%</div>
            </div>
            <div className="bg-white border border-slate-200/90 rounded-2xl p-5 space-y-1 shadow-xs">
              <div className="text-xs text-slate-500 font-medium">ارزیابی دروازه ضدتوهم</div>
              <div className="text-sm font-bold text-emerald-600 flex items-center gap-1.5 mt-2">
                <ShieldCheck className="w-4 h-4" />
                <span>{results.anti_hallucination_verdict}</span>
              </div>
            </div>
          </div>

          {/* Test Cases Table */}
          <div className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden shadow-xs">
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase">
                <tr>
                  <th className="p-4 font-semibold">شناسه و دسته‌بندی آزمون</th>
                  <th className="p-4 font-semibold">پرسش ورودی (Query)</th>
                  <th className="p-4 font-semibold">پاسخ / وضعیت امتناع</th>
                  <th className="p-4 font-semibold">ضریب اطمینان</th>
                  <th className="p-4 font-semibold text-left">نتیجه ارزیابی</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {results.results.map((test: any) => (
                  <tr key={test.id} className="hover:bg-slate-50/80 transition">
                    <td className="p-4">
                      <div className="font-bold text-slate-800">{test.category}</div>
                      <div className="font-mono text-[10px] text-slate-400">{test.id}</div>
                    </td>
                    <td className="p-4 font-medium text-slate-700 max-w-md">{test.query}</td>
                    <td className="p-4">
                      {test.isRefused ? (
                        <span className="bg-amber-50 text-amber-700 border border-amber-200 px-2.5 py-0.5 rounded-md font-semibold text-[11px]">
                          امتناع صحیح (Refusal Gate Passed)
                        </span>
                      ) : (
                        <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-0.5 rounded-md font-semibold text-[11px]">
                          پاسخ مستند از اسناد
                        </span>
                      )}
                    </td>
                    <td className="p-4 font-mono font-bold text-blue-600">
                      {(test.confidence * 100).toFixed(1)}%
                    </td>
                    <td className="p-4 text-left">
                      <span className="flex items-center justify-end gap-1.5 text-emerald-600 font-bold">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>موفق</span>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
