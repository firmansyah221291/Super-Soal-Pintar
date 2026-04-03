import { GoogleGenAI, Type } from "@google/genai";
import { ExamInput, ExamResult } from "../types";

const defaultApiKey = process.env.GEMINI_API_KEY || process.env.API_KEY;

export async function generateExam(input: ExamInput, customApiKey?: string): Promise<ExamResult> {
  // Always prefer customApiKey if provided, then fallback to environment variables
  // We check process.env inside the function to get the latest value if it was updated
  const apiKey = customApiKey || process.env.GEMINI_API_KEY || process.env.API_KEY || defaultApiKey;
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
    - KORELASI 1:1: Setiap 1 soal di "questions" HARUS memiliki:
        * 1 entri di "kisiKisi" dengan nomorSoal yang sama.
        * Minimal 1 entri di "rubrik" dengan noSoal yang sama.
        * 1 entri di "kartuSoal" yang merangkum soal tersebut.
        * 1 entri di "kunciJawaban" dengan no yang sama.
    - KUNCI JAWABAN & PEMBAHASAN: Ini adalah bagian KRITIKAL. Setiap nomor soal WAJIB memiliki kunci jawaban yang jelas dan "penjelasan" atau "pembahasan" yang mendalam, edukatif, dan menjelaskan mengapa pilihan tersebut benar serta mengapa pilihan lainnya salah (jika relevan). Jangan biarkan ada nomor soal yang terlewat di daftar kunci jawaban.
    - KISI-KISI: Harus mencakup Kompetensi Dasar/Capaian Pembelajaran yang spesifik, Indikator Soal yang operasional, dan Level Kognitif (C1-C6).
    - RUBRIK: Untuk soal Uraian/Esai, buatlah rubrik yang analitik (misal: skor 3 jika lengkap, 2 jika kurang lengkap, 1 jika salah).
    - KARTU SOAL: Format profesional untuk arsip guru.
    - BAHASA: Gunakan Bahasa Indonesia yang formal, teknis, dan sesuai dengan standar pendidikan di Indonesia.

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
          "noSoal": 1,
          "kompetensiDasar": "KD/CP", 
          "materi": "Materi pokok", 
          "indikatorSoal": "Indikator soal", 
          "levelKognitif": "c1-c6", 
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
        maxOutputTokens: 8192, // Max output tokens for this model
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

    // Basic JSON repair for truncated responses
    const repairJson = (json: string) => {
      try {
        JSON.parse(json);
        return json;
      } catch (e) {
        let repaired = json.trim();
        if (repaired.endsWith(',')) repaired = repaired.slice(0, -1);
        
        const openBraces = (repaired.match(/{/g) || []).length;
        const closeBraces = (repaired.match(/}/g) || []).length;
        const openBrackets = (repaired.match(/\[/g) || []).length;
        const closeBrackets = (repaired.match(/\]/g) || []).length;
        
        for (let i = 0; i < openBrackets - closeBrackets; i++) repaired += ']';
        for (let i = 0; i < openBraces - closeBraces; i++) repaired += '}';
        
        try {
          JSON.parse(repaired);
          return repaired;
        } catch (e2) {
          return json;
        }
      }
    };

    let result;
    try {
      result = JSON.parse(repairJson(text));
    } catch (parseError) {
      console.error("Failed to parse AI response as JSON:", text);
      throw new Error("Format respon AI tidak valid. Silakan coba lagi.");
    }
    
    // Reconstruct Kartu Soal by mapping question text back
    const reconstructedKartuSoal = (result.kartuSoal || []).map((card: any, index: number) => {
      const question = result.questions?.[index];
      return {
        ...card,
        soal: card.soal || question?.text || "Teks soal tidak tersedia"
      };
    });

    return {
      id: crypto.randomUUID(),
      timestamp: Date.now(),
      input,
      questions: result.questions || [],
      kisiKisi: result.kisiKisi || [],
      rubrik: result.rubrik || [],
      kartuSoal: reconstructedKartuSoal,
      kunciJawaban: result.kunciJawaban || [],
    };
  } catch (error) {
    console.error("Error in generateExam:", error);
    throw error;
  }
}
