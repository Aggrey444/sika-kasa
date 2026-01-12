import React, { useState, useRef } from 'react';
import { Mic, Square, Loader2, Check, RotateCcw, Volume2 } from 'lucide-react';
import { analyzeVoiceNote, playTwiSpeech } from '../services/geminiService.ts';
import { addTransaction } from '../services/firebase.ts';
import { VoiceAnalysisResult } from '../types.ts';

interface VoiceRecorderProps {
  onTransactionComplete: () => void;
  onCancel: () => void;
  isAudioEnabled: boolean;
}

export const VoiceRecorder: React.FC<VoiceRecorderProps> = ({ onTransactionComplete, onCancel, isAudioEnabled }) => {
  const [status, setStatus] = useState<'IDLE' | 'RECORDING' | 'PROCESSING' | 'CONFIRMING' | 'SAVING'>('IDLE');
  const [analysisResult, setAnalysisResult] = useState<VoiceAnalysisResult | null>(null);
  
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported("audio/webm") ? "audio/webm" : "audio/mp4";
      const mediaRecorder = new MediaRecorder(stream, { mimeType });
      
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(chunksRef.current, { type: mimeType });
        stream.getTracks().forEach(track => track.stop());
        await handleAudioProcessing(audioBlob);
      };

      mediaRecorder.start();
      setStatus('RECORDING');
    } catch (err) {
      console.error("Mic Error:", err);
      alert("Please allow microphone access.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && status === 'RECORDING') {
      mediaRecorderRef.current.stop();
      setStatus('PROCESSING');
    }
  };

  const handleAudioProcessing = async (audioBlob: Blob) => {
    try {
      const result = await analyzeVoiceNote(audioBlob);
      setAnalysisResult(result);
      setStatus('CONFIRMING');
      if (result.twiReply && isAudioEnabled) {
        await playTwiSpeech(result.twiReply);
      }
    } catch (error) {
      console.error("Processing failed:", error);
      setStatus('IDLE');
      if (isAudioEnabled) {
        playTwiSpeech("Mepa wo kyɛw, mante aseɛ yie. San ka bio.");
      }
    }
  };

  const handleConfirm = async () => {
    if (analysisResult?.intent === 'transaction' && analysisResult.transaction) {
      setStatus('SAVING');
      
      try {
        let audioPromise = Promise.resolve();
        if (isAudioEnabled) {
          audioPromise = playTwiSpeech("Mate. Mede ahyɛ mu."); 
        }
        
        await addTransaction(
          analysisResult.transaction.type,
          analysisResult.transaction.amount,
          analysisResult.transaction.description,
          analysisResult.transaction.category
        );
        
        await audioPromise;
        onTransactionComplete();
      } catch (e) {
        console.error("Save failed", e);
        setStatus('CONFIRMING');
        if (isAudioEnabled) {
          playTwiSpeech("Mepa wo kyɛw, anyɛ yie. San yɛ.");
        }
      }
    } else {
      onTransactionComplete();
    }
  };

  const handleRetry = () => {
    setStatus('IDLE');
    setAnalysisResult(null);
    if (isAudioEnabled) {
      playTwiSpeech("Yoo, san ka kyerɛ me bio."); 
    }
  };

  const handleReplay = () => {
    if (analysisResult?.twiReply) {
      playTwiSpeech(analysisResult.twiReply);
    }
  };

  return (
    <div className="flex flex-col items-center justify-between h-full py-4">
      <div className="flex-1 flex items-center justify-center w-full">
        {status === 'CONFIRMING' && analysisResult?.transaction ? (
          <div className="bg-white p-6 rounded-[2rem] shadow-2xl border border-gray-100 w-full max-w-xs animate-fade-in text-center">
             <h3 className="text-gray-400 text-[10px] uppercase font-black tracking-widest mb-4">Transaction Verification</h3>
             <div className="mb-6">
               <p className={`text-5xl font-black ${analysisResult.transaction.type === 'Sale' ? 'text-emerald-600' : 'text-red-600'}`}>
                 ₵{analysisResult.transaction.amount}
               </p>
               <p className="text-gray-900 text-xl font-black mt-2 leading-tight uppercase tracking-tighter">{analysisResult.transaction.description}</p>
               <span className={`inline-block px-4 py-1.5 rounded-full text-[10px] font-black mt-4 uppercase tracking-widest ${analysisResult.transaction.type === 'Sale' ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>
                 {analysisResult.transaction.type}
               </span>
             </div>
             <div className="text-emerald-900 italic font-bold text-sm bg-emerald-50 p-5 rounded-2xl border border-emerald-100 shadow-inner leading-relaxed">
               "{analysisResult.twiReply}"
             </div>
          </div>
        ) : status === 'SAVING' ? (
          <div className="bg-white p-10 rounded-[3rem] shadow-2xl border-4 border-emerald-500 w-full max-w-xs text-center animate-bounce-in">
             <div className="w-28 h-28 bg-emerald-500 rounded-full flex items-center justify-center mx-auto mb-8 shadow-2xl">
               <Check className="w-14 h-14 text-white stroke-[4px]" />
             </div>
             <h3 className="text-5xl font-black text-gray-900 mb-2 tracking-tighter">MATI!</h3>
             <p className="text-emerald-600 font-black text-lg uppercase tracking-widest">SAVED</p>
          </div>
        ) : (
          <div className={`relative flex items-center justify-center w-56 h-56 rounded-full transition-all duration-500 shadow-2xl ${
            status === 'RECORDING' ? 'bg-red-50 ring-[15px] ring-red-100 animate-pulse' : 
            status === 'PROCESSING' ? 'bg-amber-50 ring-[15px] ring-amber-100' : 'bg-emerald-50 ring-[15px] ring-emerald-100'
          }`}>
            {status === 'PROCESSING' ? (
              <div className="flex flex-col items-center">
                <Loader2 className="w-20 h-20 text-amber-600 animate-spin" />
                <span className="text-amber-700 font-black text-[10px] uppercase tracking-widest mt-4">Analyzing...</span>
              </div>
            ) : status === 'RECORDING' ? (
              <div className="flex flex-col items-center">
                <Mic className="w-24 h-24 text-red-600 mb-2" />
                <span className="text-red-500 font-black text-[10px] uppercase tracking-widest animate-pulse">RECORDING</span>
              </div>
            ) : (
              <Mic className="w-24 h-24 text-emerald-600" />
            )}
          </div>
        )}
      </div>

      <div className="w-full max-w-sm space-y-4 px-4 pb-6">
        {status === 'IDLE' && (
          <div className="animate-fade-in space-y-4">
            <button
              onClick={startRecording}
              className="w-full py-7 bg-emerald-600 active:bg-emerald-700 text-white rounded-[2rem] font-black text-3xl shadow-2xl flex items-center justify-center gap-4 transform transition active:scale-95 hover:shadow-emerald-200"
            >
              <Mic className="w-10 h-10" />
              KASA
            </button>
            <button 
              onClick={onCancel}
              className="w-full py-4 text-gray-400 font-black hover:text-gray-800 text-xl tracking-tighter transition-colors"
            >
              BACK
            </button>
          </div>
        )}

        {status === 'RECORDING' && (
          <button
            onClick={stopRecording}
            className="w-full py-7 bg-red-600 active:bg-red-700 text-white rounded-[2rem] font-black text-3xl shadow-2xl flex items-center justify-center gap-4 animate-pulse"
          >
            <Square className="w-10 h-10 fill-current" />
            STOP
          </button>
        )}

        {status === 'PROCESSING' && (
          <div className="w-full py-7 bg-amber-50 text-amber-700 rounded-[2rem] font-black text-2xl text-center flex items-center justify-center gap-4 border-2 border-amber-200 shadow-inner">
            <Loader2 className="w-8 h-8 animate-spin" />
            LISTENING...
          </div>
        )}

        {status === 'CONFIRMING' && (
          <div className="space-y-4 animate-slide-up">
            <div className="grid grid-cols-2 gap-4">
              <button
                onClick={handleRetry}
                className="py-6 bg-gray-100 text-gray-700 rounded-3xl font-black text-xl flex flex-col items-center justify-center gap-2 shadow-xl active:bg-gray-200 border-b-4 border-gray-300 active:border-b-0 transition-all"
              >
                <RotateCcw className="w-8 h-8" />
                REDO
              </button>
              <button
                onClick={handleConfirm}
                className="py-6 bg-emerald-600 text-white rounded-3xl font-black text-xl flex flex-col items-center justify-center gap-2 shadow-xl active:bg-emerald-700 border-b-4 border-emerald-800 active:border-b-0 transition-all"
              >
                <Check className="w-8 h-8" />
                OKAY
              </button>
            </div>
            
             <button 
                onClick={handleReplay}
                className="w-full flex items-center justify-center gap-4 text-white font-black uppercase tracking-widest py-6 px-8 bg-amber-500 rounded-3xl shadow-2xl active:bg-amber-600 transition-all transform active:scale-95 border-b-4 border-amber-700 active:border-b-0"
              >
                <Volume2 className="w-8 h-8" />
                TIE BIO (HEAR AGAIN)
             </button>
          </div>
        )}
        
        {status === 'SAVING' && (
           <div className="w-full py-7 bg-emerald-50 text-emerald-800 rounded-[2rem] font-black text-2xl text-center flex items-center justify-center gap-4 border-2 border-emerald-200 shadow-inner">
             <Loader2 className="w-8 h-8 animate-spin" />
             SAVING...
           </div>
        )}
      </div>
    </div>
  );
};