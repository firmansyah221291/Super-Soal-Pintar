import { GoogleGenAI, Type } from "@google/genai";
import { ExamInput, ExamResult } from "../types";

const defaultApiKey = 
  (typeof process !== 'undefined' ? (process.env.GEMINI_API_KEY || process.env.API_KEY) : '') || 
  import.meta.env.VITE_GEMINI_API_KEY || 
  import.meta.env.VITE_API_KEY;

export async function generateExam(input: ExamInput, customApiKey?: string): Promise<ExamResult> {
  // Always prefer customApiKey if provided, then fallback to environment variables
  const apiKey = customApiKey || 
                 (typeof window !== 'undefined' ? localStorage.getItem('gemini_api_key') : '') ||
                 (typeof process !== 'undefined' ? (process.env.GEMINI_API_KEY || process.env.API_KEY) : '') || 
                 import.meta.env.VITE_GEMINI_API_KEY || 
                 import.meta.env.VITE_API_KEY || 
                 defaultApiKey;
  const genAI = new GoogleGenAI({ apiKey: apiKey || "" });
  const model = "gemini-3-flash-preview";
  const imageModel = "gemini-2.5-flash-image";
  
  const prompt = `
    Anda adalah asisten ahli pembuat soal ujian sekolah di Indonesia yang sangat teliti dan profesional.
    Tugas Anda adalah membuat paket dokumen ujian lengkap yang terdiri dari:
    1. Soal Ujian (Questions)
    2. Kisi-kisi Soal (Exam Blueprint)
    3. Rubrik Penilaian (Assessment Rubric)
    4. Kartu Soal (Question Cards)
    5. Kunci Jawaban & Pembahasan (Answer Key & Discussion)

    Gunakan data berikut sebagai acuan:
    - Kurikulum: ${input.curriculum}
    - Guru: ${input.teacherName}
    - Sekolah: ${input.schoolName}
    - Jenjang: ${input.schoolLevel}
    - Kelas: ${input.className}
    - Fase: ${input.phase}
    - Mata Pelajaran: ${input.subject}
    - Topik: ${input.topic}
    - Referensi Materi: ${input.referenceContent || "Gunakan pengetahuan umum sesuai topik"}
    - Konfigurasi Soal: ${JSON.stringify(input.questionConfigs)}
    - Tingkat Kesulitan: Mudah (${input.difficulty.mudah}%), Sedang (${input.difficulty.sedang}%), Sulit (${input.difficulty.sulit}%)
    - Level Kognitif: ${input.cognitiveLevels.join(", ")}

    INSTRUKSI KHUSUS (WAJIB DIPATUHI):
    - JUMLAH SOAL: Harus tepat sesuai dengan total Konfigurasi Soal.
    - KORELASI 1:1: Setiap 1 soal di "questions" HARUS memiliki pasangan data yang lengkap di semua dokumen pendukung (kisiKisi, rubrik, kartuSoal, kunciJawaban).
    - INDEXING: Gunakan nomor yang sama (1, 2, 3, ...) untuk setiap soal di semua dokumen agar sinkron.
    - KISI-KISI: Harus mencakup Kompetensi Dasar/Capaian Pembelajaran yang spesifik, Indikator Soal yang operasional, dan Level Kognitif (C1-C6).
    - RUBRIK: Untuk soal Uraian/Esai, buatlah rubrik yang analitik (misal: skor 3 jika lengkap, 2 jika kurang lengkap, 1 jika salah).
    - KARTU SOAL (PENTING): Harus berisi informasi lengkap untuk setiap nomor soal. Pastikan field "soal" berisi teks soal yang utuh (termasuk pilihan jawaban A, B, C, D jika PG) agar kartu soal bisa berdiri sendiri sebagai dokumen arsip.
    - KUNCI JAWABAN (PENTING): Harus ada untuk SETIAP nomor soal tanpa kecuali. Field "penjelasan" harus berisi pembahasan yang mendalam, logis, dan edukatif, bukan sekadar jawaban singkat.
    - BAHASA: Gunakan Bahasa Indonesia yang formal, teknis, dan sesuai dengan standar pendidikan di Indonesia.
    - KELENGKAPAN: Jangan memotong (truncate) hasil. Jika total soal banyak, pastikan semua array memiliki jumlah elemen yang sama persis dengan jumlah soal di "questions".

    HASIL HARUS DALAM FORMAT JSON yang valid dengan struktur:
    {
      "questions": [
        {
          "id": "uuid",
          "type": "pilihan ganda | benar/ salah | mengurutkan | pilihan ganda kompleks | menjodohkan | lebih dari satu pilihan | isian singkat | uraian/ esai",
          "text": "Teks soal yang lengkap dan jelas",
          "options": ["A", "B", "C", "D"], // Wajib untuk PG, opsional untuk lainnya
          "correctAnswer": "Jawaban benar",
          "explanation": "Penjelasan mengapa jawaban tersebut benar",
          "cognitiveLevel": "c1-c6",
          "difficulty": "mudah | sedang | sulit"
        }
      ],
      "kisiKisi": [
        { 
          "no": 1, 
          "kompetensiDasar": "Kompetensi Dasar atau Capaian Pembelajaran yang relevan", 
          "materi": "Sub-topik materi", 
          "indikatorSoal": "Indikator yang diukur oleh soal ini", 
          "levelKognitif": "c1-c6", 
          "bentukSoal": "Pilihan Ganda/Uraian/dll", 
          "nomorSoal": 1 
        }
      ],
      "rubrik": [
        { 
          "noSoal": 1, 
          "aspek": "Aspek yang dinilai (misal: Ketepatan, Kelengkapan, Logika)", 
          "kriteria": "Kriteria untuk mendapatkan skor tersebut", 
          "skor": 10 
        }
      ],
      "kartuSoal": [
        { 
          "kompetensiDasar": "KD/CP", 
          "materi": "Materi pokok", 
          "indikatorSoal": "Indikator soal", 
          "levelKognitif": "c1-c6", 
          "soal": "Teks soal (sama dengan di questions)", 
          "kunciJawaban": "Kunci jawaban singkat" 
        }
      ],
      "kunciJawaban": [
        { 
          "no": 1, 
          "jawaban": "A atau Teks Jawaban", 
          "penjelasan": "Pembahasan mendalam tentang soal nomor ini" 
        }
      ]
    }
  `;

  try {
    const response = await genAI.models.generateContent({
      model,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
      },
    });

    if (!response || !response.text) {
      throw new Error("AI tidak memberikan respon teks.");
    }

    let text = response.text.trim();
    // Clean up potential markdown formatting if it exists
    if (text.startsWith("```")) {
      const match = text.match(/```(?:json)?\n?([\s\S]*?)\n?```/);
      if (match) {
        text = match[1].trim();
      }
    }

    let result;
    try {
      result = JSON.parse(text);
    } catch (parseError) {
      console.error("Failed to parse AI response as JSON:", text);
      throw new Error("Format respon AI tidak valid. Silakan coba lagi.");
    }
    
    return {
      id: crypto.randomUUID(),
      timestamp: Date.now(),
      input,
      questions: result.questions || [],
      kisiKisi: result.kisiKisi || [],
      rubrik: result.rubrik || [],
      kartuSoal: result.kartuSoal || [],
      kunciJawaban: result.kunciJawaban || [],
    };
  } catch (error) {
    console.error("Error in generateExam:", error);
    throw error;
  }
}
