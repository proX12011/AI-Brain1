
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { ViewMode, HistoryItem } from './types';
import Sidebar from './components/Sidebar';
import ChatView from './components/ChatView';
import LiveAudioView from './components/LiveAudioView';
import SvgGenView from './components/SvgGenView';
import ImageGenView from './components/ImageGenView';
import AnimationEditorView from './components/AnimationEditorView';
import { translations, Language } from './translations';

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<ViewMode>(ViewMode.CHAT);
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [isLangMenuOpen, setIsLangMenuOpen] = useState(false);
  const langMenuRef = useRef<HTMLDivElement>(null);
  
  const [lang, setLang] = useState<Language>(() => {
    return (localStorage.getItem('ai_brain_lang') as Language) || 'ar';
  });

  const t = translations[lang];

  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const saved = localStorage.getItem('ai_brain_theme');
    return (saved as 'dark' | 'light') || 'dark';
  });

  useEffect(() => {
    const saved = localStorage.getItem('ai_brain_history');
    if (saved) setHistory(JSON.parse(saved));

    const handleFsChange = () => setIsFullScreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', handleFsChange);
    
    const handleClickOutside = (event: MouseEvent) => {
      if (langMenuRef.current && !langMenuRef.current.contains(event.target as Node)) {
        setIsLangMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);

    return () => {
      document.removeEventListener('fullscreenchange', handleFsChange);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  useEffect(() => {
    const root = window.document.documentElement;
    root.setAttribute('dir', t.dir);
    root.setAttribute('lang', lang);
    localStorage.setItem('ai_brain_lang', lang);
  }, [lang, t.dir]);

  useEffect(() => {
    const root = window.document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('ai_brain_theme', theme);
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme(prev => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const changeLang = (l: Language) => {
    setLang(l);
    setIsLangMenuOpen(false);
  };

  const toggleFullScreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(err => {
        console.error(`Error FS: ${err.message}`);
      });
    } else {
      document.exitFullscreen();
    }
  };

  const addToHistory = useCallback((title: string, type: ViewMode) => {
    if (type !== ViewMode.CHAT) return;
    const id = activeChatId || Date.now().toString();
    const newItem: HistoryItem = {
      id,
      title: title.length > 40 ? title.substring(0, 40) + '...' : title,
      type,
      lastUpdate: Date.now()
    };
    setHistory(prev => {
      const filtered = prev.filter(item => item.id !== id);
      const newHistory = [newItem, ...filtered].slice(0, 15);
      localStorage.setItem('ai_brain_history', JSON.stringify(newHistory));
      return newHistory;
    });
    if (!activeChatId) setActiveChatId(id);
  }, [activeChatId]);

  const deleteHistoryItem = useCallback((id: string) => {
    const newHistory = history.filter(item => item.id !== id);
    setHistory(newHistory);
    localStorage.setItem('ai_brain_history', JSON.stringify(newHistory));
    if (activeChatId === id) setActiveChatId(null);
  }, [history, activeChatId]);

  const handleNewSession = useCallback(() => {
    setActiveChatId(null);
    setCurrentView(ViewMode.CHAT);
    setIsSidebarOpen(false);
  }, []);

  const renderView = () => {
    const viewKey = activeChatId || `view-${currentView}`;
    const props = { lang, t };
    let ViewComponent;
    switch (currentView) {
      case ViewMode.CHAT: ViewComponent = <ChatView key={viewKey} onResponseGenerated={(q) => addToHistory(q, ViewMode.CHAT)} {...props} />; break;
      case ViewMode.LIVE: ViewComponent = <LiveAudioView key={viewKey} {...props} />; break;
      case ViewMode.IMAGE_GEN: ViewComponent = <ImageGenView key={viewKey} {...props} />; break;
      case ViewMode.ANIMATION_EDITOR: ViewComponent = <AnimationEditorView key={viewKey} {...props} />; break;
      case ViewMode.SVG_GEN: ViewComponent = <SvgGenView key={viewKey} {...props} />; break;
      case ViewMode.IMAGE_EDIT: ViewComponent = <ChatView key={viewKey} onResponseGenerated={(q) => addToHistory(q, ViewMode.CHAT)} {...props} />; break;
      default: ViewComponent = <ChatView key={viewKey} onResponseGenerated={(q) => addToHistory(q, ViewMode.CHAT)} {...props} />;
    }
    return <div className="view-enter h-full">{ViewComponent}</div>;
  };

  const langOptions = [
    { code: 'ar' as Language, label: 'العربية', flag: '🇸🇦' },
    { code: 'en' as Language, label: 'English', flag: '🇺🇸' },
    { code: 'it' as Language, label: 'Italiano', flag: '🇮🇹' },
  ];

  return (
    <div className="flex flex-col h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-200 overflow-hidden font-sans transition-colors duration-500">
      
      <Sidebar 
        isOpen={isSidebarOpen} toggle={() => setIsSidebarOpen(!isSidebarOpen)} currentView={currentView} setView={setCurrentView}
        activeChatId={activeChatId} history={history} theme={theme} onToggleTheme={toggleTheme}
        onSelectItem={(item) => { setCurrentView(item.type); setActiveChatId(item.id); setIsSidebarOpen(false); }} 
        onDeleteItem={deleteHistoryItem} onClearAll={() => { setHistory([]); localStorage.removeItem('ai_brain_history'); }} 
        onNewSession={handleNewSession} lang={lang} t={t}
      />

      <header className="flex items-center justify-between px-6 py-4 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 z-30">
        <div className="flex items-center gap-4">
          <button onClick={() => setIsSidebarOpen(true)} className="p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-all">
             <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" /></svg>
          </button>
          <span className="font-extrabold text-xl gemini-gradient tracking-tight">{t.appName}</span>
        </div>
        
        <div className="flex items-center gap-3 relative">
          <div ref={langMenuRef} className="relative">
            <button 
              onClick={() => setIsLangMenuOpen(!isLangMenuOpen)}
              className="px-3 py-2 bg-slate-100 dark:bg-slate-800 rounded-xl text-[11px] font-black text-blue-600 dark:text-blue-400 hover:bg-blue-600 hover:text-white transition-all shadow-sm flex items-center gap-2"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5h12M9 3v2m1.048 9.5A18.022 18.022 0 016.412 9m6.088 9h7M11 21l5-10 5 10M12.751 5C11.783 10.77 8.07 15.61 3 18.129" /></svg>
              {lang.toUpperCase()}
            </button>
            
            {isLangMenuOpen && (
              <div className={`absolute top-full mt-2 w-48 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-200 ${t.dir === 'rtl' ? 'right-0' : 'left-0'}`}>
                {langOptions.map((opt) => (
                  <button
                    key={opt.code}
                    onClick={() => changeLang(opt.code)}
                    className={`w-full flex items-center justify-between px-4 py-3 text-sm transition-all hover:bg-slate-50 dark:hover:bg-slate-800 ${lang === opt.code ? 'text-blue-600 font-bold bg-blue-50/50 dark:bg-blue-900/20' : 'text-slate-600 dark:text-slate-400'}`}
                  >
                    <span>{opt.flag} {opt.label}</span>
                    {lang === opt.code && <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>}
                  </button>
                ))}
              </div>
            )}
          </div>

          <button onClick={toggleFullScreen} className="p-2.5 bg-slate-100 dark:bg-slate-800 rounded-xl text-slate-600 dark:text-slate-400 hover:bg-blue-600 hover:text-white transition-all shadow-sm">
            {isFullScreen ? (
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 9L4 4m0 0l3 8m-3-8l8 3m5 5l5 5m0 0l-3-8m3 8l-8-3" /></svg>
            ) : (
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" /></svg>
            )}
          </button>
          
          <button onClick={toggleTheme} className="p-2.5 bg-slate-100 dark:bg-slate-800 rounded-xl text-slate-600 dark:text-slate-400 hover:bg-blue-600 hover:text-white transition-all shadow-sm">
            {theme === 'dark' ? '☀️' : '🌙'}
          </button>
        </div>
      </header>

      <main className="flex-1 overflow-hidden relative">
        {renderView()}
      </main>
    </div>
  );
};

export default App;
