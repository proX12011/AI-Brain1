
import React, { useState, useEffect, useRef } from 'react';
import { getAI, encode, decode, decodeAudioData } from '../services/geminiService';
import { Modality } from '@google/genai';

const VOICES = [
  { id: 'Zephyr', name: 'زيفر (رصين)', color: 'bg-blue-500' },
  { id: 'Puck', name: 'باك (مرح)', color: 'bg-green-500' },
  { id: 'Charon', name: 'شارون (عميق)', color: 'bg-purple-500' },
  { id: 'Kore', name: 'كوري (ناعم)', color: 'bg-pink-500' },
  { id: 'Fenrir', name: 'فنرير (قوي)', color: 'bg-orange-500' },
];

const LiveAudioView: React.FC = () => {
  const [isActive, setIsActive] = useState(false);
  const [isVisionEnabled, setIsVisionEnabled] = useState(false);
  const [selectedVoice, setSelectedVoice] = useState('Zephyr');
  const [transcription, setTranscription] = useState<{ role: 'user' | 'model', text: string }[]>([]);
  const [status, setStatus] = useState<'idle' | 'connecting' | 'listening' | 'speaking'>('idle');

  const sessionRef = useRef<any>(null);
  const sessionPromiseRef = useRef<Promise<any> | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const visualizerCanvasRef = useRef<HTMLCanvasElement>(null);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const nextStartTimeRef = useRef<number>(0);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animationFrameRef = useRef<number | null>(null);

  useEffect(() => {
    let interval: number;
    if (isActive && isVisionEnabled && sessionPromiseRef.current) {
      interval = window.setInterval(() => {
        if (videoRef.current && canvasRef.current) {
          const video = videoRef.current;
          const canvas = canvasRef.current;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            canvas.width = 320;
            canvas.height = 240;
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            const base64Data = canvas.toDataURL('image/jpeg', 0.6).split(',')[1];
            sessionPromiseRef.current?.then((session) => {
              session.sendRealtimeInput({
                media: { data: base64Data, mimeType: 'image/jpeg' }
              });
            });
          }
        }
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isActive, isVisionEnabled]);

  const drawVisualizer = () => {
    if (!visualizerCanvasRef.current || !analyserRef.current) return;
    const canvas = visualizerCanvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const bufferLength = analyserRef.current.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);
    
    const render = () => {
      animationFrameRef.current = requestAnimationFrame(render);
      analyserRef.current!.getByteFrequencyData(dataArray);
      
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const width = canvas.width;
      const height = canvas.height;
      const barCount = 40;
      const barWidth = (width / barCount);
      
      for (let i = 0; i < barCount; i++) {
        const step = Math.floor(bufferLength / barCount);
        let sum = 0;
        for (let j = 0; j < step; j++) sum += dataArray[(i * step) + j];
        const average = sum / step;
        const barHeight = (average / 255) * height * 1.5;
        const opacity = Math.max(0.2, average / 255);
        ctx.fillStyle = `rgba(59, 130, 246, ${opacity})`;
        const yPos = (height - barHeight) / 2;
        ctx.beginPath();
        ctx.roundRect(i * (barWidth + 2), yPos, barWidth, barHeight, 4);
        ctx.fill();
      }
    };
    render();
  };

  const toggleSession = async () => {
    if (isActive) stopSession(); else await startSession();
  };

  const startSession = async () => {
    try {
      setStatus('connecting');
      const ai = getAI();
      const inputCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      const outputCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      audioContextRef.current = outputCtx;

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: isVisionEnabled });
      streamRef.current = stream;
      if (videoRef.current && isVisionEnabled) videoRef.current.srcObject = stream;

      const audioSource = inputCtx.createMediaStreamSource(stream);
      const analyser = inputCtx.createAnalyser();
      analyser.fftSize = 128;
      audioSource.connect(analyser);
      analyserRef.current = analyser;
      drawVisualizer();

      const sessionPromise = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-12-2025',
        callbacks: {
          onopen: () => {
            setIsActive(true);
            setStatus('listening');
            const scriptProcessor = inputCtx.createScriptProcessor(4096, 1, 1);
            scriptProcessor.onaudioprocess = (e) => {
              const inputData = e.inputBuffer.getChannelData(0);
              const int16 = new Int16Array(inputData.length);
              for (let i = 0; i < inputData.length; i++) int16[i] = inputData[i] * 32768;
              sessionPromise.then(session => {
                session.sendRealtimeInput({
                  media: { data: encode(new Uint8Array(int16.buffer)), mimeType: 'audio/pcm;rate=16000' }
                });
              });
            };
            audioSource.connect(scriptProcessor);
            scriptProcessor.connect(inputCtx.destination);
          },
          onmessage: async (message) => {
            if (message.serverContent?.outputTranscription) {
              const text = message.serverContent.outputTranscription.text;
              setTranscription(prev => {
                const last = prev[prev.length - 1];
                if (last && last.role === 'model') {
                  const updated = [...prev];
                  updated[updated.length - 1] = { role: 'model', text: last.text + text };
                  return updated;
                }
                return [...prev, { role: 'model', text }];
              });
            } else if (message.serverContent?.inputTranscription) {
              const text = message.serverContent.inputTranscription.text;
              setTranscription(prev => {
                const last = prev[prev.length - 1];
                if (last && last.role === 'user') {
                  const updated = [...prev];
                  updated[updated.length - 1] = { role: 'user', text: last.text + text };
                  return updated;
                }
                return [...prev, { role: 'user', text }];
              });
            }

            const audioData = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
            if (audioData) {
              setStatus('speaking');
              nextStartTimeRef.current = Math.max(nextStartTimeRef.current, outputCtx.currentTime);
              const buffer = await decodeAudioData(decode(audioData), outputCtx, 24000, 1);
              const audioOutSource = outputCtx.createBufferSource();
              audioOutSource.buffer = buffer;
              audioOutSource.connect(outputCtx.destination);
              audioOutSource.start(nextStartTimeRef.current);
              nextStartTimeRef.current += buffer.duration;
              sourcesRef.current.add(audioOutSource);
              audioOutSource.onended = () => {
                sourcesRef.current.delete(audioOutSource);
                if (sourcesRef.current.size === 0) setStatus('listening');
              };
            }

            if (message.serverContent?.interrupted) {
              sourcesRef.current.forEach(s => s.stop());
              sourcesRef.current.clear();
              nextStartTimeRef.current = 0;
              setStatus('listening');
            }
          },
          onclose: () => stopSession(),
          onerror: (e) => stopSession()
        },
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: selectedVoice } } },
          systemInstruction: 'أنت AI Brain1، مساعد ذكي متطور. يمكنك الرؤية من خلال الكاميرا إذا كانت مفعلة. تحدث باللغة العربية بأسلوب طبيعي وذكي. استجب بسرعة للمقاطعات.',
          inputAudioTranscription: {},
          outputAudioTranscription: {},
        }
      });
      sessionPromiseRef.current = sessionPromise;
      sessionRef.current = await sessionPromise;
    } catch (err) {
      console.error(err);
      setStatus('idle');
      alert("يرجى منح صلاحيات الميكروفون والكاميرا.");
    }
  };

  const stopSession = () => {
    if (sessionRef.current) sessionRef.current.close();
    if (streamRef.current) streamRef.current.getTracks().forEach(t => t.stop());
    if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
    sessionRef.current = null;
    sessionPromiseRef.current = null;
    streamRef.current = null;
    setIsActive(false);
    setStatus('idle');
  };

  return (
    <div className="h-full flex flex-col items-center bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white overflow-y-auto md:overflow-hidden relative font-sans custom-scrollbar pb-24 md:pb-0 transition-colors duration-500">
      {/* Cinematic Background Gradients - Adjusted for Light Mode */}
      <div className="fixed inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-blue-500/10 dark:from-blue-900/20 via-slate-50 dark:via-slate-950 to-slate-50 dark:to-slate-950 pointer-events-none z-0"></div>
      
      {/* Header Controls */}
      <div className="w-full p-6 flex justify-between items-center z-20 sticky top-0 bg-white/50 dark:bg-slate-950/50 backdrop-blur-sm border-b border-slate-200 dark:border-slate-800/50">
        <div className="flex items-center gap-3">
          <div className={`w-3 h-3 rounded-full ${status === 'speaking' ? 'bg-purple-500 shadow-[0_0_15px_rgba(168,85,247,0.8)] animate-pulse' : status === 'listening' ? 'bg-green-500 shadow-[0_0_15px_rgba(34,197,94,0.8)] animate-pulse' : 'bg-slate-300 dark:bg-slate-700'}`}></div>
          <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">
            {status === 'idle' ? 'Live Brain Core' : status === 'connecting' ? 'Connecting...' : status === 'listening' ? 'Listening' : 'Expressing'}
          </span>
        </div>
        <button 
          onClick={() => setIsVisionEnabled(!isVisionEnabled)}
          className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold transition-all border ${isVisionEnabled ? 'bg-blue-600 border-blue-400 text-white' : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-white'}`}
        >
          {isVisionEnabled ? 'الرؤية مفعّلة' : 'تفعيل الرؤية'}
        </button>
      </div>

      {/* Main Experience Area */}
      <div className="flex-1 w-full flex flex-col md:flex-row items-center justify-center p-4 md:p-8 gap-8 md:gap-12 z-10">
        
        {/* Visual Focus Area */}
        <div className="relative group w-full max-w-sm md:max-w-lg aspect-square flex items-center justify-center flex-shrink-0">
          {isVisionEnabled && isActive ? (
            <div className="relative w-full h-full rounded-[2.5rem] md:rounded-[4rem] overflow-hidden border-[6px] border-white dark:border-slate-900 shadow-2xl transition-all duration-700">
              <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover grayscale-[0.3] contrast-[1.2] brightness-110" />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-900/40 via-transparent to-transparent opacity-60"></div>
              <canvas ref={canvasRef} className="hidden" />
              <div className="absolute top-6 left-6 flex gap-2">
                <div className="px-3 py-1 bg-black/40 backdrop-blur rounded-full text-[8px] font-bold tracking-widest text-blue-400 border border-blue-500/30">VISION_FEED</div>
                <div className="px-3 py-1 bg-black/40 backdrop-blur rounded-full text-[8px] font-bold tracking-widest text-red-500 border border-red-500/30 animate-pulse">LIVE</div>
              </div>
            </div>
          ) : (
            <div className={`relative w-64 h-64 md:w-96 md:h-96 rounded-full flex items-center justify-center border-2 transition-all duration-1000 ${isActive ? 'border-blue-500/40 shadow-[0_0_100px_rgba(59,130,246,0.3)]' : 'border-slate-200 dark:border-slate-800'}`}>
              <div className={`absolute inset-0 rounded-full border border-blue-500/10 ${isActive ? 'animate-[ping_4s_infinite]' : ''}`}></div>
              <div className={`w-36 h-36 md:w-56 md:h-56 rounded-full bg-white dark:bg-slate-900 shadow-xl flex items-center justify-center transition-all duration-500 ${isActive ? 'scale-110 shadow-[inset_0_0_30px_rgba(0,0,0,0.1)] dark:shadow-[inset_0_0_30px_rgba(0,0,0,0.8)]' : 'scale-100'}`}>
                 <div className="relative">
                   <svg className={`w-14 h-14 md:w-24 md:h-24 ${isActive ? 'text-blue-500' : 'text-slate-300 dark:text-slate-700'} transition-colors duration-500`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                     <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
                   </svg>
                 </div>
              </div>
            </div>
          )}
          <canvas ref={visualizerCanvasRef} width={400} height={100} className="absolute bottom-[-10px] left-1/2 -translate-x-1/2 w-full max-w-[250px] h-12 opacity-80 pointer-events-none" />
        </div>

        {/* Intelligence Stream Area */}
        <div className="flex-1 w-full max-w-md flex flex-col gap-6">
          <div className="h-[300px] md:h-[400px] bg-white dark:bg-slate-900/30 backdrop-blur-xl rounded-[2.5rem] border border-slate-200 dark:border-slate-800/40 p-6 flex flex-col overflow-hidden shadow-2xl">
            <h3 className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-[0.4em] mb-4 text-center">Intelligence Stream</h3>
            <div className="flex-1 overflow-y-auto custom-scrollbar space-y-4" dir="rtl">
              {transcription.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center opacity-30">
                  <p className="text-[10px] font-medium tracking-wide text-slate-400">الوعي نشط. بانتظار صوتك...</p>
                </div>
              ) : (
                transcription.slice(-8).map((item, idx) => (
                  <div key={idx} className={`flex flex-col ${item.role === 'user' ? 'items-start' : 'items-end'} animate-in fade-in slide-in-from-bottom-2`}>
                    <span className="text-[7px] font-bold text-slate-400 dark:text-slate-600 mb-1 uppercase">{item.role === 'user' ? 'أنت' : 'الذكاء'}</span>
                    <p className={`p-3 rounded-2xl text-xs leading-relaxed max-w-[90%] ${item.role === 'user' ? 'bg-slate-100 dark:bg-slate-800/50 text-slate-600 dark:text-slate-300' : 'bg-blue-600 text-white dark:bg-blue-600/10 dark:text-blue-100 border border-transparent dark:border-blue-500/20'}`}>
                      {item.text}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
          
          <div className="flex justify-center">
            <button 
              onClick={toggleSession}
              disabled={status === 'connecting'}
              className={`group relative flex items-center justify-center w-20 h-20 md:w-28 md:h-28 rounded-full transition-all duration-500 ${isActive ? 'bg-red-500 shadow-[0_0_30px_rgba(239,68,68,0.4)]' : 'bg-blue-600 shadow-[0_0_30px_rgba(59,130,246,0.4)]'} active:scale-90`}
            >
              {isActive ? (
                <svg className="w-8 h-8 md:w-12 md:h-12 text-white" fill="currentColor" viewBox="0 0 20 20"><path d="M10 18a8 8 0 100-16 8 8 0 000 16zM8 7a1 1 0 00-1 1v4a1 1 0 001 1h4a1 1 0 001-1V8a1 1 0 00-1-1H8z" /></svg>
              ) : status === 'connecting' ? (
                <div className="w-8 h-8 border-4 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <svg className="w-8 h-8 md:w-12 md:h-12 text-white" fill="currentColor" viewBox="0 0 20 20"><path d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" /></svg>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LiveAudioView;
