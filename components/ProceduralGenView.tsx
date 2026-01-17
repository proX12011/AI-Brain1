
import React, { useRef, useEffect, useState } from 'react';

const ProceduralGenView: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [seed, setSeed] = useState(Math.random());

  const generateArt = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // الخلفية
    const gradient = ctx.createRadialGradient(w/2, h/2, 0, w/2, h/2, w/2);
    gradient.addColorStop(0, '#0f172a');
    gradient.addColorStop(1, '#020617');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);

    ctx.lineWidth = 1;
    ctx.globalAlpha = 0.2;

    const lines = 150;
    const steps = 1000;
    
    for (let i = 0; i < lines; i++) {
      ctx.beginPath();
      ctx.strokeStyle = `hsl(${(seed * 360 + i * 2) % 360}, 70%, 60%)`;
      
      let x = w / 2;
      let y = h / 2;
      ctx.moveTo(x, y);

      for (let j = 0; j < steps; j++) {
        const angle = (j * 0.1) + (i * (Math.PI * 2 / lines)) + (seed * 10);
        const radius = j * 0.5 * (Math.sin(seed * 5) + 1.2);
        
        const nextX = w/2 + Math.cos(angle) * radius;
        const nextY = h/2 + Math.sin(angle) * radius;
        
        ctx.lineTo(nextX, nextY);
      }
      ctx.stroke();
    }
  };

  useEffect(() => {
    generateArt();
    const handleResize = () => {
      if (canvasRef.current) {
        canvasRef.current.width = canvasRef.current.parentElement?.clientWidth || 800;
        canvasRef.current.height = canvasRef.current.parentElement?.clientHeight || 600;
        generateArt();
      }
    };
    window.addEventListener('resize', handleResize);
    handleResize();
    return () => window.removeEventListener('resize', handleResize);
  }, [seed]);

  return (
    <div className="h-full flex flex-col relative bg-slate-950 overflow-hidden">
      <div className="absolute top-8 left-8 z-10 space-y-4">
        <div className="p-6 bg-slate-900/80 backdrop-blur-xl border border-slate-800 rounded-3xl shadow-2xl max-w-xs">
          <h2 className="text-xl font-bold mb-2 text-white">المحرك المحلي (No API)</h2>
          <p className="text-xs text-slate-400 mb-6 leading-relaxed">
            هذه الصورة يتم توليدها الآن باستخدام "خوارزمية عصبية" رياضية داخل معالجك فقط، دون الحاجة للإنترنت.
          </p>
          <button 
            onClick={() => setSeed(Math.random())}
            className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-bold transition-all shadow-lg shadow-blue-500/20 active:scale-95 flex items-center justify-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
            توليد نمط جديد
          </button>
          
          <button 
            onClick={() => {
              const link = document.createElement('a');
              link.download = 'neural-art.png';
              link.href = canvasRef.current?.toDataURL() || '';
              link.click();
            }}
            className="w-full mt-3 py-3 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl font-bold transition-all flex items-center justify-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0L8 12m4 4V4" /></svg>
            حفظ الصورة
          </button>
        </div>
        
        <div className="px-4 py-2 bg-blue-500/10 border border-blue-500/20 rounded-full inline-flex items-center gap-2">
          <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
          <span className="text-[10px] font-bold text-blue-400 tracking-widest uppercase">Offline Neural Engine</span>
        </div>
      </div>

      <div className="flex-1 w-full h-full">
        <canvas ref={canvasRef} className="w-full h-full cursor-crosshair" />
      </div>
      
      <div className="absolute bottom-8 right-8 text-slate-700 font-mono text-[10px] select-none uppercase tracking-[0.5em]">
        Seed: {seed.toString().substring(2, 10)}
      </div>
    </div>
  );
};

export default ProceduralGenView;
