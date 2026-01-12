import { GoogleGenAI, Type, Modality } from "@google/genai";
import { VoiceAnalysisResult } from "../types.ts";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

let audioContext: AudioContext | null = null;
const audioCache: Map<string, AudioBuffer> = new Map();

const blobToBase64 = (blob: Blob): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64String = reader.result as string;
      resolve(base64String.split(',')[1]);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
};

export const analyzeVoiceNote = async (audioBlob: Blob): Promise<VoiceAnalysisResult> => {
  const base64Audio = await blobToBase64(audioBlob);
  const model = "gemini-3-flash-preview";
  
  const responseSchema = {
    type: Type.OBJECT,
    properties: {
      intent: {
        type: Type.STRING,
        enum: ["transaction", "summary", "unknown"],
        description: "The user's core intent."
      },
      transaction: {
        type: Type.OBJECT,
        nullable: true,
        properties: {
          type: { type: Type.STRING, enum: ["Sale", "Expense"] },
          amount: { type: Type.NUMBER },
          description: { type: Type.STRING, description: "Item description in English." },
          category: { type: Type.STRING, description: "One word category." }
        }
      },
      twiReply: {
        type: Type.STRING,
        description: "Natural Asante Twi verification message."
      }
    },
    required: ["intent", "twiReply"]
  };

  const systemInstruction = `
  You are 'Sika Kasa', a friendly Ghanaian bookkeeping assistant.
  Extract transaction details from Twi voice notes.
  Reply in polite, market-style Asante Twi.
  `;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: {
        parts: [
          { inlineData: { mimeType: audioBlob.type || "audio/webm", data: base64Audio } },
          { text: "Analyze this voice note." }
        ]
      },
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: responseSchema
      }
    });

    const result = JSON.parse(response.text || "{}");
    return result as VoiceAnalysisResult;
  } catch (error) {
    console.error("Gemini Analysis Error:", error);
    return {
      intent: "unknown",
      twiReply: "Network no anyɛ yie koraa. Mepa wo kyɛw, san bɔ mmɔden bio."
    };
  }
};

export const playTwiSpeech = async (text: string): Promise<void> => {
  try {
    if (!audioContext) {
      audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    }

    let audioBuffer = audioCache.get(text);

    if (!audioBuffer) {
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash-preview-tts",
        contents: { parts: [{ text }] },
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } }
          }
        }
      });

      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (!base64Audio) return;

      const binaryString = atob(base64Audio);
      const len = binaryString.length;
      const bytes = new Uint8Array(len);
      for (let i = 0; i < len; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }

      const int16Length = Math.floor(len / 2);
      const pcmData = new Int16Array(bytes.buffer, 0, int16Length);
      
      audioBuffer = audioContext.createBuffer(1, pcmData.length, 24000);
      const channelData = audioBuffer.getChannelData(0);
      for (let i = 0; i < pcmData.length; i++) {
        channelData[i] = pcmData[i] / 32768.0;
      }
      audioCache.set(text, audioBuffer);
    }

    return new Promise((resolve) => {
      if (!audioContext || !audioBuffer) return resolve();
      const source = audioContext.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(audioContext.destination);
      source.onended = () => resolve();
      source.start(0);
    });
  } catch (error) {
    console.error("TTS Error:", error);
  }
};