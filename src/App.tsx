/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { GoogleGenAI } from "@google/genai";
import { 
  Camera, 
  ChevronLeft, 
  Clock, 
  Heart, 
  Image as ImageIcon, 
  LayoutGrid, 
  Plus, 
  Sparkles, 
  Trash2,
  X
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import React, { useEffect, useRef, useState, ChangeEvent } from "react";

// Initialize Gemini API
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

interface Photo {
  id: string;
  url: string;
  description: string;
  tags: string[];
  date: string;
  isFavorite: boolean;
}

export default function App() {
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [selectedPhoto, setSelectedPhoto] = useState<Photo | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Load photos from localStorage
  useEffect(() => {
    const saved = localStorage.getItem("deundun-photos");
    if (saved) {
      setPhotos(JSON.parse(saved));
    } else {
      // Mock data for first timers
      const mockPhotos: Photo[] = [
        {
          id: "1",
          url: "https://picsum.photos/seed/family1/800/600",
          description: "가족들과 함께 보낸 즐거운 저녁 식사 시간",
          tags: ["가족", "식사", "추억"],
          date: "2024년 4월 15일",
          isFavorite: true,
        },
        {
          id: "2",
          url: "https://picsum.photos/seed/nature1/800/600",
          description: "공원에서 마주친 예쁜 봄꽃들과 푸른 나무들",
          tags: ["자연", "산책", "봄"],
          date: "2023년 5월 10일",
          isFavorite: false,
        }
      ];
      setPhotos(mockPhotos);
      localStorage.setItem("deundun-photos", JSON.stringify(mockPhotos));
    }
  }, []);

  // Save photos to localStorage
  useEffect(() => {
    localStorage.setItem("deundun-photos", JSON.stringify(photos));
  }, [photos]);

  const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    setIsAnalyzing(true);

    try {
      const reader = new FileReader();
      const base64Promise = new Promise<string>((resolve) => {
        reader.onload = (e) => resolve(e.target?.result as string);
      });
      reader.readAsDataURL(file);
      const base64Data = await base64Promise;

      // Analyze image with Gemini
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash-latest",
        contents: [
          {
            parts: [
              { text: "이 사진을 보고 할머니, 할아버지가 좋아하실 만한 따뜻한 한글 설명을 2~3문장으로 써주세요. 그리고 관련 키워드(태그)를 [태그1, 태그2] 형식으로 3개 정도 뽑아주세요. 응답은 오직 한글로만 해주세요." },
              {
                inlineData: {
                  mimeType: file.type,
                  data: base64Data.split(",")[1],
                },
              },
            ],
          },
        ],
      });

      const resultText = response.text || "";
      const description = resultText.split("\n")[0].trim();
      const tagsMatch = resultText.match(/\[(.*?)\]/);
      const tags = tagsMatch ? tagsMatch[1].split(",").map(t => t.trim()) : ["일상"];

      const newPhoto: Photo = {
        id: Date.now().toString(),
        url: base64Data,
        description: description,
        tags: tags,
        date: new Date().toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' }),
        isFavorite: false,
      };

      setPhotos(prev => [newPhoto, ...prev]);
      setSelectedPhoto(newPhoto);
    } catch (error) {
      console.error("AI 분석 실패:", error);
      // Fallback if AI fails
      const fallbackPhoto: Photo = {
        id: Date.now().toString(),
        url: URL.createObjectURL(file), // This won't persist well in real app but works for session
        description: "새로 추가된 소중한 사진입니다.",
        tags: ["새 사진"],
        date: "오늘",
        isFavorite: false,
      };
      setPhotos(prev => [fallbackPhoto, ...prev]);
    } finally {
      setIsUploading(false);
      setIsAnalyzing(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const toggleFavorite = (id: string) => {
    setPhotos(prev => prev.map(p => p.id === id ? { ...p, isFavorite: !p.isFavorite } : p));
    if (selectedPhoto?.id === id) {
      setSelectedPhoto(curr => curr ? { ...curr, isFavorite: !curr.isFavorite } : null);
    }
  };

  const deletePhoto = (id: string) => {
    if (confirm("정말로 이 사진을 삭제하시겠습니까?")) {
      setPhotos(prev => prev.filter(p => p.id !== id));
      setSelectedPhoto(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#f5f5f0] font-sans text-[#2d2d24]">
      {/* Header */}
      <header className="sticky top-0 z-10 bg-[#f5f5f0]/80 backdrop-blur-md border-b border-[#5A5A40]/10 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-[#5A5A40] rounded-2xl flex items-center justify-center text-white shadow-lg">
            <Camera size={28} />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">든든 사진관</h1>
            <p className="text-xs text-[#5A5A40]/60 font-medium tracking-wide uppercase">Warm Memories</p>
          </div>
        </div>
        
        <button 
          onClick={() => fileInputRef.current?.click()}
          disabled={isUploading}
          className="flex items-center gap-2 bg-[#5A5A40] text-white px-6 py-3 rounded-full font-bold shadow-lg hover:bg-[#4a4a34] transition-all active:scale-95 disabled:opacity-50"
        >
          {isUploading ? (
            <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1 }}>
              <Sparkles size={20} />
            </motion.div>
          ) : <Plus size={20} />}
          <span className="text-lg">사진 추가</span>
        </button>
        <input 
          type="file" 
          ref={fileInputRef} 
          hidden 
          accept="image/*" 
          onChange={handleFileUpload}
        />
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto p-6 md:p-10">
        {/* Navigation Tabs */}
        <div className="flex gap-8 mb-10 overflow-x-auto pb-2 scrollbar-hide">
          <button className="text-xl font-bold border-b-4 border-[#5A5A40] pb-2 px-1">전체 사진</button>
          <button className="text-xl font-medium text-[#5A5A40]/40 hover:text-[#5A5A40] transition-colors pb-2 px-1">즐겨찾기</button>
          <button className="text-xl font-medium text-[#5A5A40]/40 hover:text-[#5A5A40] transition-colors pb-2 px-1">가족별 전용</button>
        </div>

        {/* Photogrid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
          <AnimatePresence>
            {photos.map((photo) => (
              <motion.div
                key={photo.id}
                layoutId={photo.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                whileHover={{ y: -5 }}
                onClick={() => setSelectedPhoto(photo)}
                className="group cursor-pointer bg-white rounded-[32px] overflow-hidden shadow-sm hover:shadow-xl transition-all border border-[#5A5A40]/5"
              >
                <div className="aspect-[4/3] overflow-hidden relative">
                  <img 
                    src={photo.url} 
                    alt={photo.description} 
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    referrerPolicy="no-referrer"
                  />
                  {photo.isFavorite && (
                    <div className="absolute top-4 right-4 bg-white/90 p-2 rounded-full text-red-500 shadow-sm backdrop-blur-sm">
                      <Heart size={18} fill="currentColor" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                  <div className="absolute bottom-4 left-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity">
                    <div className="flex flex-wrap gap-2">
                      {photo.tags.map(tag => (
                        <span key={tag} className="text-[10px] bg-white/20 backdrop-blur-md text-white px-2 py-1 rounded-full border border-white/30">
                          #{tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="p-5">
                  <p className="text-lg font-bold line-clamp-2 leading-snug mb-2">{photo.description}</p>
                  <div className="flex items-center gap-2 text-[#5A5A40]/60 text-sm font-medium">
                    <Clock size={14} />
                    {photo.date}
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        {photos.length === 0 && !isUploading && (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <div className="w-32 h-32 bg-[#5A5A40]/5 rounded-full flex items-center justify-center text-[#5A5A40]/20 mb-6">
              <ImageIcon size={64} />
            </div>
            <h2 className="text-2xl font-bold mb-2">아직 사진이 없어요</h2>
            <p className="text-[#5A5A40]/60 max-w-xs">우측 상단의 '사진 추가' 버튼을 눌러 소중한 추억을 간직해보세요.</p>
          </div>
        )}
      </main>

      {/* Detail Overlay */}
      <AnimatePresence>
        {selectedPhoto && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-[#f5f5f0] flex flex-col md:flex-row"
          >
            {/* Mobile Header */}
            <div className="md:hidden p-4 flex items-center justify-between border-b border-[#5A5A40]/10">
              <button 
                onClick={() => setSelectedPhoto(null)} 
                className="w-10 h-10 rounded-full bg-[#5A5A40]/5 flex items-center justify-center hover:bg-[#5A5A40]/10 transition-colors"
                aria-label="뒤로 가기"
              >
                <ChevronLeft size={24} />
              </button>
              <h3 className="font-bold">사진 상세보기</h3>
              <div className="w-10" /> {/* Spacer */}
            </div>

            {/* Photo Section */}
            <div className="flex-1 bg-black flex items-center justify-center relative group">
              <motion.img
                layoutId={selectedPhoto.id}
                src={selectedPhoto.url}
                className="max-h-full max-w-full object-contain"
                referrerPolicy="no-referrer"
              />
              
              {/* Desktop Back Button */}
              <button 
                onClick={() => setSelectedPhoto(null)}
                className="hidden md:flex absolute top-8 left-8 w-14 h-14 bg-white/10 hover:bg-white/20 backdrop-blur-md rounded-full items-center justify-center transition-all text-white border border-white/20"
              >
                <ChevronLeft size={32} />
              </button>

              <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex items-center gap-4 opacity-0 group-hover:opacity-100 transition-opacity">
                <button 
                  onClick={() => toggleFavorite(selectedPhoto.id)}
                  className={`w-14 h-14 rounded-full flex items-center justify-center backdrop-blur-md transition-all border ${
                    selectedPhoto.isFavorite 
                    ? "bg-red-500 border-red-400 text-white" 
                    : "bg-white/10 border-white/20 text-white hover:bg-white/20"
                  }`}
                >
                  <Heart size={28} fill={selectedPhoto.isFavorite ? "currentColor" : "none"} />
                </button>
                <button 
                  onClick={() => deletePhoto(selectedPhoto.id)}
                  className="w-14 h-14 rounded-full bg-white/10 border border-white/20 text-white hover:bg-red-500/80 hover:border-red-400/80 backdrop-blur-md flex items-center justify-center transition-all"
                >
                  <Trash2 size={24} />
                </button>
              </div>
            </div>

            {/* Sidebar Details */}
            <div className="w-full md:w-[400px] lg:w-[480px] bg-white p-8 md:p-12 overflow-y-auto flex flex-col">
              <div className="flex-1">
                <div className="flex items-center justify-between mb-8">
                  <div className="flex items-center gap-2 text-[#5A5A40] font-bold">
                    <Clock size={20} />
                    <span className="text-lg">{selectedPhoto.date}</span>
                  </div>
                  <button 
                    onClick={() => setSelectedPhoto(null)}
                    className="hidden md:flex text-[#5A5A40]/40 hover:text-[#5A5A40] transition-colors"
                  >
                    <X size={32} />
                  </button>
                </div>

                <div className="mb-10">
                  <div className="inline-flex items-center gap-2 text-xs font-bold tracking-widest text-[#5A5A40]/40 uppercase mb-4">
                    <Sparkles size={14} />
                    AI가 들려주는 사진 이야기
                  </div>
                  <h2 className="text-3xl font-bold leading-tight text-[#2d2d24]">
                    {selectedPhoto.description}
                  </h2>
                </div>

                <div className="space-y-6">
                  <div>
                    <h4 className="text-sm font-bold text-[#5A5A40]/40 uppercase tracking-widest mb-3">태그</h4>
                    <div className="flex flex-wrap gap-2">
                      {selectedPhoto.tags.map(tag => (
                        <span key={tag} className="bg-[#f5f5f0] text-[#5A5A40] px-4 py-2 rounded-xl font-bold border border-[#5A5A40]/10">
                          #{tag}
                        </span>
                      ))}
                    </div>
                  </div>
                  
                  <div className="pt-8 border-t border-[#5A5A40]/10">
                    <p className="text-[#5A5A40]/70 text-lg leading-relaxed italic">
                      "소중한 기억은 시간이 지나도 우리 곁에 머뭅니다. 오늘 이 사진 한 장으로 더 행복한 하루 되시길 바랍니다."
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-12 flex gap-4 md:hidden">
                <button 
                  onClick={() => toggleFavorite(selectedPhoto.id)}
                  className={`flex-1 py-4 rounded-2xl font-bold flex items-center justify-center gap-2 border ${
                    selectedPhoto.isFavorite 
                    ? "bg-red-50 border-red-200 text-red-500" 
                    : "bg-[#f5f5f0] border-[#5A5A40]/10 text-[#5A5A40]"
                  }`}
                >
                  <Heart size={20} fill={selectedPhoto.isFavorite ? "currentColor" : "none"} />
                  {selectedPhoto.isFavorite ? "즐겨찾기 됨" : "즐겨찾기"}
                </button>
                <button 
                  onClick={() => deletePhoto(selectedPhoto.id)}
                  className="px-6 py-4 rounded-2xl bg-red-50 text-red-500 border border-red-100 font-bold flex items-center justify-center transition-colors active:bg-red-100"
                >
                  <Trash2 size={20} />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Analyzing Loader */}
      {isAnalyzing && (
        <div className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm flex items-center justify-center p-6 text-center">
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white rounded-[40px] p-12 max-w-md shadow-2xl"
          >
            <motion.div 
              animate={{ rotate: 360 }}
              transition={{ repeat: Infinity, duration: 2, ease: "linear" }}
              className="w-24 h-24 border-8 border-[#5A5A40]/10 border-t-[#5A5A40] rounded-full mx-auto mb-8"
            />
            <h2 className="text-3xl font-bold mb-4">사진을 읽고 있어요...</h2>
            <p className="text-xl text-[#5A5A40]/70 leading-relaxed">
              소중한 추억을 예쁜 말로 정리하고 있습니다.<br/>잠시만 기다려주세요.
            </p>
          </motion.div>
        </div>
      )}

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
        
        body {
          font-family: 'Inter', system-ui, -apple-system, sans-serif;
          -webkit-font-smoothing: antialiased;
        }

        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
        .scrollbar-hide {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>
    </div>
  );
}
