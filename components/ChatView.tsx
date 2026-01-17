
import React, { useState, useRef, useEffect } from 'react';
import { generateChatResponse, generateSpeech, decode, decodeAudioData } from '../services/geminiService';
import { ChatMessage } from '../types';

interface ChatViewProps {
  onResponseGenerated: (query: string) => void;
  lang: string;
  t: any;
}

const ChatView: React.FC<ChatViewProps> = ({ onResponseGenerated, lang, t }) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  
  const scrollRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);

  // الاقتراحات مع الأيقونات
  const suggestions = [
    { text: lang === 'ar' ? "برمج لي واجهة ذكية" : "Code a smart UI", icon: '💻' },
    { text: lang === 'ar' ? "لخص أهم أخبار اليوم" : "Summarize today's news", icon: '📰' },
    { text: lang === 'ar' ? "تخيل قصة خيالية" : "Imagine a sci-fi story", icon: '🚀' },
    { text: lang === 'ar' ? "حل مسألة رياضية" : "Solve a math problem", icon: '🔢' }
  ];

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
    }
  }, [messages, isLoading]);

  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.lang = lang === 'ar' ? 'ar-SA' : lang === 'it' ? 'it-IT' : 'en-US'; 
      recognitionRef.current.onresult = (e: any) => setInput(prev => prev + ' ' + e.results[0][0].transcript);
      recognitionRef.current.onend = () => setIsListening(false);
    }
  }, [lang]);

  const copyText = (text: string) => {
    navigator.clipboard.writeText(text);
  };

  const playResponse = async (text: string, id: string) => {
    if (playingId === id) return;
    setPlayingId(id);
    try {
      if (!audioCtxRef.current) audioCtxRef.current = new AudioContext({ sampleRate: 24000 });
      const base64 = await generateSpeech(text);
      const buffer = await decodeAudioData(decode(base64), audioCtxRef.current, 24000, 1);
      const source = audioCtxRef.current.createBufferSource();
      source.buffer = buffer;
      source.connect(audioCtxRef.current.destination);
      source.onended = () => setPlayingId(null);
      source.start();
    } catch { setPlayingId(null); }
  };

  const handleSubmit = async (e?: React.FormEvent, customInput?: string) => {
    if (e) e.preventDefault();
    const finalInput = customInput || input;
    if ((!finalInput.trim() && !selectedImage) || isLoading) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      text: finalInput,
      imageUrl: selectedImage || undefined,
      timestamp: Date.now()
    };

    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setSelectedImage(null);
    setIsLoading(true);

    try {
      const history = messages.map(m => ({ role: m.role, parts: [{ text: m.text }] }));
      const { text, sources } = await generateChatResponse(finalInput || "Task", history, selectedImage || undefined, lang);
      setMessages(prev => [...prev, { id: Date.now().toString(), role: 'model', text, sources, timestamp: Date.now() }]);
      onResponseGenerated(finalInput || "Neural Task");
    } catch (err: any) {
      setMessages(prev => [...prev, { id: 'err', role: 'model', text: `خطأ في الاتصال: ${err.message}`, timestamp: Date.now() }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-slate-50 dark:bg-slate-950 transition-all duration-500 overflow-hidden">
      
      {/* Chat History Area */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 md:p-12 space-y-8 custom-scrollbar pb-44">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center animate-in fade-in zoom-in-95 duration-700">
            <div className="relative mb-10">
              <div className="w-24 h-24 bg-blue-600 rounded-[2.5rem] flex items-center justify-center shadow-2xl shadow-blue-500/30 transform -rotate-12">
                <svg className="w-12 h-12 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
              </div>
              <div className="absolute -bottom-2 -right-2 w-10 h-10 bg-purple-500 rounded-2xl flex items-center justify-center text-white shadow-xl rotate-12">
                <span className="text-xl">🧠</span>
              </div>
            </div>
            
            <h1 className="text-4xl font-black dark:text-white mb-4 tracking-tight">
               {t.appName} <span className="gemini-gradient">CORE</span>
            </h1>
            <p className="text-slate-500 dark:text-slate-400 max-w-md mx-auto mb-12 font-medium leading-relaxed">
              {t.placeholder}
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full max-w-3xl">
              {suggestions.map((item, idx) => (
                <div key={idx} onClick={() => handleSubmit(undefined, item.text)} className="suggestion-card flex items-center gap-4 group">
                  <div className="w-12 h-12 bg-slate-100 dark:bg-slate-800 rounded-2xl flex items-center justify-center text-2xl group-hover:scale-110 transition-transform">
                    {item.icon}
                  </div>
                  <div className="flex-1">
                    <p className={`text-sm font-bold text-slate-700 dark:text-slate-200 ${t.dir === 'rtl' ? 'text-right' : 'text-left'}`}>{item.text}</p>
                    <p className={`text-[10px] text-slate-400 mt-1 uppercase tracking-widest ${t.dir === 'rtl' ? 'text-right' : 'text-left'}`}>Quick Prompt</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg) => (
            <div key={msg.id} className={`flex w-full ${msg.role === 'user' ? (t.dir === 'rtl' ? 'justify-start' : 'justify-end') : (t.dir === 'rtl' ? 'justify-end' : 'justify-start')} message-appear`}>
              <div className={`msg-container ${msg.role === 'user' ? 'msg-user' : 'msg-model'}`}>
                {msg.imageUrl && (
                  <div className="mb-4 rounded-2xl overflow-hidden border-2 border-white/20 shadow-lg">
                    <img src={msg.imageUrl} className="w-full max-h-80 object-cover" alt="attachment" />
                  </div>
                )}
                
                <div className="prose dark:prose-invert max-w-none">
                  <p className="text-sm md:text-base leading-relaxed whitespace-pre-wrap font-medium">
                    {msg.text}
                  </p>
                </div>

                {/* Message Meta & Actions */}
                <div className={`mt-4 pt-3 flex items-center justify-between border-t ${msg.role === 'user' ? 'border-white/10' : 'border-slate-100 dark:border-slate-800'}`}>
                  <div className="flex gap-1">
                    {msg.role === 'model' && (
                      <>
                        <button onClick={() => playResponse(msg.text, msg.id)} className={`p-2 rounded-xl transition-all ${playingId === msg.id ? 'bg-blue-100 dark:bg-blue-900/40 text-blue-600 animate-pulse' : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400'}`}>
                           {playingId === msg.id ? '🔊' : '🔈'}
                        </button>
                        <button onClick={() => copyText(msg.text)} className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400" title="نسخ">
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3" /></svg>
                        </button>
                      </>
                    )}
                  </div>
                  <span className={`text-[8px] font-black uppercase tracking-widest ${msg.role === 'user' ? 'text-white/60' : 'text-slate-400'}`}>
                    {msg.role === 'user' ? 'SENT' : 'BRAIN1_RESPONSE'}
                  </span>
                </div>

                {msg.sources && msg.sources.length > 0 && (
                   <div className="mt-4 flex flex-wrap gap-2">
                     {msg.sources.map((s, i) => (
                       <a key={i} href={s.web?.uri} target="_blank" className="flex items-center gap-2 px-3 py-1.5 bg-blue-500/10 text-blue-600 dark:text-blue-400 text-[10px] font-bold rounded-xl border border-blue-500/10 hover:bg-blue-500/20 transition-all">
                         <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" /></svg>
                         {s.web?.title?.substring(0, 20) || 'Source'}
                       </a>
                     ))}
                   </div>
                )}
              </div>
            </div>
          ))
        )}

        {isLoading && (
          <div className="flex justify-end message-appear">
            <div className="msg-model p-6 flex items-center gap-2">
              <div className="w-2 h-2 bg-blue-600 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
              <div className="w-2 h-2 bg-blue-600 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
              <div className="w-2 h-2 bg-blue-600 rounded-full animate-bounce"></div>
            </div>
          </div>
        )}
      </div>

      {/* Futuristic Floating Input */}
      <div className="absolute bottom-0 left-0 right-0 p-6 md:p-10 bg-gradient-to-t from-slate-50 dark:from-slate-950 via-slate-50/90 dark:via-slate-950/90 to-transparent">
        <div className="max-w-4xl mx-auto relative">
          
          {selectedImage && (
            <div className="absolute bottom-full mb-6 left-0 animate-in slide-in-from-bottom-4 duration-300">
               <div className="relative group">
                 <img src={selectedImage} className="w-24 h-24 object-cover rounded-3xl border-4 border-white dark:border-slate-800 shadow-2xl" />
                 <button onClick={() => setSelectedImage(null)} className="absolute -top-3 -right-3 w-8 h-8 bg-red-500 text-white rounded-full flex items-center justify-center shadow-lg hover:scale-110 transition-all">
                   <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M6 18L18 6M6 6l12 12" /></svg>
                 </button>
               </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="glass-panel p-3 rounded-[2.5rem] flex items-end gap-3 transition-all focus-within:ring-4 focus-within:ring-blue-500/10 group shadow-2xl">
             <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={(e) => {
               const file = e.target.files?.[0];
               if (file) {
                 const reader = new FileReader();
                 reader.onload = (ev) => setSelectedImage(ev.target?.result as string);
                 reader.readAsDataURL(file);
               }
             }} />
             
             <button type="button" onClick={() => fileInputRef.current?.click()} className="icon-btn icon-btn-ghost" title="إرفاق">
               <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
             </button>

             <textarea
               value={input}
               onChange={(e) => setInput(e.target.value)}
               onKeyDown={(e) => { if(e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSubmit(); } }}
               placeholder={t.placeholder}
               className={`flex-1 bg-transparent border-none focus:ring-0 py-4 px-2 resize-none text-sm md:text-base max-h-40 font-bold dark:text-white placeholder-slate-400 ${t.dir === 'rtl' ? 'text-right' : 'text-left'}`}
               rows={1}
             />

             <div className="flex items-center gap-2 mb-1">
                <button type="button" onClick={() => { if(!isListening) { recognitionRef.current?.start(); setIsListening(true); } }} className={`icon-btn ${isListening ? 'bg-red-500 text-white animate-pulse' : 'icon-btn-ghost'}`}>
                   <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" /></svg>
                </button>
                <button type="submit" disabled={isLoading || (!input.trim() && !selectedImage)} className="icon-btn icon-btn-primary">
                   <svg className={`w-6 h-6 ${t.dir === 'rtl' ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 12h14M12 5l7 7-7 7" /></svg>
                </button>
             </div>
          </form>
          <div className="mt-4 flex justify-center items-center gap-4">
             <div className="flex -space-x-2">
                <div className="w-6 h-6 rounded-full border-2 border-white dark:border-slate-900 bg-blue-500 flex items-center justify-center text-[8px] font-bold text-white">AI</div>
                <div className="w-6 h-6 rounded-full border-2 border-white dark:border-slate-900 bg-purple-500 flex items-center justify-center text-[8px] font-bold text-white">VEO</div>
                <div className="w-6 h-6 rounded-full border-2 border-white dark:border-slate-900 bg-green-500 flex items-center justify-center text-[8px] font-bold text-white">G3</div>
             </div>
             <p className="text-[9px] text-slate-400 font-black uppercase tracking-[0.2em]">Neural Processing Optimized for {lang.toUpperCase()}</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ChatView;
