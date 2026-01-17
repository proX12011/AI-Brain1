
import React from 'react';
import { ViewMode, HistoryItem } from '../types';

interface SidebarProps {
  isOpen: boolean;
  toggle: () => void;
  currentView: ViewMode;
  setView: (v: ViewMode) => void;
  activeChatId: string | null;
  history: HistoryItem[];
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onSelectItem: (item: HistoryItem) => void;
  onDeleteItem: (id: string) => void;
  onClearAll: () => void;
  onNewSession: () => void;
  lang: string;
  t: any;
}

const Sidebar: React.FC<SidebarProps> = ({ 
  isOpen, toggle, currentView, setView, activeChatId, history, theme, onToggleTheme, onSelectItem, onDeleteItem, onClearAll, onNewSession, lang, t
}) => {
  const menuItems = [
    { id: ViewMode.CHAT, label: t.chat, icon: 'M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z' },
    { id: ViewMode.IMAGE_GEN, label: t.imageGen, icon: 'M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z' },
    { id: ViewMode.ANIMATION_EDITOR, label: t.animation, icon: 'M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z M21 12a9 9 0 11-18 0 9 9 0 0118 0z' },
    { id: ViewMode.LIVE, label: t.live, icon: 'M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z' },
    { id: ViewMode.SVG_GEN, label: t.svgGen, icon: 'M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z' },
  ];

  const sideClass = t.dir === 'rtl' ? 'right-0 border-l' : 'left-0 border-r';
  const transClass = t.dir === 'rtl' ? (isOpen ? 'translate-x-0' : 'translate-x-full') : (isOpen ? 'translate-x-0' : '-translate-x-full');

  return (
    <>
      <div 
        className={`fixed inset-0 bg-black/40 backdrop-blur-sm z-40 transition-opacity duration-300 md:hidden ${isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`} 
        onClick={toggle}
      />
      
      <aside className={`fixed inset-y-0 z-50 w-72 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 flex flex-col transition-transform duration-300 shadow-2xl md:relative md:translate-x-0 ${sideClass} ${transClass} ${isOpen ? '' : 'md:hidden'}`}>
        <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white font-bold tracking-tighter">AI</div>
            <h1 className="font-bold text-lg dark:text-white uppercase tracking-widest">{lang === 'ar' ? 'القائمة' : 'Menu'}</h1>
          </div>
          <button onClick={toggle} className="p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-all">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        <nav className="flex-1 p-4 space-y-2 overflow-y-auto custom-scrollbar">
          <button onClick={onNewSession} className="w-full flex items-center gap-3 px-4 py-4 bg-blue-600 text-white rounded-2xl font-bold mb-6 hover:bg-blue-700 shadow-lg shadow-blue-500/20 active:scale-[0.98] transition-all">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" /></svg>
            {t.newSession}
          </button>

          <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-4 mb-2">{t.smartTools}</div>
          {menuItems.map((item) => (
            <button key={item.id} onClick={() => { setView(item.id); if(window.innerWidth < 768) toggle(); }} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm transition-all ${currentView === item.id && !activeChatId ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 font-bold' : 'text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'}`}>
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d={item.icon} /></svg>
              {item.label}
            </button>
          ))}

          {history.length > 0 && (
            <div className="pt-6">
              <div className="flex items-center justify-between px-4 mb-3">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{t.history}</span>
                <button onClick={onClearAll} className="text-[10px] text-red-500 font-bold hover:underline">{t.clearAll}</button>
              </div>
              <div className="space-y-1">
                {history.map((item) => (
                  <div key={item.id} className="group relative flex items-center">
                    <button onClick={() => { onSelectItem(item); }} className={`flex-1 text-right px-4 py-3 text-sm rounded-xl truncate transition-all ${activeChatId === item.id ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 font-medium' : 'text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'}`}>{item.title}</button>
                    <button onClick={() => onDeleteItem(item.id)} className={`absolute opacity-0 group-hover:opacity-100 p-1.5 text-red-500 transition-all ${t.dir === 'rtl' ? 'left-2' : 'right-2'}`}>
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7" /></svg>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </nav>
      </aside>
    </>
  );
};

export default Sidebar;
