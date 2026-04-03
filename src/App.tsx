import React, { useState, useEffect } from "react";
import Sidebar from "./components/Sidebar";
import ExamForm from "./components/ExamForm";
import ExamPreview from "./components/ExamPreview";
import { generateExam } from "./lib/gemini";
import { ExamInput, ExamResult } from "./types";
import { cn } from "./lib/utils";
import { 
  BrainCircuit, History, BookOpen, Info, 
  Settings, Sparkles, ArrowRight, CheckCircle2,
  Github, Mail, Globe, MessageSquare
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

export default function App() {
  const [currentView, setCurrentView] = useState("home");
  const [isLoading, setIsLoading] = useState(false);
  const [examResult, setExamResult] = useState<ExamResult | null>(null);
  const [history, setHistory] = useState<ExamResult[]>([]);
  const [hasCustomKey, setHasCustomKey] = useState(false);
  const [manualApiKey, setManualApiKey] = useState("");

  // Check if user has selected their own API key or has one in localStorage
  useEffect(() => {
    const checkKey = async () => {
      // Check AI Studio environment
      if (window.aistudio?.hasSelectedApiKey) {
        const hasKey = await window.aistudio.hasSelectedApiKey();
        if (hasKey) {
          setHasCustomKey(true);
          return;
        }
      }
      
      // Check localStorage for manual key
      const savedKey = localStorage.getItem("gemini_api_key");
      if (savedKey) {
        setHasCustomKey(true);
        setManualApiKey(savedKey);
      }
    };
    checkKey();
  }, []);

  const handleSaveManualKey = () => {
    if (manualApiKey.trim()) {
      localStorage.setItem("gemini_api_key", manualApiKey.trim());
      setHasCustomKey(true);
      alert("API Key berhasil disimpan!");
    } else {
      localStorage.removeItem("gemini_api_key");
      setHasCustomKey(false);
      alert("API Key dihapus.");
    }
  };

  const handleSelectKey = async () => {
    if (window.aistudio?.openSelectKey) {
      await window.aistudio.openSelectKey();
      setHasCustomKey(true);
    }
  };

  const handleGenerate = async (input: ExamInput) => {
    setIsLoading(true);
    try {
      const result = await generateExam(input);
      setExamResult(result);
      setHistory([result, ...history]);
      setCurrentView("preview");
    } catch (error: any) {
      console.error("Generation failed:", error);
      
      // Check for quota error (429 RESOURCE_EXHAUSTED)
      const errorMsg = error.message || "";
      if (errorMsg.includes("429") || errorMsg.includes("RESOURCE_EXHAUSTED")) {
        const confirmKey = window.confirm(
          "Kuota AI gratis telah habis. Ingin menggunakan API Key Anda sendiri agar tetap bisa generate soal?"
        );
        if (confirmKey) {
          handleSelectKey();
        }
      } else {
        alert("Gagal generate soal. Silakan cek koneksi atau coba lagi nanti.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  // Load history from localStorage
  useEffect(() => {
    const savedHistory = localStorage.getItem("exam_history");
    if (savedHistory) {
      setHistory(JSON.parse(savedHistory));
    }
  }, []);

  // Save history to localStorage
  useEffect(() => {
    localStorage.setItem("exam_history", JSON.stringify(history));
  }, [history]);

  const renderView = () => {
    switch (currentView) {
      case "home":
        return (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="max-w-4xl mx-auto text-center space-y-12 py-12"
          >
            <div className="space-y-6">
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-green-50 text-green-600 rounded-full text-sm font-bold border border-green-100">
                <Sparkles className="w-4 h-4" />
                <span>AI-Powered Exam Generator</span>
              </div>
              <h1 className="text-5xl md:text-7xl font-black text-gray-900 tracking-tight">
                Buat Soal Ujian <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-green-600 to-orange-500">
                  Lebih Cerdas & Cepat
                </span>
              </h1>
              <p className="text-xl text-gray-500 max-w-2xl mx-auto leading-relaxed">
                Super Soal Pintar membantu guru membuat soal ujian berkualitas, kisi-kisi, 
                rubrik, dan kartu soal hanya dalam hitungan detik menggunakan teknologi AI terbaru.
              </p>
            </div>

            <div className="flex flex-wrap justify-center gap-4">
              <button 
                onClick={() => setCurrentView("generate")}
                className="px-8 py-4 bg-green-500 text-white rounded-2xl font-bold text-lg shadow-xl shadow-green-100 hover:bg-green-600 hover:scale-105 transition-all flex items-center gap-2"
              >
                Mulai Sekarang <ArrowRight className="w-5 h-5" />
              </button>
              <button 
                onClick={() => setCurrentView("guide")}
                className="px-8 py-4 bg-white text-gray-700 border border-gray-200 rounded-2xl font-bold text-lg hover:bg-gray-50 transition-all"
              >
                Lihat Panduan
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-12">
              {[
                { title: "Multi Kurikulum", desc: "Mendukung Merdeka, K13, dan Hybrid", icon: BookOpen, color: "bg-blue-500" },
                { title: "Analisis Kognitif", desc: "Sesuai Taksonomi Bloom C1-C6", icon: BrainCircuit, color: "bg-orange-500" },
                { title: "Export Lengkap", desc: "PDF, Word, dan Print Ready", icon: CheckCircle2, color: "bg-green-500" },
              ].map((feature, i) => (
                <div key={i} className="p-6 bg-white rounded-3xl border border-gray-100 shadow-sm hover:shadow-md transition-all text-left">
                  <div className={`${feature.color} w-12 h-12 rounded-2xl flex items-center justify-center mb-4 shadow-lg`}>
                    <feature.icon className="w-6 h-6 text-white" />
                  </div>
                  <h3 className="font-bold text-gray-900 mb-2">{feature.title}</h3>
                  <p className="text-sm text-gray-500">{feature.desc}</p>
                </div>
              ))}
            </div>
          </motion.div>
        );

      case "generate":
        return (
          <div className="max-w-4xl mx-auto">
            <div className="mb-8">
              <h1 className="text-3xl font-black text-gray-900">Konfigurasi Soal</h1>
              <p className="text-gray-500">Isi detail di bawah untuk generate soal otomatis</p>
            </div>
            <ExamForm onSubmit={handleGenerate} isLoading={isLoading} />
          </div>
        );

      case "preview":
      case "kunci":
        return examResult ? (
          <div className="max-w-5xl mx-auto">
            <div className="mb-8 flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-black text-gray-900">Hasil Generate</h1>
                <p className="text-gray-500">Pratinjau hasil soal dan dokumen pendukung</p>
              </div>
              <button 
                onClick={() => setCurrentView("generate")}
                className="text-sm font-bold text-green-600 hover:underline"
              >
                Buat Baru
              </button>
            </div>
            <ExamPreview 
              result={examResult} 
              onUpdate={setExamResult} 
              initialTab={currentView === "kunci" ? "kunci" : "soal"}
            />
          </div>
        ) : (
          <div className="text-center py-20">
            <p>Belum ada data. Silakan buat soal terlebih dahulu.</p>
            <button onClick={() => setCurrentView("generate")} className="text-green-600 font-bold">Ke Halaman Generate</button>
          </div>
        );

      case "history":
        return (
          <div className="max-w-4xl mx-auto">
            <div className="mb-8">
              <h1 className="text-3xl font-black text-gray-900">Riwayat Soal</h1>
              <p className="text-gray-500">Daftar soal yang pernah Anda buat sebelumnya</p>
            </div>
            {history.length === 0 ? (
              <div className="bg-white p-12 rounded-3xl border border-dashed border-gray-200 text-center space-y-4">
                <History className="w-12 h-12 text-gray-300 mx-auto" />
                <p className="text-gray-500">Belum ada riwayat pembuatan soal.</p>
                <button onClick={() => setCurrentView("generate")} className="bg-green-500 text-white px-6 py-2 rounded-xl font-bold">Buat Sekarang</button>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4">
                {history.map((item) => (
                  <div 
                    key={item.id}
                    onClick={() => { setExamResult(item); setCurrentView("preview"); }}
                    className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-all cursor-pointer flex items-center justify-between group"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-green-50 rounded-xl flex items-center justify-center text-green-600 font-bold">
                        {item.input.subject.charAt(0)}
                      </div>
                      <div>
                        <h3 className="font-bold text-gray-900 group-hover:text-green-600 transition-colors">{item.input.subject} - {item.input.topic}</h3>
                        <p className="text-xs text-gray-500">{new Date(item.timestamp).toLocaleDateString("id-ID", { dateStyle: "long" })} • {item.questions.length} Soal</p>
                      </div>
                    </div>
                    <ArrowRight className="w-5 h-5 text-gray-300 group-hover:text-green-500 transition-all" />
                  </div>
                ))}
              </div>
            )}
          </div>
        );

      case "guide":
        return (
          <div className="max-w-3xl mx-auto bg-white p-8 rounded-3xl shadow-sm border border-gray-100 space-y-8">
            <h1 className="text-3xl font-black text-gray-900">Petunjuk Penggunaan</h1>
            <div className="space-y-6">
              {[
                { step: "1", title: "Pilih Kurikulum & Identitas", desc: "Masukkan nama guru, sekolah, dan detail kelas sesuai kebutuhan." },
                { step: "2", title: "Input Topik & Referensi", desc: "Tentukan topik materi. Anda bisa mengunggah PDF atau menempelkan teks materi sebagai referensi AI." },
                { step: "3", title: "Konfigurasi Soal", desc: "Pilih tipe soal (PG, Essay, dll), jumlah soal, tingkat kesulitan, dan level kognitif Bloom." },
                { step: "4", title: "Generate & Edit", desc: "Klik tombol generate. Anda bisa mengedit teks soal, menambah gambar, atau menghapus soal yang tidak sesuai." },
                { step: "5", title: "Simpan & Cetak", desc: "Gunakan tombol export untuk menyimpan hasil dalam format PDF, Word, atau langsung dicetak." },
              ].map((item) => (
                <div key={item.step} className="flex gap-4">
                  <div className="w-8 h-8 bg-orange-500 text-white rounded-full flex items-center justify-center font-bold flex-shrink-0">{item.step}</div>
                  <div>
                    <h3 className="font-bold text-gray-900">{item.title}</h3>
                    <p className="text-gray-500 text-sm">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        );

      case "about":
        return (
          <div className="max-w-3xl mx-auto text-center space-y-8">
            <div className="relative inline-block">
              <div className="w-32 h-32 bg-gradient-to-br from-green-500 to-orange-500 rounded-full p-1 mx-auto">
                <div className="w-full h-full bg-white rounded-full flex items-center justify-center overflow-hidden">
                  <img src="https://image2url.com/r2/default/images/1775197487227-910f3183-7451-40ab-941b-30bfa2bddd75.png" alt="Developer" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                </div>
              </div>
              <div className="absolute -bottom-2 -right-2 bg-white p-2 rounded-xl shadow-lg border border-gray-100">
                <Sparkles className="w-5 h-5 text-orange-500" />
              </div>
            </div>
            
            <div className="space-y-2">
              <h1 className="text-3xl font-black text-gray-900">Achmad Firmansyah</h1>
              <p className="text-green-600 font-bold">Fullstack Developer & AI Enthusiast</p>
              <p className="text-gray-500 max-w-md mx-auto">
                Berdedikasi untuk menciptakan solusi teknologi yang membantu memajukan dunia pendidikan di Indonesia.
              </p>
            </div>

            <div className="flex justify-center gap-4">
              {[
                { icon: Github, link: "#" },
                { icon: Globe, link: "#" },
                { icon: Mail, link: "mailto:achmad@example.com" },
                { icon: MessageSquare, link: "#" },
              ].map((social, i) => (
                <a key={i} href={social.link} className="p-3 bg-white border border-gray-200 rounded-xl hover:border-green-500 hover:text-green-600 transition-all">
                  <social.icon className="w-5 h-5" />
                </a>
              ))}
            </div>

            <div className="bg-green-50 p-6 rounded-3xl border border-green-100">
              <p className="text-sm text-green-800 font-medium italic">
                "Teknologi bukan untuk menggantikan guru, tapi untuk memberdayakan guru agar bisa fokus pada hal yang paling penting: mendidik."
              </p>
            </div>
          </div>
        );

      case "settings":
        return (
          <div className="max-w-2xl mx-auto space-y-8">
            <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100 space-y-8">
              <h1 className="text-3xl font-black text-gray-900">Pengaturan API</h1>
              <div className="space-y-6">
                <div className="p-6 bg-blue-50 rounded-2xl border border-blue-100 space-y-4">
                  <div className="flex items-center gap-3 text-blue-700">
                    <Settings className="w-6 h-6" />
                    <h3 className="font-bold">API Key Kustom</h3>
                  </div>
                  <p className="text-sm text-blue-600 leading-relaxed">
                    Jika Anda sering mengalami error "Quota Exceeded", Anda bisa menggunakan API Key Google Gemini Anda sendiri. 
                    Dapatkan API Key gratis di <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noreferrer" className="underline font-bold">Google AI Studio</a>.
                  </p>
                  
                  {/* AI Studio Key Selection Button */}
                  {window.aistudio?.openSelectKey && (
                    <button 
                      onClick={handleSelectKey}
                      className={cn(
                        "w-full py-3 rounded-xl font-bold transition-all flex items-center justify-center gap-2",
                        hasCustomKey 
                          ? "bg-green-500 text-white hover:bg-green-600" 
                          : "bg-blue-600 text-white hover:bg-blue-700"
                      )}
                    >
                      {hasCustomKey ? (
                        <>
                          <CheckCircle2 className="w-5 h-5" />
                          API Key Terpasang
                        </>
                      ) : (
                        "Gunakan API Key Saya (AI Studio)"
                      )}
                    </button>
                  )}

                  {/* Manual Key Input for Netlify/Other */}
                  <div className="space-y-3 pt-2">
                    <label className="text-xs font-bold text-blue-700 uppercase tracking-wider">Input API Key Manual:</label>
                    <div className="flex gap-2">
                      <input 
                        type="password"
                        className="flex-1 p-3 rounded-xl border border-orange-300 focus:ring-2 focus:ring-orange-500 outline-none transition-all text-sm"
                        placeholder="Masukkan API Key Anda di sini..."
                        value={manualApiKey}
                        onChange={(e) => setManualApiKey(e.target.value)}
                      />
                      <button 
                        onClick={handleSaveManualKey}
                        className="px-4 py-3 bg-orange-500 text-white rounded-xl font-bold hover:bg-orange-600 transition-all text-sm"
                      >
                        Simpan
                      </button>
                    </div>
                    <p className="text-[10px] text-blue-500 italic">
                      * API Key akan disimpan di browser Anda (localStorage).
                    </p>
                  </div>

                  {hasCustomKey && (
                    <p className="text-[10px] text-center text-green-600 font-medium">
                      Aplikasi sekarang menggunakan API Key pribadi Anda.
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100 space-y-8">
              <h1 className="text-3xl font-black text-gray-900">Pengaturan Tema</h1>
              <div className="space-y-6">
                <div className="flex items-center justify-between p-4 bg-gray-50 rounded-2xl">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-green-500 rounded-xl" />
                    <div>
                      <p className="font-bold text-gray-900">Tema Hijau (Default)</p>
                      <p className="text-xs text-gray-500">Warna utama aplikasi</p>
                    </div>
                  </div>
                  <div className="w-6 h-6 bg-green-500 rounded-full border-4 border-white shadow-sm" />
                </div>
              </div>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-[#fcfcfc] text-gray-900 font-sans selection:bg-green-100 selection:text-green-900">
      <Sidebar onNavigate={setCurrentView} currentView={currentView} />
      
      <main className="pt-24 px-6 pb-12">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentView}
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -10 }}
            transition={{ duration: 0.2 }}
          >
            {renderView()}
          </motion.div>
        </AnimatePresence>
      </main>

      <footer className="py-8 px-6 border-t border-gray-100 text-center text-sm text-gray-400">
        <p>@supersoalpintar2026 - Achmad Firmansyah</p>
      </footer>
    </div>
  );
}
