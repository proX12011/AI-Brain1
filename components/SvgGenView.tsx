
import React, { useState, useRef, useEffect } from 'react';
import { generateSvgArt } from '../services/geminiService';

interface SvgGenViewProps {
  lang: string;
  t: any;
}

const SvgGenView: React.FC<SvgGenViewProps> = ({ lang, t }) => {
  const [prompt, setPrompt] = useState('');
  const [svgCode, setSvgCode] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [showCode, setShowCode] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [scrollPercent, setScrollPercent] = useState(0);
  const [isCanvasFs, setIsCanvasFs] = useState(false);
  
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasWrapperRef = useRef<HTMLDivElement>(null);

  const handleGenerate = async () => {
    if (!prompt.trim() || isLoading) return;
    setIsLoading(true);
    setSvgCode(null);
    setZoom(1);
    setScrollPercent(0);
    try {
      const code = await generateSvgArt(prompt, lang);
      if (code) {
        setSvgCode(code);
      } else {
        alert("لم يتمكن الموديل من توليد كود SVG صالح. حاول وصفاً أبسط.");
      }
    } catch (err: any) {
      console.error(err);
      alert(`فشل في رسم الصورة برمجياً: ${err.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const adjustZoom = (delta: number) => {
    setZoom(prev => Math.min(Math.max(0.1, prev + delta), 5));
  };

  const handleContainerScroll = () => {
    if (containerRef.current) {
      const { scrollTop, scrollHeight, clientHeight } = containerRef.current;
      const maxScroll = scrollHeight - clientHeight;
      if (maxScroll > 0) {
        setScrollPercent((scrollTop / maxScroll) * 100);
      } else {
        setScrollPercent(0);
      }
    }
  };

  const handleSliderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    setScrollPercent(val);
    if (containerRef.current) {
      const { scrollHeight, clientHeight } = containerRef.current;
      containerRef.current.scrollTop = (val / 100) * (scrollHeight - clientHeight);
    }
  };

  const toggleCanvasFullScreen = () => {
    if (!canvasWrapperRef.current) return;
    if (!document.fullscreenElement) {
      canvasWrapperRef.current.requestFullscreen().catch(err => {
        alert(`خطأ: ${err.message}`);
      });
      setIsCanvasFs(true);
    } else {
      document.exitFullscreen();
      setIsCanvasFs(false);
    }
  };

  useEffect(() => {
    const handleFs = () => setIsCanvasFs(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', handleFs);
    return () => document.removeEventListener('fullscreenchange', handleFs);
  }, []);

  useEffect(() => {
    handleContainerScroll();
  }, [zoom, svgCode, isLoading]);

  return (
    <div className="h-full flex flex-col p-4 md:p-8 overflow-hidden bg-slate-50 dark:bg-slate-950 transition-all duration-500">
      <div className="max-w-6xl mx-auto w-full flex flex-col h-full gap-4 md:gap-8">
        
        {/* Input Control Area */}
        <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-2xl p-6 md:p-8 rounded-[3rem] border border-slate-200 dark:border-slate-800 shadow-2xl z-20 transition-all">
          <div className={`flex items-center gap-4 mb-6 ${t.dir === 'rtl' ? 'flex-row' : 'flex-row-reverse'}`}>
            <div className="w-14 h-14 bg-blue-600 rounded-[1.5rem] flex items-center justify-center text-white shadow-xl shadow-blue-500/30">
              <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
            </div>
            <div className={t.dir === 'rtl' ? 'text-right' : 'text-left'}>
              <h2 className="text-2xl md:text-4xl font-black gemini-gradient tracking-tight">{t.appName}</h2>
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-[0.4em]">{t.svgGen}</p>
            </div>
          </div>
          
          <div className="flex flex-col md:flex-row gap-4">
            <input 
              type="text" 
              value={prompt} 
              onChange={(e) => setPrompt(e.target.value)} 
              onKeyDown={(e) => e.key === 'Enter' && handleGenerate()} 
              placeholder={t.svgPlaceholder} 
              className={`flex-1 px-8 py-5 bg-slate-100 dark:bg-slate-800/50 border-none rounded-[2rem] dark:text-white outline-none focus:ring-4 focus:ring-blue-500/10 transition-all text-lg ${t.dir === 'rtl' ? 'text-right' : 'text-left'}`} 
            />
            <button 
              onClick={handleGenerate} 
              disabled={isLoading || !prompt.trim()} 
              className="px-10 md:px-16 py-5 bg-blue-600 text-white font-black rounded-[2rem] shadow-2xl shadow-blue-500/20 hover:bg-blue-700 disabled:bg-slate-300 dark:disabled:bg-slate-800 flex items-center justify-center gap-3 transition-all active:scale-95"
            >
              {isLoading ? (
                <div className="w-7 h-7 border-4 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <>
                  <span>{t.generate}</span>
                  <svg className={`w-6 h-6 ${t.dir === 'rtl' ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                </>
              )}
            </button>
          </div>
        </div>
        
        {/* Main Neural Canvas Area */}
        <div ref={canvasWrapperRef} className="flex-1 bg-white dark:bg-slate-900 rounded-[3.5rem] border border-slate-200 dark:border-slate-800 flex flex-row items-stretch justify-center relative overflow-hidden group shadow-[0_30px_100px_rgba(0,0,0,0.1)] transition-all">
          
          {isLoading ? (
            <div className="flex flex-col items-center justify-center gap-8 w-full animate-pulse">
               <div className="w-28 h-28 border-[8px] border-blue-600/10 rounded-full flex items-center justify-center">
                 <div className="w-28 h-28 border-[8px] border-blue-600 border-t-transparent rounded-full animate-spin absolute"></div>
                 <svg className="w-12 h-12 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
               </div>
               <p className="text-blue-600 font-black text-2xl tracking-widest uppercase">{t.generating}</p>
            </div>
          ) : svgCode ? (
            <>
              {/* Zoom & Screen Tools */}
              <div className={`absolute top-10 flex flex-col gap-4 z-30 opacity-0 group-hover:opacity-100 transition-all duration-500 ${t.dir === 'rtl' ? 'right-10' : 'left-10'}`}>
                <div className="flex flex-col p-3 bg-white/90 dark:bg-slate-800/90 backdrop-blur-2xl rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-700">
                  <button onClick={toggleCanvasFullScreen} className="p-4 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-all rounded-2xl mb-2" title={t.fullScreen}>
                    {isCanvasFs ? (
                      <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" /></svg>
                    ) : (
                      <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" /></svg>
                    )}
                  </button>
                  <div className="h-[1px] bg-slate-100 dark:bg-slate-700 mx-2 mb-2"></div>
                  <button onClick={() => adjustZoom(0.25)} className="p-4 text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 transition-all rounded-2xl hover:bg-slate-100 dark:hover:bg-slate-700">
                    <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" /></svg>
                  </button>
                  <button onClick={() => adjustZoom(-0.25)} className="p-4 text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 transition-all rounded-2xl hover:bg-slate-100 dark:hover:bg-slate-700">
                    <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M20 12H4" /></svg>
                  </button>
                </div>
              </div>

              {/* Viewport */}
              <div 
                ref={containerRef}
                onScroll={handleContainerScroll}
                className="flex-1 h-full overflow-y-auto overflow-x-hidden custom-scrollbar flex items-start justify-center cursor-move select-none"
              >
                <div 
                  className="transition-all duration-700 ease-out origin-top py-[15vh] px-4 md:px-32 w-full"
                  style={{ transform: `scale(${zoom})`, minWidth: '100%' }}
                >
                  <div 
                    className="svg-neural-output mx-auto"
                    dangerouslySetInnerHTML={{ __html: svgCode }} 
                  />
                </div>
              </div>

              {/* Slider Controller */}
              <div className={`w-20 md:w-28 bg-slate-50/80 dark:bg-slate-900/80 flex flex-col items-center py-16 gap-8 z-20 shadow-xl backdrop-blur-xl ${t.dir === 'rtl' ? 'border-r border-slate-100 dark:border-slate-800' : 'border-l border-slate-100 dark:border-slate-800'}`}>
                <div className="flex flex-col items-center gap-2">
                  <div className="w-3 h-3 bg-blue-500 rounded-full animate-pulse"></div>
                  <span className="text-[8px] font-black text-slate-400 uppercase tracking-tighter [writing-mode:vertical-lr] rotate-180 mb-6">{t.svgGen}</span>
                </div>
                
                <div className="relative flex-1 w-full flex justify-center">
                  <input 
                    type="range" 
                    min="0" 
                    max="100" 
                    step="0.01"
                    value={scrollPercent}
                    onChange={handleSliderChange}
                    className="vertical-neural-slider"
                  />
                </div>
              </div>
              
              {/* Actions Bar */}
              <div className="absolute bottom-12 left-1/2 -translate-x-1/2 flex gap-6 opacity-0 group-hover:opacity-100 transition-all duration-700 translate-y-8 group-hover:translate-y-0 z-40">
                <button 
                  onClick={() => setShowCode(!showCode)} 
                  className="px-10 py-5 bg-slate-950 dark:bg-slate-800 text-white text-xs font-black rounded-3xl backdrop-blur-2xl shadow-2xl hover:scale-105 transition-all"
                >
                  {showCode ? t.closeCode : t.showCode}
                </button>
                <button 
                  onClick={() => {
                    const blob = new Blob([svgCode], { type: 'image/svg+xml' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `brain-vector-${Date.now()}.svg`;
                    a.click();
                  }}
                  className="px-10 py-5 bg-blue-600 text-white text-xs font-black rounded-3xl shadow-2xl hover:scale-105 transition-all"
                >
                  {t.saveArt}
                </button>
              </div>

              {/* Code Modal */}
              {showCode && (
                <div className="absolute inset-12 bg-slate-950/98 backdrop-blur-3xl rounded-[3.5rem] p-12 overflow-hidden flex flex-col z-50 animate-in zoom-in-95 duration-500">
                   <div className="flex justify-between items-center mb-12">
                      <div>
                        <span className="text-blue-500 font-black text-3xl tracking-tighter">{t.sourceCode}</span>
                      </div>
                      <button onClick={() => setShowCode(false)} className="w-16 h-16 flex items-center justify-center bg-white/5 text-white rounded-full hover:bg-red-500 transition-all">
                        <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M6 18L18 6M6 6l12 12" /></svg>
                      </button>
                   </div>
                   <div className="flex-1 overflow-auto custom-scrollbar bg-black/40 p-10 rounded-[2.5rem] border border-white/5 shadow-inner">
                      <pre className="text-blue-400 font-mono text-sm leading-relaxed whitespace-pre-wrap break-all" dir="ltr">
                        {svgCode}
                      </pre>
                   </div>
                </div>
              )}
            </>
          ) : (
            <div className="text-center opacity-30 p-20 flex flex-col items-center justify-center w-full">
              <h3 className="text-4xl font-black mb-4 tracking-tight">{t.waitingInsp}</h3>
              <p className="text-lg max-w-lg font-bold text-slate-400 leading-relaxed text-center">{t.inspDesc}</p>
            </div>
          )}
        </div>
      </div>
      
      <style>{`
        .svg-neural-output { width: 100%; max-width: 900px; height: auto; display: block; filter: drop-shadow(0 50px 100px rgba(0,0,0,0.2)); }
        .vertical-neural-slider { -webkit-appearance: none; appearance: none; width: 8px; height: 100%; background: #e2e8f0; border-radius: 30px; -webkit-appearance: slider-vertical; cursor: ns-resize; }
        .dark .vertical-neural-slider { background: #1e293b; }
        .vertical-neural-slider::-webkit-slider-thumb { -webkit-appearance: none; width: 30px; height: 30px; background: #2563eb; cursor: ns-resize; border-radius: 10px; border: 4px solid white; box-shadow: 0 10px 20px rgba(0,0,0,0.2); }
      `}</style>
    </div>
  );
};

export default SvgGenView;
