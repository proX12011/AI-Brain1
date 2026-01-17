
import React, { useState, useRef } from 'react';
import { generateImage } from '../services/geminiService';

interface ImageGenViewProps {
  lang: string;
  t: any;
}

const ImageGenView: React.FC<ImageGenViewProps> = ({ lang, t }) => {
  const [prompt, setPrompt] = useState('');
  const [result, setResult] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const resultContainerRef = useRef<HTMLDivElement>(null);

  const handleGenerate = async () => {
    if (!prompt.trim() || isGenerating) return;
    setIsGenerating(true);
    setResult(null); 
    try {
      const url = await generateImage(prompt);
      setResult(url);
    } catch (err) {
      console.error(err);
      alert("فشل في توليد الصورة.");
    } finally {
      setIsGenerating(false);
    }
  };

  const toggleFullScreen = () => {
    if (resultContainerRef.current) {
      if (!document.fullscreenElement) {
        resultContainerRef.current.requestFullscreen();
      } else {
        document.exitFullscreen();
      }
    }
  };

  return (
    <div className="h-full flex flex-col md:flex-row p-6 gap-6 overflow-y-auto custom-scrollbar bg-slate-50 dark:bg-slate-950 transition-colors duration-500">
      <div className="w-full md:w-80 flex-shrink-0 space-y-6">
        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm transition-colors">
          <h2 className="text-xl font-bold mb-4 gemini-gradient flex items-center gap-2">
            <svg className="w-5 h-5 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
            {t.artStudio}
          </h2>
          <div className="space-y-4">
            <div>
              <label className="block text-[10px] font-bold text-slate-400 mb-2 uppercase tracking-widest">{t.artDesc}</label>
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder={t.imagePlaceholder}
                className={`w-full p-4 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl h-40 resize-none focus:ring-2 focus:ring-blue-500/20 transition-all text-sm dark:text-white ${t.dir === 'rtl' ? 'text-right' : 'text-left'}`}
              />
            </div>
            <button
              onClick={handleGenerate}
              disabled={isGenerating || !prompt.trim()}
              className="w-full py-4 bg-blue-600 text-white rounded-2xl font-bold shadow-lg shadow-blue-500/20 hover:bg-blue-700 disabled:bg-slate-300 dark:disabled:bg-slate-800 transition-all flex items-center justify-center gap-2"
            >
              {isGenerating ? t.generating : t.generate}
            </button>
          </div>
        </div>
      </div>
      <div 
        ref={resultContainerRef}
        className="flex-1 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col min-h-[400px] shadow-sm transition-colors relative group"
      >
        <div className="flex-1 flex items-center justify-center p-8 bg-slate-50 dark:bg-slate-950/50 relative">
          {isGenerating ? (
            <div className="text-center space-y-4">
              <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
              <p className="text-slate-500 dark:text-slate-400 font-medium">{t.processing}</p>
            </div>
          ) : result ? (
            <>
              <img src={result} alt="Generated" className="max-w-full max-h-full object-contain rounded-xl shadow-2xl ring-8 ring-white dark:ring-slate-800" />
              <button 
                onClick={toggleFullScreen}
                className={`absolute top-6 p-3 bg-white/80 dark:bg-slate-800/80 backdrop-blur-md rounded-2xl shadow-xl opacity-0 group-hover:opacity-100 transition-all hover:scale-110 active:scale-90 ${t.dir === 'rtl' ? 'left-6' : 'right-6'}`}
                title={t.fullScreen}
              >
                <svg className="w-6 h-6 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" /></svg>
              </button>
            </>
          ) : (
            <div className="text-center text-slate-400"><p className="text-lg font-medium">{t.ready}</p></div>
          )}
        </div>
        <style>{`
          :fullscreen { background: #020617 !important; padding: 20px; display: flex; align-items: center; justify-center; }
          :-webkit-full-screen { background: #020617 !important; padding: 20px; display: flex; align-items: center; justify-center; }
        `}</style>
      </div>
    </div>
  );
};

export default ImageGenView;
