
import React, { useState, useRef } from 'react';
import { generateVideo } from '../services/geminiService';

const VideoGenView: React.FC = () => {
  const [prompt, setPrompt] = useState('');
  const [startImage, setStartImage] = useState<string | null>(null);
  const [endImage, setEndImage] = useState<string | null>(null);
  const [aspectRatio, setAspectRatio] = useState<"16:9" | "9:16">("16:9");
  const [result, setResult] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");

  const startInputRef = useRef<HTMLInputElement>(null);
  const endInputRef = useRef<HTMLInputElement>(null);
  const videoContainerRef = useRef<HTMLDivElement>(null);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>, setFn: (val: string | null) => void) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (ev) => setFn(ev.target?.result as string);
      reader.readAsDataURL(file);
    }
  };

  const toggleFullScreen = () => {
    if (videoContainerRef.current) {
      if (!document.fullscreenElement) {
        videoContainerRef.current.requestFullscreen();
      } else {
        document.exitFullscreen();
      }
    }
  };

  const handleGenerate = async () => {
    if ((!prompt.trim() && !startImage && !endImage) || isGenerating) return;

    if (typeof (window as any).aistudio !== 'undefined') {
      const hasKey = await (window as any).aistudio.hasSelectedApiKey();
      if (!hasKey) {
        await (window as any).aistudio.openSelectKey();
      }
    }

    setIsGenerating(true);
    setStatusMessage("Initializing Veo Neural Engine...");
    
    const messages = [
      "Analyzing spatial anchors...",
      "Mapping transition vectors...",
      "Synthesizing motion between frames...",
      "Finalizing lighting and atmosphere...",
      "Exporting cinematic MP4..."
    ];
    let msgIdx = 0;
    const interval = setInterval(() => {
      setStatusMessage(messages[msgIdx % messages.length]);
      msgIdx++;
    }, 12000);

    try {
      const url = await generateVideo(prompt, startImage || undefined, endImage || undefined, aspectRatio);
      if (url) {
        setResult(url);
      }
    } catch (err: any) {
      console.error(err);
      alert(`فشل توليد الفيديو: ${err.message}`);
    } finally {
      setIsGenerating(false);
      clearInterval(interval);
      setStatusMessage("");
    }
  };

  return (
    <div className="h-full flex flex-col md:flex-row p-6 gap-6 overflow-y-auto custom-scrollbar bg-slate-50 dark:bg-slate-950 transition-colors duration-500">
      <div className="w-full md:w-96 flex-shrink-0 space-y-6">
        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm transition-colors">
          <h2 className="text-xl font-bold mb-4 flex items-center gap-2 gemini-gradient">
            <svg className="w-6 h-6 text-purple-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 4v16M17 4v16M3 8h4m10 0h4M3 12h18M3 16h4m10 0h4M4 20h16a1 1 0 001-1V5a1 1 0 00-1-1H4a1 1 0 00-1-1v14a1 1 0 001 1z" />
            </svg>
            Veo Studio
          </h2>
          <div className="space-y-6 text-right">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 mb-2 uppercase tracking-widest">إطار البداية</label>
                <div onClick={() => startInputRef.current?.click()} className={`h-32 border-2 border-dashed rounded-2xl cursor-pointer flex flex-col items-center justify-center transition-all overflow-hidden ${startImage ? 'border-purple-300 bg-purple-50 dark:bg-purple-900/10' : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'}`}>
                  <input ref={startInputRef} type="file" accept="image/*" onChange={(e) => handleImageUpload(e, setStartImage)} className="hidden" />
                  {startImage ? <img src={startImage} className="h-full w-full object-cover" alt="start" /> : <svg className="w-6 h-6 text-slate-300 dark:text-slate-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path d="M12 4v16m8-8H4" /></svg>}
                </div>
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 mb-2 uppercase tracking-widest">إطار النهاية</label>
                <div onClick={() => endInputRef.current?.click()} className={`h-32 border-2 border-dashed rounded-2xl cursor-pointer flex flex-col items-center justify-center transition-all overflow-hidden ${endImage ? 'border-purple-300 bg-purple-50 dark:bg-purple-900/10' : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'}`}>
                  <input ref={endInputRef} type="file" accept="image/*" onChange={(e) => handleImageUpload(e, setEndImage)} className="hidden" />
                  {endImage ? <img src={endImage} className="h-full w-full object-cover" alt="end" /> : <svg className="w-6 h-6 text-slate-300 dark:text-slate-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path d="M12 4v16m8-8H4" /></svg>}
                </div>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-500 dark:text-slate-400 mb-2">وصف الحركة</label>
              <textarea 
                value={prompt} 
                onChange={(e) => setPrompt(e.target.value)} 
                placeholder="صف الانتقال أو الحركة المطلوبة..." 
                className="w-full p-4 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl h-24 resize-none focus:ring-2 focus:ring-purple-500/20 text-sm dark:text-white" 
              />
            </div>
            <div className="flex gap-4">
               <button 
                 onClick={() => setAspectRatio("16:9")} 
                 className={`flex-1 py-2 rounded-xl text-[10px] font-bold border transition-all ${aspectRatio === "16:9" ? "bg-purple-600 text-white border-purple-500" : "bg-white dark:bg-slate-800 text-slate-400 border-slate-200 dark:border-slate-700"}`}>16:9 (أفقي)</button>
               <button 
                 onClick={() => setAspectRatio("9:16")} 
                 className={`flex-1 py-2 rounded-xl text-[10px] font-bold border transition-all ${aspectRatio === "9:16" ? "bg-purple-600 text-white border-purple-500" : "bg-white dark:bg-slate-800 text-slate-400 border-slate-200 dark:border-slate-700"}`}>9:16 (عمودي)</button>
            </div>
            <button onClick={handleGenerate} disabled={isGenerating || (!prompt.trim() && !startImage && !endImage)} className="w-full py-4 bg-purple-600 text-white rounded-2xl font-bold shadow-xl shadow-purple-500/20 hover:bg-purple-700 disabled:bg-slate-300 dark:disabled:bg-slate-800 transition-all flex items-center justify-center gap-2">
              {isGenerating ? "جاري معالجة الفيلم العصبي..." : 'توليد الفيديو'}
            </button>
          </div>
        </div>
      </div>
      <div 
        ref={videoContainerRef}
        className="flex-1 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col min-h-[500px] shadow-sm transition-colors relative group"
      >
        <div className="flex-1 flex items-center justify-center p-8 bg-slate-50 dark:bg-slate-950/50 relative">
          {isGenerating ? (
            <div className="text-center space-y-4">
              <div className="w-12 h-12 border-4 border-purple-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
              <div className="italic text-slate-500 dark:text-slate-400 font-medium">{statusMessage}</div>
            </div>
          ) : result ? (
            <>
              <video src={result} controls autoPlay loop className="max-w-full max-h-[85%] rounded-2xl shadow-2xl ring-8 ring-white dark:ring-slate-800" />
              <button 
                onClick={toggleFullScreen}
                className="absolute top-6 left-6 p-3 bg-white/80 dark:bg-slate-800/80 backdrop-blur-md rounded-2xl shadow-xl opacity-0 group-hover:opacity-100 transition-all hover:scale-110 active:scale-90"
                title="ملء الشاشة"
              >
                <svg className="w-6 h-6 text-purple-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" /></svg>
              </button>
            </>
          ) : (
            <div className="text-slate-400 dark:text-slate-600 font-bold text-lg">جاهز للإنتاج السينمائي</div>
          )}
        </div>
        <style>{`
          :fullscreen { background: #020617 !important; display: flex; align-items: center; justify-center; }
          :-webkit-full-screen { background: #020617 !important; display: flex; align-items: center; justify-center; }
        `}</style>
      </div>
    </div>
  );
};

export default VideoGenView;
