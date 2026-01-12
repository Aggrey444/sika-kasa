import React, { useState, useEffect, useRef } from 'react';
import { Mic, X, Volume2, VolumeX, Loader2, Play, Pause, RotateCcw } from 'lucide-react';
import { connectLiveAssistant, decodeAudio, audioToBuffer, encodeAudio } from '../services/geminiLiveService.ts';

interface LiveAssistantProps {
  financialSummary: string;
  onClose: () => void;
}

export const LiveAssistant: React.FC<LiveAssistantProps> = ({ financialSummary, onClose }) => {
  const [isActive, setIsActive] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [isConnecting, setIsConnecting] = useState(true);
  const [volume, setVolume] = useState(1);
  const [isPaused, setIsPaused] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  
  const audioCtxRef = useRef<AudioContext | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);
  const sessionRef = useRef<any>(null);
  const nextStartTimeRef = useRef(0);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const restartTokenRef = useRef(0);

  const cleanupSession = () => {
    sessionRef.current?.close();
    sessionRef.current = null;
    sourcesRef.current.forEach(s => {
      try { s.stop(); } catch(e) {}
    });
    sourcesRef.current.clear();
    nextStartTimeRef.current = 0;
    if (audioCtxRef.current) {
        audioCtxRef.current.close();
        audioCtxRef.current = null;
    }
  };

  const startSession = async () => {
    setIsConnecting(true);
    setTranscript("");
    cleanupSession();

    const currentToken = ++restartTokenRef.current;

    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      audioCtxRef.current = new AudioContextClass({ sampleRate: 24000 });
      gainNodeRef.current = audioCtxRef.current.createGain();
      gainNodeRef.current.connect(audioCtxRef.current.destination);
      gainNodeRef.current.gain.value = (isPaused || isMuted) ? 0 : volume;
      
      const sessionPromise = connectLiveAssistant(financialSummary, {
        onMessage: (text) => {
            if (currentToken === restartTokenRef.current) {
                setTranscript(prev => prev + " " + text);
            }
        },
        onAudioChunk: async (base64) => {
          if (currentToken !== restartTokenRef.current || isPaused) return;
          if (!audioCtxRef.current || !gainNodeRef.current) return;
          
          const bytes = decodeAudio(base64);
          const buffer = await audioToBuffer(bytes, audioCtxRef.current);
          const source = audioCtxRef.current.createBufferSource();
          source.buffer = buffer;
          source.connect(gainNodeRef.current);
          
          const now = audioCtxRef.current.currentTime;
          const startTime = Math.max(now, nextStartTimeRef.current);
          source.start(startTime);
          nextStartTimeRef.current = startTime + buffer.duration;
          
          sourcesRef.current.add(source);
          source.onended = () => sourcesRef.current.delete(source);
        },
        onInterrupted: () => {
          sourcesRef.current.forEach(s => {
            try { s.stop(); } catch(e) {}
          });
          sourcesRef.current.clear();
          nextStartTimeRef.current = 0;
        },
        onClose: () => {
            if (currentToken === restartTokenRef.current) {
                setIsActive(false);
            }
        }
      });

      sessionRef.current = await sessionPromise;
      if (currentToken !== restartTokenRef.current) return;

      setIsConnecting(false);
      setIsActive(true);

      // Microphone input
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const inputCtx = new AudioContextClass({ sampleRate: 16000 });
      const source = inputCtx.createMediaStreamSource(stream);
      const processor = inputCtx.createScriptProcessor(4096, 1, 1);
      
      processor.onaudioprocess = (e) => {
        if (!sessionRef.current || currentToken !== restartTokenRef.current || isPaused) return;
        const inputData = e.inputBuffer.getChannelData(0);
        const base64 = encodeAudio(inputData);
        sessionRef.current.sendRealtimeInput({
          media: { data: base64, mimeType: 'audio/pcm;rate=16000' }
        });
      };

      source.connect(processor);
      processor.connect(inputCtx.destination);
    } catch (err) {
      console.error("Failed to start session:", err);
      setIsConnecting(false);
    }
  };

  useEffect(() => {
    startSession();
    return cleanupSession;
  }, []);

  useEffect(() => {
    if (gainNodeRef.current) {
      const targetGain = (isPaused || isMuted) ? 0 : volume;
      gainNodeRef.current.gain.setTargetAtTime(targetGain, audioCtxRef.current?.currentTime || 0, 0.05);
    }
  }, [volume, isPaused, isMuted]);

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-md z-50 flex items-end justify-center p-4">
      <div className="bg-white w-full max-w-md rounded-t-[3rem] p-8 shadow-2xl animate-slide-up flex flex-col items-center">
        <div className="w-full flex justify-between items-center mb-6">
          <div className="flex items-center gap-3">
            <div className={`w-3 h-3 rounded-full ${isConnecting ? 'bg-amber-500 animate-pulse' : 'bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)]'}`} />
            <h2 className="font-black text-gray-900 tracking-tighter text-lg uppercase">Assistant</h2>
          </div>
          <button 
            onClick={onClose} 
            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
            aria-label="Close Assistant"
          >
            <X className="w-7 h-7 text-gray-400" />
          </button>
        </div>

        <div className="flex-1 w-full flex flex-col items-center justify-center py-4">
          {isConnecting ? (
            <div className="flex flex-col items-center gap-4 py-12">
              <div className="relative">
                <div className="w-20 h-20 border-4 border-emerald-100 border-t-emerald-600 rounded-full animate-spin" />
                <Loader2 className="w-8 h-8 text-emerald-600 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
              </div>
              <p className="text-emerald-800 font-black uppercase tracking-widest text-[10px] animate-pulse">Connecting Assistant...</p>
            </div>
          ) : (
            <>
              <div className="relative mb-8">
                <div className={`absolute inset-0 bg-emerald-100 rounded-full transition-all duration-500 ${isActive && !isPaused ? 'animate-ping opacity-40 scale-150' : 'opacity-0 scale-100'}`} />
                <div className={`relative w-36 h-36 rounded-full flex items-center justify-center shadow-2xl transform transition-all duration-300 ${isPaused ? 'bg-gray-200' : 'bg-emerald-600'}`}>
                  {isPaused ? (
                    <Pause className="w-16 h-16 text-gray-400" />
                  ) : (
                    <Mic className={`w-16 h-16 text-white ${isActive ? 'animate-bounce' : ''}`} />
                  )}
                </div>
              </div>
              
              <div className="text-center space-y-2 mb-8">
                <p className="text-3xl font-black text-gray-900 leading-tight">{isPaused ? 'Audio Paused' : 'Kasa kyerɛ me'}</p>
                <p className="text-gray-500 font-bold uppercase tracking-widest text-[10px]">
                  {isPaused ? 'Tap play to continue talking' : 'Ask me anything about your money'}
                </p>
              </div>

              {/* Master Controls */}
              <div className="w-full grid grid-cols-4 gap-3 mb-6">
                <button 
                  onClick={() => setIsPaused(!isPaused)}
                  className={`col-span-2 flex items-center justify-center gap-3 py-4 rounded-2xl font-black text-sm uppercase transition-all active:scale-95 shadow-lg ${isPaused ? 'bg-emerald-600 text-white' : 'bg-gray-900 text-white'}`}
                  aria-label={isPaused ? "Play" : "Pause"}
                >
                  {isPaused ? <Play className="w-6 h-6 fill-current" /> : <Pause className="w-6 h-6 fill-current" />}
                  {isPaused ? 'Play' : 'Pause'}
                </button>
                
                <button 
                  onClick={startSession}
                  className="flex flex-col items-center justify-center py-4 bg-gray-100 text-gray-700 rounded-2xl font-black text-[10px] uppercase transition-all active:scale-95 border border-gray-200"
                  aria-label="Restart Connection"
                >
                  <RotateCcw className="w-5 h-5 mb-1" />
                  Restart
                </button>

                <button 
                   onClick={() => setIsMuted(!isMuted)}
                   className={`flex flex-col items-center justify-center py-4 rounded-2xl font-black text-[10px] uppercase transition-all active:scale-95 border ${isMuted ? 'bg-red-50 text-red-600 border-red-100' : 'bg-gray-100 text-gray-700 border-gray-200'}`}
                   aria-label={isMuted ? "Unmute" : "Mute"}
                >
                   {isMuted ? <VolumeX className="w-5 h-5 mb-1" /> : <Volume2 className="w-5 h-5 mb-1" />}
                   {isMuted ? 'Muted' : 'Mute'}
                </button>
              </div>

              {/* Volume Slider */}
              <div className="w-full bg-gray-50 p-5 rounded-3xl border border-gray-100 mb-6">
                <div className="flex flex-col gap-2">
                   <div className="flex justify-between items-center text-[10px] font-black uppercase text-gray-400 tracking-tighter">
                     <span className="flex items-center gap-1"><Volume2 className="w-3 h-3" /> Volume</span>
                     <span className={volume > 0.8 ? 'text-emerald-600' : ''}>{Math.round(volume * 100)}%</span>
                   </div>
                   <input 
                    type="range" 
                    min="0" 
                    max="1" 
                    step="0.01" 
                    value={volume}
                    onChange={(e) => {
                        setVolume(parseFloat(e.target.value));
                        if (parseFloat(e.target.value) > 0) setIsMuted(false);
                    }}
                    className="w-full h-3 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-emerald-600"
                    aria-label="Volume Slider"
                   />
                </div>
              </div>

              {transcript && (
                <div className="bg-emerald-50 p-5 rounded-[2rem] w-full border-2 border-emerald-100 max-h-24 overflow-y-auto shadow-inner mb-6">
                  <p className="text-xs text-emerald-900 font-bold leading-relaxed italic text-center opacity-80">
                    "{transcript.length > 200 ? '...' + transcript.slice(-200) : transcript}"
                  </p>
                </div>
              )}
            </>
          )}
        </div>

        <button 
          onClick={onClose}
          className="w-full py-6 bg-gray-900 text-white font-black rounded-[2rem] shadow-2xl active:bg-black transition-all transform active:scale-95 uppercase tracking-widest text-lg"
        >
          DONE
        </button>
      </div>
    </div>
  );
};