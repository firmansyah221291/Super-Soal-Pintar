import React, { useState, useRef } from "react";
import { 
  Printer, FileDown, Edit3, Trash2, Plus, 
  ChevronDown, ChevronUp, Image as ImageIcon, 
  CheckCircle2, AlertCircle, Info, FileText
} from "lucide-react";
import { ExamResult, Question } from "../types";
import { cn } from "../lib/utils";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";
import { saveAs } from "file-saver";
import { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, AlignmentType, ImageRun } from "docx";

interface ExamPreviewProps {
  result: ExamResult;
  onUpdate: (result: ExamResult) => void;
  initialTab?: "soal" | "kisi" | "rubrik" | "kartu" | "kunci";
}

export default function ExamPreview({ result, onUpdate, initialTab = "soal" }: ExamPreviewProps) {
  const [activeTab, setActiveTab] = useState<"soal" | "kisi" | "rubrik" | "kartu" | "kunci">(initialTab);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingAnswerId, setEditingAnswerId] = useState<string | null>(null);
  const [editingOptionsId, setEditingOptionsId] = useState<string | null>(null);
  const previewRef = useRef<HTMLDivElement>(null);

  // Update activeTab when initialTab changes
  React.useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  const handleEditQuestion = (id: string, text: string) => {
    const questionIndex = result.questions.findIndex(q => q.id === id);
    const updatedQuestions = result.questions.map(q => 
      q.id === id ? { ...q, text } : q
    );
    
    // Update Kartu Soal as well
    const updatedKartuSoal = [...result.kartuSoal];
    if (questionIndex !== -1 && updatedKartuSoal[questionIndex]) {
      updatedKartuSoal[questionIndex] = { ...updatedKartuSoal[questionIndex], soal: text };
    }
    
    onUpdate({ ...result, questions: updatedQuestions, kartuSoal: updatedKartuSoal });
  };

  const handleEditAnswer = (id: string, correctAnswer: string) => {
    const questionIndex = result.questions.findIndex(q => q.id === id);
    const updatedQuestions = result.questions.map(q => 
      q.id === id ? { ...q, correctAnswer } : q
    );
    
    // Update kunciJawaban array
    const updatedKunci = result.kunciJawaban.map((k, i) => {
      if (i === questionIndex) {
        return { ...k, jawaban: correctAnswer };
      }
      return k;
    });

    // Update Kartu Soal as well
    const updatedKartuSoal = [...result.kartuSoal];
    if (questionIndex !== -1 && updatedKartuSoal[questionIndex]) {
      updatedKartuSoal[questionIndex] = { ...updatedKartuSoal[questionIndex], kunciJawaban: correctAnswer };
    }

    onUpdate({ 
      ...result, 
      questions: updatedQuestions, 
      kunciJawaban: updatedKunci,
      kartuSoal: updatedKartuSoal
    });
  };

  const handleEditOption = (questionId: string, optionIndex: number, value: string) => {
    const updatedQuestions = result.questions.map(q => {
      if (q.id === questionId && q.options) {
        const newOptions = [...q.options];
        newOptions[optionIndex] = value;
        return { ...q, options: newOptions };
      }
      return q;
    });
    onUpdate({ ...result, questions: updatedQuestions });
  };

  const handleDeleteQuestion = (index: number) => {
    const updatedQuestions = result.questions.filter((_, i) => i !== index);
    
    // Update all related arrays
    const updatedKunci = result.kunciJawaban
      .filter((_, i) => i !== index)
      .map((k, i) => ({ ...k, no: i + 1 }));
      
    const updatedKisiKisi = result.kisiKisi
      .filter((_, i) => i !== index)
      .map((k, i) => ({ ...k, no: i + 1, nomorSoal: i + 1 }));
      
    const updatedRubrik = result.rubrik
      .filter(r => r.noSoal !== index + 1)
      .map(r => {
        if (r.noSoal > index + 1) {
          return { ...r, noSoal: r.noSoal - 1 };
        }
        return r;
      });
      
    const updatedKartuSoal = result.kartuSoal.filter((_, i) => i !== index);
      
    onUpdate({ 
      ...result, 
      questions: updatedQuestions, 
      kunciJawaban: updatedKunci,
      kisiKisi: updatedKisiKisi,
      rubrik: updatedRubrik,
      kartuSoal: updatedKartuSoal
    });
  };

  const handleAddQuestion = () => {
    const newQuestion: Question = {
      id: crypto.randomUUID(),
      type: "pilihan ganda",
      text: "Tuliskan soal baru di sini...",
      options: ["Opsi A", "Opsi B", "Opsi C", "Opsi D"],
      correctAnswer: "A",
      cognitiveLevel: "c1",
      difficulty: "mudah"
    };
    
    const updatedQuestions = [...result.questions, newQuestion];
    const newIndex = updatedQuestions.length;
    
    const updatedKunci = [...result.kunciJawaban, { 
      no: newIndex, 
      jawaban: newQuestion.correctAnswer,
      penjelasan: "Penjelasan jawaban..."
    }];
    
    const updatedKisiKisi = [...result.kisiKisi, {
      no: newIndex,
      kompetensiDasar: "...",
      materi: result.input.topic,
      indikatorSoal: "...",
      levelKognitif: "c1",
      bentukSoal: "Pilihan Ganda",
      nomorSoal: newIndex
    }];
    
    const updatedRubrik = [...result.rubrik, {
      noSoal: newIndex,
      aspek: "Ketepatan Jawaban",
      kriteria: "Jawaban benar",
      skor: 1
    }];
    
    const updatedKartuSoal = [...result.kartuSoal, {
      kompetensiDasar: "...",
      materi: result.input.topic,
      indikatorSoal: "...",
      levelKognitif: "c1",
      soal: newQuestion.text,
      kunciJawaban: newQuestion.correctAnswer
    }];
    
    onUpdate({ 
      ...result, 
      questions: updatedQuestions, 
      kunciJawaban: updatedKunci,
      kisiKisi: updatedKisiKisi,
      rubrik: updatedRubrik,
      kartuSoal: updatedKartuSoal
    });
  };

  const handleAddImage = (id: string) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*";
    input.onchange = (e: any) => {
      const file = e.target.files[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = (re) => {
          const updatedQuestions = result.questions.map(q => 
            q.id === id ? { ...q, image: re.target?.result as string } : q
          );
          onUpdate({ ...result, questions: updatedQuestions });
        };
        reader.readAsDataURL(file);
      }
    };
    input.click();
  };

  const handleRemoveImage = (id: string) => {
    const updatedQuestions = result.questions.map(q => 
      q.id === id ? { ...q, image: undefined } : q
    );
    onUpdate({ ...result, questions: updatedQuestions });
  };

  const handlePrint = async () => {
    // Clear editing states before export
    setEditingId(null);
    setEditingAnswerId(null);
    setEditingOptionsId(null);
    
    // Wait for potential re-renders and clearing of editing states
    await new Promise(resolve => setTimeout(resolve, 300));
    window.print();
  };

  const handleExportPDF = async () => {
    if (!previewRef.current) return;
    
    // Clear editing states before export
    setEditingId(null);
    setEditingAnswerId(null);
    setEditingOptionsId(null);
    
    // Use the current active tab for export
    const originalTab = activeTab;
    
    // Wait for potential re-renders and clearing of editing states
    await new Promise(resolve => setTimeout(resolve, 300));

    try {
      const canvas = await html2canvas(previewRef.current, { 
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: "#ffffff",
        onclone: (clonedDoc) => {
          // Fix for html2canvas not supporting oklch colors (Tailwind v4 default)
          const allElements = Array.from(clonedDoc.getElementsByTagName("*")) as HTMLElement[];
          allElements.forEach(el => {
            const style = window.getComputedStyle(el);
            
            // html2canvas fails on oklch. We replace them with computed RGB values.
            // getComputedStyle usually returns rgb/rgba even if the source is oklch.
            if (style.color.includes("oklch")) {
              el.style.color = "rgb(0, 0, 0)";
            }
            if (style.backgroundColor.includes("oklch")) {
              el.style.backgroundColor = "rgb(255, 255, 255)";
            }
            if (style.borderColor.includes("oklch")) {
              el.style.borderColor = "rgb(200, 200, 200)";
            }
            
            // Also check for box-shadow which often contains oklch in Tailwind v4
            if (style.boxShadow.includes("oklch")) {
              el.style.boxShadow = "none";
            }

            // Force computed styles to inline styles to ensure html2canvas sees them as RGB
            el.style.color = style.color;
            el.style.backgroundColor = style.backgroundColor;
            el.style.borderColor = style.borderColor;
          });
        }
      });
      
      const imgData = canvas.toDataURL("image/jpeg", 0.95);
      const pdf = new jsPDF("p", "mm", "a4");
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();
      
      const imgProps = pdf.getImageProperties(imgData);
      const imgWidth = pdfWidth;
      const imgHeight = (imgProps.height * imgWidth) / imgProps.width;
      
      // Handle multi-page PDF if content is long
      let heightLeft = imgHeight;
      let position = 0;
      
      pdf.addImage(imgData, "JPEG", 0, position, imgWidth, imgHeight);
      heightLeft -= pdfHeight;
      
      while (heightLeft >= 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, "JPEG", 0, position, imgWidth, imgHeight);
        heightLeft -= pdfHeight;
      }
      
      const fileName = `${activeTab.toUpperCase()}_${result.input.subject}_${result.input.topic}.pdf`;
      pdf.save(fileName);
    } catch (error) {
      console.error("PDF Export failed:", error);
      alert("Gagal mengekspor PDF. Silakan coba lagi.");
    }
  };

  const handleExportWord = async () => {
    // Clear editing states before export
    setEditingId(null);
    setEditingAnswerId(null);
    setEditingOptionsId(null);
    
    try {
      // Helper to convert base64 to Uint8Array for docx images
      const base64ToUint8Array = (base64: string) => {
        const base64String = base64.split(',')[1];
        const binaryString = window.atob(base64String);
        const bytes = new Uint8Array(binaryString.length);
        for (let i = 0; i < binaryString.length; i++) {
          bytes[i] = binaryString.charCodeAt(i);
        }
        return bytes;
      };

      let children: any[] = [
        // Header
        new Paragraph({
          children: [
            new TextRun({ text: result.input.schoolName, bold: true, size: 32 }),
          ],
          alignment: AlignmentType.CENTER,
        }),
        new Paragraph({
          children: [
            new TextRun({ text: "UJIAN AKHIR SEMESTER / PENILAIAN HARIAN", bold: true, size: 24 }),
          ],
          alignment: AlignmentType.CENTER,
        }),
        new Paragraph({
          children: [
            new TextRun({ text: `Mata Pelajaran: ${result.input.subject}`, size: 22 }),
          ],
          spacing: { before: 400 },
        }),
        new Paragraph({
          children: [
            new TextRun({ text: `Kelas / Fase: ${result.input.className} / ${result.input.phase}`, size: 22 }),
          ],
        }),
        new Paragraph({
          children: [
            new TextRun({ text: `Topik: ${result.input.topic}`, size: 22 }),
          ],
        }),
        new Paragraph({
          children: [
            new TextRun({ text: "--------------------------------------------------------------------------------------------------", size: 20 }),
          ],
          spacing: { before: 200, after: 400 },
        }),
      ];

      if (activeTab === "soal") {
        children.push(
          new Paragraph({
            children: [new TextRun({ text: "I. SOAL UJIAN", bold: true, size: 28 })],
            spacing: { after: 200 },
          }),
          ...result.questions.flatMap((q, i) => {
            const questionParagraphs = [
              new Paragraph({
                children: [
                  new TextRun({ text: `${i + 1}. ${q.text}`, size: 24 }),
                ],
                spacing: { before: 200 },
              })
            ];

            // Add image if exists
            if (q.image) {
              try {
                const imageBytes = base64ToUint8Array(q.image);
                questionParagraphs.push(
                  new Paragraph({
                    children: [
                      new ImageRun({
                        data: imageBytes,
                        transformation: {
                          width: 400,
                          height: 250,
                        },
                      } as any),
                    ],
                    alignment: AlignmentType.CENTER,
                    spacing: { before: 200, after: 200 },
                  })
                );
              } catch (e) {
                console.error("Failed to add image to Word:", e);
              }
            }

            // Add options
            if (q.options) {
              q.options.forEach((opt, optIdx) => {
                questionParagraphs.push(
                  new Paragraph({
                    children: [
                      new TextRun({ text: `   ${String.fromCharCode(65 + optIdx)}. ${opt}`, size: 22 }),
                    ],
                    indent: { left: 720 },
                  })
                );
              });
            }

            return questionParagraphs;
          })
        );
      } else if (activeTab === "kisi") {
        children.push(
          new Paragraph({
            children: [new TextRun({ text: "II. KISI-KISI SOAL", bold: true, size: 28 })],
            spacing: { after: 200 },
          }),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
              new TableRow({
                children: ["No", "Kompetensi Dasar", "Materi", "Indikator", "Level", "Bentuk", "No Soal"].map(text => 
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text, bold: true, size: 18 })] })] })
                ),
              }),
              ...result.kisiKisi.map(item => new TableRow({
                children: [
                  item.no.toString(),
                  item.kompetensiDasar,
                  item.materi,
                  item.indikatorSoal,
                  item.levelKognitif.toUpperCase(),
                  item.bentukSoal,
                  item.nomorSoal.toString()
                ].map(text => new TableCell({ children: [new Paragraph({ children: [new TextRun({ text, size: 18 })] })] })),
              })),
            ],
          })
        );
      } else if (activeTab === "rubrik") {
        const groupedRubrik = result.questions.map(q => ({
          questionNo: result.questions.indexOf(q) + 1,
          items: result.rubrik.filter(r => r.noSoal === result.questions.indexOf(q) + 1)
        }));

        children.push(
          new Paragraph({
            children: [new TextRun({ text: "III. RUBRIK PENILAIAN", bold: true, size: 28 })],
            spacing: { after: 200 },
          }),
          ...groupedRubrik.flatMap(group => [
            new Paragraph({
              children: [new TextRun({ text: `Soal Nomor ${group.questionNo}`, bold: true, size: 22 })],
              spacing: { before: 200, after: 100 },
            }),
            new Table({
              width: { size: 100, type: WidthType.PERCENTAGE },
              rows: [
                new TableRow({
                  children: ["Aspek Penilaian", "Kriteria Skor", "Skor"].map(text => 
                    new TableCell({ children: [new Paragraph({ children: [new TextRun({ text, bold: true, size: 18 })] })] })
                  ),
                }),
                ...group.items.map(item => new TableRow({
                  children: [
                    item.aspek,
                    item.kriteria,
                    item.skor.toString()
                  ].map(text => new TableCell({ children: [new Paragraph({ children: [new TextRun({ text, size: 18 })] })] })),
                })),
              ],
            })
          ])
        );
      } else if (activeTab === "kartu") {
        children.push(
          new Paragraph({
            children: [new TextRun({ text: "IV. KARTU SOAL", bold: true, size: 28 })],
            spacing: { after: 200 },
          }),
          ...result.kartuSoal.flatMap(item => [
            new Paragraph({
              children: [new TextRun({ text: `Materi: ${item.materi} | Level: ${item.levelKognitif.toUpperCase()}`, bold: true, size: 20 })],
              spacing: { before: 200 },
            }),
            new Paragraph({ children: [new TextRun({ text: `Indikator: ${item.indikatorSoal}`, italics: true, size: 18 })] }),
            new Paragraph({ children: [new TextRun({ text: `Soal: ${item.soal}`, size: 22 })] }),
            new Paragraph({ children: [new TextRun({ text: `Kunci: ${item.kunciJawaban}`, bold: true, color: "008000", size: 20 })] }),
            new Paragraph({ children: [new TextRun({ text: "--------------------------------------------------", size: 18 })] }),
          ])
        );
      } else if (activeTab === "kunci") {
        children.push(
          new Paragraph({
            children: [new TextRun({ text: "V. KUNCI JAWABAN", bold: true, size: 28 })],
            spacing: { after: 200 },
          }),
          ...result.kunciJawaban.map(item => new Paragraph({
            children: [
              new TextRun({ text: `${item.no}. Jawaban: ${item.jawaban}`, bold: true, size: 22 }),
              new TextRun({ text: item.penjelasan ? `\nPenjelasan: ${item.penjelasan}` : "", size: 18 }),
            ],
            spacing: { before: 100 },
          }))
        );
      }

      const doc = new Document({
        sections: [{
          properties: {},
          children: children,
        }],
      });

      const blob = await Packer.toBlob(doc);
      saveAs(blob, `${activeTab.toUpperCase()}_${result.input.subject}_${result.input.topic}.docx`);
    } catch (error) {
      console.error("Word Export failed:", error);
      alert("Gagal mengekspor Word. Silakan coba lagi.");
    }
  };

  return (
    <div className="space-y-6 pb-20">
      {/* Tabs */}
      <div className="flex flex-wrap gap-2 bg-white p-2 rounded-2xl shadow-sm border border-gray-100 sticky top-4 z-20">
        {[
          { id: "soal", label: "Hasil Soal", icon: FileDown },
          { id: "kisi", label: "Kisi-Kisi", icon: ListChecks },
          { id: "rubrik", label: "Rubrik Penilaian", icon: CheckCircle2 },
          { id: "kartu", label: "Kartu Soal", icon: AlertCircle },
          { id: "kunci", label: "Kunci Jawaban", icon: CheckCircle2 },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={cn(
              "flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition-all",
              activeTab === tab.id 
                ? "bg-green-500 text-white shadow-lg shadow-green-100" 
                : "text-gray-500 hover:bg-gray-50"
            )}
          >
            <tab.icon className="w-4 h-4" />
            <span className="hidden sm:inline">{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Action Buttons */}
      <div className="flex justify-end gap-3">
        <button onClick={handlePrint} className="flex items-center gap-2 bg-white border border-gray-200 px-4 py-2 rounded-xl text-sm font-medium hover:bg-gray-50 transition-all">
          <Printer className="w-4 h-4 text-gray-600" /> Print
        </button>
        <button onClick={handleExportPDF} className="flex items-center gap-2 bg-orange-500 text-white px-4 py-2 rounded-xl text-sm font-medium hover:bg-orange-600 transition-all shadow-lg shadow-orange-100">
          <FileDown className="w-4 h-4" /> Simpan PDF
        </button>
        <button onClick={handleExportWord} className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-xl text-sm font-medium hover:bg-blue-700 transition-all shadow-lg shadow-blue-100">
          <FileText className="w-4 h-4" /> Simpan Word
        </button>
      </div>

      {/* A4 Preview Area */}
      <div 
        ref={previewRef}
        className="bg-white shadow-2xl mx-auto p-12 min-h-[297mm] w-full max-w-[210mm] border border-gray-100 print:shadow-none print:p-0"
        id="a4-preview"
      >
        {/* Header / Kop Soal */}
        <div className="border-b-4 border-double border-black pb-4 mb-8 text-center space-y-1">
          <h1 className="text-2xl font-bold uppercase">{result.input.schoolName}</h1>
          <p className="text-sm font-medium uppercase">Ujian Akhir Semester / Penilaian Harian</p>
          <p className="text-xs italic">Tahun Pelajaran 2025/2026</p>
          
          <div className="grid grid-cols-2 gap-4 text-left mt-6 pt-4 border-t border-gray-300 text-sm">
            <div>
              <p><span className="font-bold inline-block w-32">Mata Pelajaran</span>: {result.input.subject}</p>
              <p><span className="font-bold inline-block w-32">Kelas / Fase</span>: {result.input.className} / {result.input.phase}</p>
              <p><span className="font-bold inline-block w-32">Kurikulum</span>: {result.input.curriculum}</p>
            </div>
            <div>
              <p><span className="font-bold inline-block w-32">Nama Guru</span>: {result.input.teacherName}</p>
              <p><span className="font-bold inline-block w-32">Waktu</span>: 90 Menit</p>
              <p><span className="font-bold inline-block w-32">Topik</span>: {result.input.topic}</p>
            </div>
          </div>
        </div>

        {/* Content Based on Tab */}
        <div className="space-y-8">
          {activeTab === "soal" && (
            <div className="space-y-6">
              <div className="flex items-center justify-between border-b border-gray-200 pb-2">
                <h2 className="text-lg font-bold">I. SOAL UJIAN</h2>
                <button 
                  onClick={handleAddQuestion}
                  className="flex items-center gap-1 text-xs bg-green-500 text-white px-3 py-1.5 rounded-lg hover:bg-green-600 transition-all print:hidden"
                >
                  <Plus className="w-3 h-3" /> Tambah Soal
                </button>
              </div>
              {result.questions.map((q, index) => (
                <div key={q.id} className="group relative p-4 hover:bg-gray-50 rounded-xl transition-all">
                  <div className="flex gap-4">
                    <span className="font-bold text-gray-400">{index + 1}.</span>
                    <div className="flex-1 space-y-3">
                      {editingId === q.id ? (
                        <textarea
                          autoFocus
                          className="w-full p-2 border border-orange-500 rounded-lg outline-none"
                          value={q.text}
                          onChange={(e) => handleEditQuestion(q.id, e.target.value)}
                          onBlur={() => setEditingId(null)}
                        />
                      ) : (
                        <div className="space-y-4">
                          <p className="text-gray-800 leading-relaxed">{q.text}</p>
                          {q.image && (
                            <div className="max-w-sm">
                              <img src={q.image} alt="Soal" className="rounded-lg shadow-sm" referrerPolicy="no-referrer" />
                            </div>
                          )}
                        </div>
                      )}
                      
                      {q.options && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 ml-2">
                          {q.options.map((opt, i) => (
                            <div key={i} className="flex gap-2 text-sm text-gray-600 items-start group/opt">
                              <span className="font-bold">{String.fromCharCode(65 + i)}.</span>
                              {editingOptionsId === q.id ? (
                                <input
                                  className="flex-1 p-1 border border-orange-300 rounded outline-none text-xs"
                                  value={opt}
                                  onChange={(e) => handleEditOption(q.id, i, e.target.value)}
                                />
                              ) : (
                                <span>{opt}</span>
                              )}
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Question Actions (Hidden in Print) */}
                      <div className="flex flex-wrap items-center gap-2 pt-4 border-t border-gray-100 mt-4 print:hidden transition-all">
                        <button 
                          onClick={() => setEditingId(editingId === q.id ? null : q.id)} 
                          className={cn(
                            "flex items-center gap-1.5 text-[10px] font-bold px-2.5 py-1.5 rounded-lg transition-all shadow-sm border",
                            editingId === q.id 
                              ? "bg-blue-600 text-white border-blue-600" 
                              : "text-blue-600 bg-white border-blue-100 hover:bg-blue-50"
                          )}
                          title="Edit Teks Soal"
                        >
                          <Edit3 className="w-3.5 h-3.5" /> {editingId === q.id ? "Selesai" : "Edit Soal"}
                        </button>
                        
                        {q.options && (
                          <button 
                            onClick={() => setEditingOptionsId(editingOptionsId === q.id ? null : q.id)} 
                            className={cn(
                              "flex items-center gap-1.5 text-[10px] font-bold px-2.5 py-1.5 rounded-lg transition-all shadow-sm border",
                              editingOptionsId === q.id 
                                ? "bg-purple-600 text-white border-purple-600" 
                                : "text-purple-600 bg-white border-purple-100 hover:bg-purple-50"
                            )}
                            title="Edit Pilihan Jawaban"
                          >
                            <Edit3 className="w-3.5 h-3.5" /> {editingOptionsId === q.id ? "Selesai" : "Edit Opsi"}
                          </button>
                        )}

                        <button 
                          onClick={() => setEditingAnswerId(editingAnswerId === q.id ? null : q.id)} 
                          className={cn(
                            "flex items-center gap-1.5 text-[10px] font-bold px-2.5 py-1.5 rounded-lg transition-all shadow-sm border",
                            editingAnswerId === q.id 
                              ? "bg-orange-600 text-white border-orange-600" 
                              : "text-orange-600 bg-white border-orange-100 hover:bg-orange-50"
                          )}
                          title="Edit Kunci Jawaban"
                        >
                          <Edit3 className="w-3.5 h-3.5" /> {editingAnswerId === q.id ? "Selesai" : "Edit Kunci"}
                        </button>

                        <button 
                          onClick={() => handleAddImage(q.id)} 
                          className="flex items-center gap-1.5 text-[10px] font-bold text-emerald-600 bg-white border border-emerald-100 hover:bg-emerald-50 px-2.5 py-1.5 rounded-lg shadow-sm transition-all"
                          title="Tambah/Ganti Gambar"
                        >
                          <ImageIcon className="w-3.5 h-3.5" /> {q.image ? "Ganti Gambar" : "Tambah Gambar"}
                        </button>

                        {q.image && (
                          <button 
                            onClick={() => handleRemoveImage(q.id)} 
                            className="flex items-center gap-1.5 text-[10px] font-bold text-red-600 bg-white border border-red-100 hover:bg-red-50 px-2.5 py-1.5 rounded-lg shadow-sm transition-all"
                            title="Hapus Gambar"
                          >
                            <Trash2 className="w-3.5 h-3.5" /> Hapus Gambar
                          </button>
                        )}

                        <button 
                          onClick={() => handleDeleteQuestion(index)} 
                          className="flex items-center gap-1.5 text-[10px] font-bold text-red-600 bg-white border border-red-100 hover:bg-red-50 px-2.5 py-1.5 rounded-lg shadow-sm transition-all"
                          title="Hapus Soal Ini"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Hapus Soal
                        </button>
                        
                        <button 
                          onClick={handleAddQuestion} 
                          className="flex items-center gap-1.5 text-[10px] font-bold text-green-600 bg-white border border-green-100 hover:bg-green-50 px-2.5 py-1.5 rounded-lg shadow-sm transition-all"
                          title="Tambah Soal Baru"
                        >
                          <Plus className="w-3.5 h-3.5" /> Tambah Soal
                        </button>
                      </div>

                      {editingAnswerId === q.id && (
                        <div className="mt-2 p-3 bg-orange-50 rounded-lg border border-orange-100 animate-in fade-in slide-in-from-top-1">
                          <label className="text-[10px] font-bold text-orange-700 block mb-1 uppercase tracking-wider">Kunci Jawaban & Penjelasan:</label>
                          <div className="space-y-2">
                            <input
                              autoFocus
                              className="w-full p-2 border border-orange-300 rounded-lg outline-none text-sm"
                              value={q.correctAnswer}
                              onChange={(e) => handleEditAnswer(q.id, e.target.value)}
                              placeholder="Kunci Jawaban (Contoh: A)"
                            />
                            <textarea
                              className="w-full p-2 border border-orange-200 rounded-lg outline-none text-xs h-16"
                              placeholder="Penjelasan (Opsional)"
                              value={result.kunciJawaban[index]?.penjelasan || ""}
                              onChange={(e) => {
                                const newKunci = [...result.kunciJawaban];
                                newKunci[index] = { ...newKunci[index], penjelasan: e.target.value };
                                onUpdate({ ...result, kunciJawaban: newKunci });
                              }}
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeTab === "kunci" && (
            <div className="space-y-6">
              <h2 className="text-lg font-bold border-b border-gray-200 pb-2 uppercase">V. Kunci Jawaban & Pembahasan</h2>
              <div className="space-y-4">
                {result.kunciJawaban.map((item, index) => {
                  const question = result.questions[index];
                  return (
                    <div key={item.no} className="p-5 bg-white rounded-2xl border border-gray-200 shadow-sm hover:shadow-md transition-all">
                      <div className="flex items-start gap-4">
                        <span className="flex-shrink-0 w-10 h-10 bg-green-600 text-white rounded-xl flex items-center justify-center font-black text-lg shadow-lg shadow-green-100">
                          {item.no}
                        </span>
                        <div className="flex-1 space-y-3">
                          <div className="pb-2 border-b border-gray-50">
                            <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-1">Pertanyaan:</p>
                            <p className="text-sm text-gray-700 line-clamp-2 italic">"{question?.text}"</p>
                          </div>
                          
                          <div className="flex items-center gap-2">
                            <span className="px-2 py-1 bg-green-100 text-green-700 rounded text-[10px] font-bold uppercase">Kunci</span>
                            <p className="font-black text-gray-900 text-lg">{item.jawaban}</p>
                          </div>

                          {item.penjelasan && (
                            <div className="bg-orange-50/50 p-3 rounded-xl border border-orange-100/50">
                              <p className="text-[10px] font-bold text-orange-700 uppercase tracking-widest mb-1">Pembahasan:</p>
                              <p className="text-sm text-gray-600 leading-relaxed">{item.penjelasan}</p>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === "kisi" && (
            <div className="space-y-6">
              <h2 className="text-lg font-bold border-b border-gray-200 pb-2">II. KISI-KISI SOAL</h2>
              <table className="w-full border-collapse border border-black text-xs">
                <thead>
                  <tr className="bg-gray-100">
                    <th className="border border-black p-2 w-8">No</th>
                    <th className="border border-black p-2">Kompetensi Dasar</th>
                    <th className="border border-black p-2">Materi</th>
                    <th className="border border-black p-2">Indikator Soal</th>
                    <th className="border border-black p-2 w-12">Level</th>
                    <th className="border border-black p-2">Bentuk</th>
                    <th className="border border-black p-2 w-8">No Soal</th>
                  </tr>
                </thead>
                <tbody>
                  {result.kisiKisi.map((item, i) => (
                    <tr key={i}>
                      <td className="border border-black p-2 text-center">{item.no}</td>
                      <td className="border border-black p-2">{item.kompetensiDasar}</td>
                      <td className="border border-black p-2">{item.materi}</td>
                      <td className="border border-black p-2">{item.indikatorSoal}</td>
                      <td className="border border-black p-2 text-center uppercase">{item.levelKognitif}</td>
                      <td className="border border-black p-2 capitalize">{item.bentukSoal}</td>
                      <td className="border border-black p-2 text-center">{item.nomorSoal}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === "rubrik" && (
            <div className="space-y-6">
              <h2 className="text-lg font-bold border-b border-gray-200 pb-2">III. RUBRIK PENILAIAN</h2>
              <div className="space-y-8">
                {result.questions.map((q, qIdx) => {
                  const items = result.rubrik.filter(r => r.noSoal === qIdx + 1);
                  if (items.length === 0) return null;
                  
                  return (
                    <div key={qIdx} className="space-y-3">
                      <h3 className="text-sm font-bold bg-gray-50 p-2 border-l-4 border-green-500">Soal Nomor {qIdx + 1}</h3>
                      <table className="w-full border-collapse border border-black text-xs">
                        <thead>
                          <tr className="bg-gray-100">
                            <th className="border border-black p-2 w-32">Aspek Penilaian</th>
                            <th className="border border-black p-2">Kriteria Skor</th>
                            <th className="border border-black p-2 w-16">Skor</th>
                          </tr>
                        </thead>
                        <tbody>
                          {items.map((item, i) => (
                            <tr key={i}>
                              <td className="border border-black p-2 font-bold">{item.aspek}</td>
                              <td className="border border-black p-2">{item.kriteria}</td>
                              <td className="border border-black p-2 text-center">{item.skor}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === "kartu" && (
            <div className="space-y-8">
              <h2 className="text-lg font-bold border-b border-gray-200 pb-2 uppercase">IV. Kartu Soal</h2>
              <div className="grid grid-cols-1 gap-10">
                {result.kartuSoal.map((item, i) => (
                  <div key={i} className="bg-white border-2 border-black overflow-hidden shadow-sm">
                    {/* Header Kartu Soal */}
                    <div className="bg-gray-100 border-b-2 border-black p-3 text-center">
                      <h3 className="font-black text-sm uppercase tracking-tighter">KARTU SOAL NOMOR {i + 1}</h3>
                    </div>

                    <div className="p-0">
                      <table className="w-full border-collapse text-[11px]">
                        <tbody>
                          <tr>
                            <td className="border-b border-r border-black p-2 font-bold w-1/3 bg-gray-50">Kompetensi Dasar / CP</td>
                            <td className="border-b border-black p-2">{item.kompetensiDasar}</td>
                          </tr>
                          <tr>
                            <td className="border-b border-r border-black p-2 font-bold bg-gray-50">Materi</td>
                            <td className="border-b border-black p-2">{item.materi}</td>
                          </tr>
                          <tr>
                            <td className="border-b border-r border-black p-2 font-bold bg-gray-50">Indikator Soal</td>
                            <td className="border-b border-black p-2">{item.indikatorSoal}</td>
                          </tr>
                          <tr>
                            <td className="border-b border-r border-black p-2 font-bold bg-gray-50">Level Kognitif</td>
                            <td className="border-b border-black p-2 uppercase">{item.levelKognitif}</td>
                          </tr>
                        </tbody>
                      </table>

                      <div className="p-4 space-y-4">
                        <div className="space-y-2">
                          <p className="text-xs font-bold uppercase tracking-widest text-gray-400">Butir Soal:</p>
                          <div className="text-sm leading-relaxed text-gray-800 whitespace-pre-wrap">
                            {item.soal}
                          </div>
                        </div>

                        <div className="mt-6 pt-4 border-t-2 border-dashed border-gray-200">
                          <div className="flex items-center gap-2 mb-2">
                            <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                            <p className="text-xs font-bold uppercase tracking-widest text-green-700">Kunci Jawaban:</p>
                          </div>
                          <div className="bg-green-50 p-3 rounded-xl border border-green-100 text-sm font-bold text-green-900">
                            {item.kunciJawaban}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer in Print */}
        <div className="mt-12 pt-8 border-t border-gray-200 text-center text-[10px] text-gray-400 hidden print:block">
          @supersoalpintar2026 - Achmad Firmansyah
        </div>
      </div>
    </div>
  );
}

// Helper for Kisi-kisi icon (missing in lucide-react default list above)
function ListChecks(props: any) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m3 17 2 2 4-4" />
      <path d="m3 7 2 2 4-4" />
      <path d="M13 6h8" />
      <path d="M13 12h8" />
      <path d="M13 18h8" />
    </svg>
  );
}
