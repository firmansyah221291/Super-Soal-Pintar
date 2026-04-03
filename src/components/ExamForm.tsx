import React, { useState } from "react";
import { 
  Plus, Minus, Upload, FileText, Type, 
  BrainCircuit, GraduationCap, School, User, 
  BookOpen, Target, BarChart3, ListChecks
} from "lucide-react";
import { ExamInput, Curriculum, QuestionType, CognitiveLevel } from "../types";
import { cn } from "../lib/utils";

interface ExamFormProps {
  onSubmit: (data: ExamInput) => void;
  isLoading: boolean;
}

export default function ExamForm({ onSubmit, isLoading }: ExamFormProps) {
  const [formData, setFormData] = useState<ExamInput>({
    curriculum: "kurikulum merdeka",
    teacherName: "",
    schoolName: "",
    schoolLevel: "",
    className: "",
    phase: "",
    subject: "",
    topic: "",
    referenceType: "none",
    referenceContent: "",
    questionConfigs: [
      { type: "pilihan ganda", count: 5 }
    ],
    difficulty: { mudah: 30, sedang: 40, sulit: 30 },
    cognitiveLevels: ["c1", "c2", "c3"],
  });

  const curriculums: Curriculum[] = ["kurikulum merdeka", "kurikulum K13", "kurikulum berbasis cinta", "hybrid"];
  const questionTypes: QuestionType[] = [
    "pilihan ganda", "benar/ salah", "mengurutkan", "pilihan ganda kompleks", 
    "menjodohkan", "lebih dari satu pilihan", "isian singkat", "uraian/ esai"
  ];
  const cognitiveLevels: CognitiveLevel[] = ["c1", "c2", "c3", "c4", "c5", "c6"];

  const handleAddConfig = () => {
    setFormData({
      ...formData,
      questionConfigs: [...formData.questionConfigs, { type: "pilihan ganda", count: 1 }]
    });
  };

  const handleRemoveConfig = (index: number) => {
    const newConfigs = formData.questionConfigs.filter((_, i) => i !== index);
    setFormData({ ...formData, questionConfigs: newConfigs });
  };

  const updateConfig = (index: number, field: keyof typeof formData.questionConfigs[0], value: any) => {
    const newConfigs = [...formData.questionConfigs];
    newConfigs[index] = { ...newConfigs[index], [field]: value };
    setFormData({ ...formData, questionConfigs: newConfigs });
  };

  const toggleCognitiveLevel = (level: CognitiveLevel) => {
    const current = formData.cognitiveLevels;
    if (current.includes(level)) {
      setFormData({ ...formData, cognitiveLevels: current.filter(l => l !== level) });
    } else {
      setFormData({ ...formData, cognitiveLevels: [...current, level] });
    }
  };

  return (
    <form 
      onSubmit={(e) => { e.preventDefault(); onSubmit(formData); }}
      className="space-y-8 pb-20"
    >
      {/* Section 1: Curriculum & Identity */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 space-y-6">
        <div className="flex items-center gap-2 text-green-600 font-bold text-lg mb-4">
          <School className="w-5 h-5" />
          <h2>Identitas & Kurikulum</h2>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">Jenis Kurikulum</label>
            <select 
              className="w-full p-3 rounded-xl border border-orange-300 focus:ring-2 focus:ring-orange-500 outline-none transition-all capitalize"
              value={formData.curriculum}
              onChange={(e) => setFormData({ ...formData, curriculum: e.target.value as Curriculum })}
            >
              {curriculums.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">Nama Guru</label>
            <div className="relative">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input 
                required
                className="w-full pl-10 pr-4 py-3 rounded-xl border border-orange-300 focus:ring-2 focus:ring-orange-500 outline-none transition-all"
                placeholder="Contoh: Achmad Firmansyah, S.Pd"
                value={formData.teacherName}
                onChange={(e) => setFormData({ ...formData, teacherName: e.target.value })}
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">Nama Sekolah</label>
            <input 
              required
              className="w-full p-3 rounded-xl border border-orange-300 focus:ring-2 focus:ring-orange-500 outline-none transition-all"
              placeholder="Contoh: SMA Negeri 1 Jakarta"
              value={formData.schoolName}
              onChange={(e) => setFormData({ ...formData, schoolName: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">Jenjang</label>
              <input 
                required
                className="w-full p-3 rounded-xl border border-orange-300 focus:ring-2 focus:ring-orange-500 outline-none transition-all"
                placeholder="SD/SMP/SMA"
                value={formData.schoolLevel}
                onChange={(e) => setFormData({ ...formData, schoolLevel: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">Kelas / Fase</label>
              <div className="flex gap-2">
                <input 
                  required
                  className="w-1/2 p-3 rounded-xl border border-orange-300 focus:ring-2 focus:ring-orange-500 outline-none transition-all"
                  placeholder="Kelas"
                  value={formData.className}
                  onChange={(e) => setFormData({ ...formData, className: e.target.value })}
                />
                <input 
                  required
                  className="w-1/2 p-3 rounded-xl border border-orange-300 focus:ring-2 focus:ring-orange-500 outline-none transition-all"
                  placeholder="Fase"
                  value={formData.phase}
                  onChange={(e) => setFormData({ ...formData, phase: e.target.value })}
                />
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">Mata Pelajaran</label>
            <input 
              required
              className="w-full p-3 rounded-xl border border-orange-300 focus:ring-2 focus:ring-orange-500 outline-none transition-all"
              placeholder="Contoh: Matematika"
              value={formData.subject}
              onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">Topik Materi</label>
            <input 
              required
              className="w-full p-3 rounded-xl border border-orange-300 focus:ring-2 focus:ring-orange-500 outline-none transition-all"
              placeholder="Contoh: Trigonometri Dasar"
              value={formData.topic}
              onChange={(e) => setFormData({ ...formData, topic: e.target.value })}
            />
          </div>
        </div>
      </div>

      {/* Section 2: Reference Material */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 space-y-6">
        <div className="flex items-center gap-2 text-orange-500 font-bold text-lg mb-4">
          <BookOpen className="w-5 h-5" />
          <h2>Materi Referensi</h2>
        </div>

        <div className="flex gap-4 mb-4">
          {["none", "pdf", "text"].map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => setFormData({ ...formData, referenceType: type as any })}
              className={cn(
                "px-4 py-2 rounded-lg text-sm font-medium transition-all",
                formData.referenceType === type 
                  ? "bg-orange-500 text-white" 
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              )}
            >
              {type === "none" ? "Tanpa File" : type === "pdf" ? "Upload PDF" : "Input Teks"}
            </button>
          ))}
        </div>

        {formData.referenceType === "text" && (
          <textarea
            className="w-full p-4 rounded-xl border border-orange-300 focus:ring-2 focus:ring-orange-500 outline-none transition-all h-32"
            placeholder="Tempelkan materi referensi di sini..."
            value={formData.referenceContent}
            onChange={(e) => setFormData({ ...formData, referenceContent: e.target.value })}
          />
        )}

        {formData.referenceType === "pdf" && (
          <div className="border-2 border-dashed border-gray-200 rounded-xl p-8 text-center hover:border-orange-500 transition-all cursor-pointer">
            <Upload className="w-8 h-8 text-gray-400 mx-auto mb-2" />
            <p className="text-sm text-gray-500">Klik atau seret file PDF ke sini</p>
            <p className="text-xs text-gray-400 mt-1">(Fitur upload PDF akan mengekstrak teks secara otomatis)</p>
          </div>
        )}
      </div>

      {/* Section 3: Question Configuration */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 space-y-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2 text-green-600 font-bold text-lg">
            <ListChecks className="w-5 h-5" />
            <h2>Konfigurasi Soal</h2>
          </div>
          <button
            type="button"
            onClick={handleAddConfig}
            className="flex items-center gap-1 text-sm bg-green-500 text-white px-3 py-1.5 rounded-lg hover:bg-green-600 transition-all"
          >
            <Plus className="w-4 h-4" /> Tambah Tipe
          </button>
        </div>

        <div className="space-y-4">
          {formData.questionConfigs.map((config, index) => (
            <div key={index} className="flex items-center gap-4 p-4 bg-gray-50 rounded-xl border border-gray-100">
              <div className="flex-1">
                <select
                  className="w-full p-2 bg-transparent border-b border-orange-300 focus:border-orange-500 outline-none capitalize text-sm"
                  value={config.type}
                  onChange={(e) => updateConfig(index, "type", e.target.value)}
                >
                  {questionTypes.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div className="w-24">
                <input
                  type="number"
                  min="1"
                  className="w-full p-2 bg-transparent border-b border-orange-300 focus:border-orange-500 outline-none text-center text-sm"
                  value={config.count}
                  onChange={(e) => updateConfig(index, "count", parseInt(e.target.value) || 0)}
                />
              </div>
              <button
                type="button"
                onClick={() => handleRemoveConfig(index)}
                className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-all"
              >
                <Minus className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>

        <div className="pt-4 border-t border-gray-100 flex justify-between items-center text-sm">
          <span className="text-gray-500 font-medium">Total Keseluruhan Soal:</span>
          <span className="bg-green-100 text-green-700 px-3 py-1 rounded-full font-bold">
            {formData.questionConfigs.reduce((acc, curr) => acc + curr.count, 0)} Soal
          </span>
        </div>
      </div>

      {/* Section 4: Difficulty & Cognitive Level */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 space-y-6">
          <div className="flex items-center gap-2 text-orange-500 font-bold text-lg mb-4">
            <BarChart3 className="w-5 h-5" />
            <h2>Tingkat Kesulitan (%)</h2>
          </div>
          <div className="space-y-4">
            {Object.entries(formData.difficulty).map(([level, val]) => (
              <div key={level} className="space-y-1">
                <div className="flex justify-between text-sm">
                  <span className="capitalize text-gray-600">{level}</span>
                  <span className="font-bold text-gray-900">{val}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-orange-500"
                  value={val}
                  onChange={(e) => setFormData({
                    ...formData,
                    difficulty: { ...formData.difficulty, [level]: parseInt(e.target.value) }
                  })}
                />
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 space-y-6">
          <div className="flex items-center gap-2 text-green-600 font-bold text-lg mb-4">
            <BrainCircuit className="w-5 h-5" />
            <h2>Level Kognitif</h2>
          </div>
          <div className="grid grid-cols-3 gap-3">
            {cognitiveLevels.map((level) => (
              <button
                key={level}
                type="button"
                onClick={() => toggleCognitiveLevel(level)}
                className={cn(
                  "p-3 rounded-xl border text-sm font-bold transition-all uppercase",
                  formData.cognitiveLevels.includes(level)
                    ? "bg-green-500 border-green-500 text-white shadow-md shadow-green-200"
                    : "bg-white border-gray-200 text-gray-400 hover:border-orange-300"
                )}
              >
                {level}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Submit Button */}
      <div className="fixed bottom-0 left-0 w-full p-4 bg-white/80 backdrop-blur-md border-t border-gray-100 flex justify-center z-30">
        <button
          disabled={isLoading}
          className={cn(
            "w-full max-w-lg py-4 rounded-2xl font-bold text-white shadow-xl transition-all flex items-center justify-center gap-2",
            isLoading 
              ? "bg-gray-400 cursor-not-allowed" 
              : "bg-gradient-to-r from-green-500 to-green-600 hover:scale-[1.02] active:scale-[0.98]"
          )}
        >
          {isLoading ? (
            <>
              <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              Memproses Soal...
            </>
          ) : (
            <>
              <BrainCircuit className="w-5 h-5" />
              Generate Soal Sekarang
            </>
          )}
        </button>
      </div>
    </form>
  );
}
