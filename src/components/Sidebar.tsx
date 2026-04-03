import React, { useState } from "react";
import { 
  Menu, X, BookOpen, History, Settings, Info, 
  ChevronRight, Home, Layout, FileText, User,
  CheckCircle2
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { cn } from "../lib/utils";

interface SidebarProps {
  onNavigate: (view: string) => void;
  currentView: string;
}

export default function Sidebar({ onNavigate, currentView }: SidebarProps) {
  const [isOpen, setIsOpen] = useState(false);

  const menuItems = [
    { id: "home", label: "Beranda", icon: Home },
    { id: "generate", label: "Buat Soal", icon: Layout },
    { id: "preview", label: "Hasil Soal", icon: FileText },
    { id: "kunci", label: "Kunci Jawaban", icon: CheckCircle2 },
    { id: "history", label: "Riwayat Soal", icon: History },
    { id: "guide", label: "Petunjuk Penggunaan", icon: BookOpen },
    { id: "settings", label: "Pengaturan Tema", icon: Settings },
    { id: "about", label: "Informasi Pengembang", icon: Info },
  ];

  return (
    <>
      {/* Burger Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="fixed top-4 left-4 z-50 p-2 bg-white rounded-lg shadow-md hover:bg-gray-50 transition-colors"
      >
        {isOpen ? <X className="w-6 h-6 text-orange-500" /> : <Menu className="w-6 h-6 text-green-600" />}
      </button>

      {/* Overlay */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsOpen(false)}
            className="fixed inset-0 bg-black/20 backdrop-blur-sm z-40"
          />
        )}
      </AnimatePresence>

      {/* Sidebar Content */}
      <motion.aside
        initial={{ x: "-100%" }}
        animate={{ x: isOpen ? 0 : "-100%" }}
        transition={{ type: "spring", damping: 20, stiffness: 100 }}
        className="fixed top-0 left-0 h-full w-72 bg-white shadow-2xl z-50 overflow-y-auto"
      >
        <div className="p-6 border-b border-gray-100">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 bg-green-500 rounded-xl flex items-center justify-center">
              <BookOpen className="w-6 h-6 text-white" />
            </div>
            <h1 className="text-xl font-bold text-gray-800">Super Soal <span className="text-orange-500">Pintar</span></h1>
          </div>
          <p className="text-xs text-gray-500">Generasi Soal Ujian Cerdas</p>
        </div>

        <nav className="p-4 space-y-2">
          {menuItems.map((item) => (
            <button
              key={item.id}
              onClick={() => {
                onNavigate(item.id);
                setIsOpen(false);
              }}
              className={cn(
                "w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all group",
                currentView === item.id 
                  ? "bg-green-50 text-green-600 font-medium" 
                  : "text-gray-600 hover:bg-gray-50"
              )}
            >
              <item.icon className={cn(
                "w-5 h-5 transition-colors",
                currentView === item.id ? "text-green-600" : "text-gray-400 group-hover:text-green-500"
              )} />
              <span className="flex-1 text-left">{item.label}</span>
              {currentView === item.id && <ChevronRight className="w-4 h-4" />}
            </button>
          ))}
        </nav>

        <div className="absolute bottom-0 left-0 w-full p-6 border-t border-gray-100 bg-gray-50/50">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-orange-100 rounded-full flex items-center justify-center">
              <User className="w-4 h-4 text-orange-600" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-900 truncate">Achmad Firmansyah</p>
              <p className="text-xs text-gray-500 truncate">Pengembang</p>
            </div>
          </div>
        </div>
      </motion.aside>
    </>
  );
}
