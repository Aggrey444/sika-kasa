import { GoogleGenAI, Modality, Type, FunctionDeclaration, LiveServerMessage } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export interface LiveSessionCallbacks {
  onMessage?: (text: string) => void;
  onAudioChunk?: (base64Audio: string) => void;
  onInterrupted?: () => void;
  onClose?: () => void;
}

export const connectLiveAssistant = (
  financialSummary: string,
  callbacks: LiveSessionCallbacks
) => {
  const systemInstruction = `
    You are 'Sika Kasa Assistant', a real-time voice bookkeeping companion.
    The user is a Ghanaian trader. Speak in natural Asante Twi (Market style).
    
    Context:
    Current Financial Summary: ${financialSummary}
    
    Guidelines:
    1. Be brief and helpful.
    2. Answer questions about their spending, sales, and total profit.
    3. Use "Mate" (I understand) and "Yoo" (Okay) often.
    4. If they ask how they are doing, give them a short Twi summary based on the provided financial data.
  `;

  return ai.live.connect({
    model: 'gemini-2.5-flash-native-audio-preview-09-2025',
    config: {
      responseModalities: [Modality.AUDIO],
      speechConfig: {
        voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } },
      },
      systemInstruction,
      outputAudioTranscription: {},
    },
    callbacks: {
      onopen: () => console.log("Live Session Opened"),
      onmessage: async (message: LiveServerMessage) => {
        if (message.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data) {
          callbacks.onAudioChunk?.(message.serverContent.modelTurn.parts[0].inlineData.data);
        }
        if (message.serverContent?.outputTranscription) {
          callbacks.onMessage?.(message.serverContent.outputTranscription.text);
        }
        if (message.serverContent?.interrupted) {
          callbacks.onInterrupted?.();
        }
      },
      onerror: (e) => console.error("Live Session Error:", e),
      onclose: () => callbacks.onClose?.(),
    },
  });
};

export function decodeAudio(base64: string) {
  const binaryString = atob(base64);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

export async function audioToBuffer(data: Uint8Array, ctx: AudioContext): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const buffer = ctx.createBuffer(1, dataInt16.length, 24000);
  const channelData = buffer.getChannelData(0);
  for (let i = 0; i < dataInt16.length; i++) {
    channelData[i] = dataInt16[i] / 32768.0;
  }
  return buffer;
}

export function encodeAudio(float32Array: Float32Array): string {
  const int16Array = new Int16Array(float32Array.length);
  for (let i = 0; i < float32Array.length; i++) {
    int16Array[i] = Math.max(-1, Math.min(1, float32Array[i])) * 32767;
  }
  const uint8Array = new Uint8Array(int16Array.buffer);
  let binary = '';
  for (let i = 0; i < uint8Array.length; i++) {
    binary += String.fromCharCode(uint8Array[i]);
  }
  return btoa(binary);
}
