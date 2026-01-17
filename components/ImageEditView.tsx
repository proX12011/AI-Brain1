
import React, { useState } from 'react';
import { editImage } from '../services/geminiService';

const ImageEditView: React.FC = () => {
  const [sourceImage, setSourceImage] = useState<string | null>(null);
  const [prompt, setPrompt] = useState('');
  const [result, setResult] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (ev) => setSourceImage(ev.target?.result as string);
      reader.readAsDataURL(file);
    }
  };

  const handleEdit = async () => {
    if (!sourceImage || !prompt.trim() || isProcessing) return;
    setIsProcessing(true);
    try {
      const url = await editImage(prompt, sourceImage);
      setResult(url);
    } catch (err) {
      console.error(err);
      alert("فشل التعديل.");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="h-full flex flex-col p-6 max-w-6xl mx-auto space-y-6 overflow-y-auto custom-scrollbar bg-slate-50 dark:bg-slate-950 transition-colors">
      <div className="flex flex-col md:flex-row gap-6">
        <div className="flex-1 space-y-4">
          <label className="block text-sm font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest">الصورة الأصلية</label>
          <div className="bg-white dark:bg-slate-900 border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-3xl h-80 flex items-center justify-center overflow-hidden relative shadow-inner">
            {sourceImage ? (
              <>
                <img src={sourceImage} className="w-full h-full object-contain" alt="Source" />
                <button onClick={() => setSourceImage(null)} className="absolute top-4 right-4 p-2 bg-white/80 dark:bg-slate-800/80 rounded-full text-red-500 shadow-md transition-all hover:bg-red-500 hover:text-white">
                   <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                </button>
              </>
            ) : (
              <div className="text-center group p-8">
                <input type="file" id="edit-upload" className="hidden" onChange={handleUpload} accept="image/*" />
                <label htmlFor="edit-upload" className="cursor-pointer flex flex-col items-center gap-3">
                  <div className="w-16 h-16 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center group-hover:scale-110 transition-transform">
                    <svg className="w-8 h-8 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
                  </div>
                  <span className="font-bold text-slate-500 dark:text-slate-400">ارفع صورة لبدء التحويل (Nano Banana)</span>
                </label>
              </div>
            )}
          </div>
        </div>
        <div className="flex-1 space-y-4">
          <label className="block text-sm font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest">النتيجة المعالجة</label>
          <div className="bg-white dark:bg-slate-900 rounded-3xl h-80 flex items-center justify-center border border-slate-200 dark:border-slate-800 overflow-hidden shadow-2xl">
            {isProcessing ? (
              <div className="text-center space-y-4">
                <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-600 border-t-transparent mx-auto"></div>
                <p className="text-xs font-bold text-blue-600 animate-pulse">جاري حقن التعديلات العصبية...</p>
              </div>
            ) : result ? (
              <img src={result} className="w-full h-full object-contain" alt="Result" />
            ) : (
              <div className="text-center opacity-20">
                <svg className="w-20 h-20 mx-auto mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={0.5} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.673.337a4 4 0 01-2.506.326l-1.866-.373a2 2 0 00-1.022.547l-1.17 1.17a2 2 0 00.707 3.414l3.3 1.1a2 2 0 00.364.042l1.3-.13a2 2 0 00.1.01l1.1-.11a2 2 0 00.2-.02l.7-.07a2 2 0 00.2-.02l1.1-.11a2 2 0 00.1-.01l1.3.13a2 2 0 00.364-.042l3.3-1.1a2 2 0 00.707-3.414l-1.17-1.17z" /></svg>
                <p className="text-sm font-bold">بانتظار الإخراج الفني</p>
              </div>
            )}
          </div>
        </div>
      </div>
      <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl transition-colors">
        <h3 className="text-xl font-bold mb-4 dark:text-white flex items-center gap-2">
          <svg className="w-6 h-6 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
          ما الذي تود تغييره؟
        </h3>
        <p className="text-xs text-slate-500 mb-6">يمكنك قول: "أضف نظارات شمسية"، "غير الخلفية لغابة"، أو "اجعل الصورة تبدو كأنها في السبعينات".</p>
        <div className="flex flex-col md:flex-row gap-4">
          <input 
            type="text" 
            value={prompt} 
            onChange={(e) => setPrompt(e.target.value)} 
            placeholder="مثلاً: أضف فلتر ريترو، أزل الشخص في الخلفية..." 
            className="flex-1 px-6 py-4 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl dark:text-white focus:ring-2 focus:ring-blue-500/20" 
          />
          <button 
            onClick={handleEdit} 
            disabled={!sourceImage || !prompt.trim() || isProcessing} 
            className="px-8 py-4 bg-blue-600 text-white font-bold rounded-2xl shadow-lg hover:bg-blue-700 disabled:bg-slate-300 dark:disabled:bg-slate-800 transition-all active:scale-95"
          >
            تطبيق التعديلات (Flash Image)
          </button>
        </div>
      </div>
    </div>
  );
};

export default ImageEditView;
