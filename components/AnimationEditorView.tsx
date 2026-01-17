
import React, { useState, useRef, useEffect } from 'react';
import { generateAnimationCode } from '../services/geminiService';

const AnimationEditorView: React.FC = () => {
  const [prompt, setPrompt] = useState('');
  const [code, setCode] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'preview' | 'code'>('preview');
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const previewContainerRef = useRef<HTMLDivElement>(null);

  const handleGenerate = async () => {
    if (!prompt.trim() || isLoading) return;
    setIsLoading(true);
    try {
      const generatedCode = await generateAnimationCode(prompt, code || undefined);
      if (generatedCode) {
        setCode(generatedCode);
        setPrompt(''); 
        setActiveTab('preview'); 
      }
    } catch (err) {
      console.error(err);
      alert("فشل في توليد الأنيميشن. حاول وصفاً مختلفاً.");
    } finally {
      setIsLoading(false);
    }
  };

  const toggleFullScreen = () => {
    if (previewContainerRef.current) {
      if (!document.fullscreenElement) {
        previewContainerRef.current.requestFullscreen();
      } else {
        document.exitFullscreen();
      }
    }
  };

  useEffect(() => {
    const timeout = setTimeout(() => {
      if (iframeRef.current && code) {
        const iframe = iframeRef.current;
        iframe.srcdoc = code;
      }
    }, 300); 
    return () => clearTimeout(timeout);
  }, [code]);

  return (
    <div className="h-full flex flex-col md:flex-row p-4 gap-4 bg-slate-50 dark:bg-slate-950 transition-colors overflow-y-auto md:overflow-hidden custom-scrollbar pb-24 md:pb-4">
      {/* Sidebar Controls */}
      <div className="w-full md:w-80 flex flex-col gap-4 flex-shrink-0">
        <div className="bg-white dark:bg-slate-900 p-5 rounded-[2rem] border border-slate-200 dark:border-slate-800 shadow-xl">
          <h2 className="text-xl font-bold mb-2 gemini-gradient flex items-center gap-2">
            <svg className="w-5 h-5 text-purple-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            مخرج الأنيميشن
          </h2>
          <div className="space-y-4">
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="صف الحركة المطلوبة... (مثال: نيون متوهج)"
              className="w-full p-4 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl h-32 md:h-48 resize-none focus:ring-2 focus:ring-purple-500/20 transition-all text-sm text-right text-slate-800 dark:text-slate-200"
            />
            <button
              onClick={handleGenerate}
              disabled={isLoading || !prompt.trim()}
              className="w-full py-4 bg-purple-600 text-white rounded-2xl font-bold shadow-lg shadow-purple-500/20 hover:bg-purple-700 disabled:bg-slate-300 dark:disabled:bg-slate-800 transition-all flex items-center justify-center gap-2 text-sm"
            >
              {isLoading ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : code ? 'تطوير بالذكاء' : 'إنشاء أنيميشن'}
            </button>
          </div>
        </div>
      </div>

      {/* Editor & Preview Area */}
      <div className="flex-1 flex flex-col bg-white dark:bg-slate-900 rounded-[2.5rem] border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden min-h-[550px] md:min-h-0">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex gap-6">
            <button onClick={() => setActiveTab('preview')} className={`pb-2 text-sm font-bold transition-all border-b-2 ${activeTab === 'preview' ? 'border-purple-500 text-purple-600' : 'border-transparent text-slate-400 hover:text-slate-600'}`}>المعاينة</button>
            <button onClick={() => setActiveTab('code')} className={`pb-2 text-sm font-bold transition-all border-b-2 ${activeTab === 'code' ? 'border-purple-500 text-purple-600' : 'border-transparent text-slate-400 hover:text-slate-600'}`}>الكود البرمجي</button>
          </div>
          <div className="flex items-center gap-3">
             {code && activeTab === 'preview' && (
                <button onClick={toggleFullScreen} className="p-2 bg-slate-100 dark:bg-slate-800 rounded-xl text-purple-600 hover:scale-110 transition-all" title="ملء الشاشة">
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" /></svg>
                </button>
             )}
             {code && (
                <button 
                  onClick={() => {
                    const blob = new Blob([code], { type: 'text/html' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = 'ai-animation.html';
                    a.click();
                  }}
                  className="text-[10px] bg-slate-100 dark:bg-slate-800 px-3 py-1 rounded-full font-bold text-slate-500"
                >
                  تحميل
                </button>
             )}
          </div>
        </div>

        <div className="flex-1 relative overflow-hidden flex flex-col md:flex-row">
          {/* Code Tab */}
          <div className={`flex-1 flex flex-col ${activeTab === 'code' ? 'flex' : 'hidden md:flex'} border-l border-slate-100 dark:border-slate-800 h-full`}>
             <div className="bg-slate-950 dark:bg-black p-4 flex-1 overflow-hidden flex flex-col">
                <textarea
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="الكود سيظهر هنا بعد التوليد..."
                  className="w-full flex-1 bg-transparent text-blue-400 font-mono text-xs p-4 resize-none outline-none border-none custom-scrollbar leading-relaxed"
                  dir="ltr"
                  spellCheck={false}
                />
             </div>
          </div>

          {/* Preview Tab */}
          <div ref={previewContainerRef} className={`flex-1 relative bg-slate-50 dark:bg-slate-950 ${activeTab === 'preview' ? 'flex' : 'hidden md:flex'} h-full`}>
            {code ? (
              <iframe ref={iframeRef} title="Animation Preview" className="w-full h-full border-none bg-white dark:bg-slate-900" sandbox="allow-scripts" />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center text-slate-400/20 p-10">
                <svg className="w-32 h-32 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={0.5} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                <p className="text-xl font-bold text-center">بانتظار بناء العالم الرقمي</p>
                <p className="text-xs mt-2 text-center opacity-50">اكتب وصفاً في اليمين وابدأ الإبداع</p>
              </div>
            )}
          </div>
        </div>
        <style>{`
          div:fullscreen { background: white !important; }
          .dark div:fullscreen { background: #0f172a !important; }
        `}</style>
      </div>
    </div>
  );
};

export default AnimationEditorView;
