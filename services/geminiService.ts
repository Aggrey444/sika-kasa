import { GoogleGenAI, Type, Modality } from "@google/genai";
import { VoiceAnalysisResult } from "../types.ts";

// NOTE: In a production app, do NOT hardcode API keys on the client.
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// Singleton AudioContext
let audioContext: AudioContext | null = null;

// Audio Cache to store common navigation phrases
const audioCache: Map<string, AudioBuffer> = new Map();

// Helper to convert blob to base64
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

/**
 * Analyzes Twi voice note to extract transaction details.
 */
export const analyzeVoiceNote = async (audioBlob: Blob): Promise<VoiceAnalysisResult> => {
  const base64Audio = await blobToBase64(audioBlob);

  const model = "gemini-2.5-flash";
  
  const responseSchema = {
    type: Type.OBJECT,
    properties: {
      intent: {
        type: Type.STRING,
        enum: ["transaction", "summary", "unknown"],
        description: "Whether the user wants to record a transaction, asking for a summary, or something else."
      },
      transaction: {
        type: Type.OBJECT,
        nullable: true,
        properties: {
          type: { type: Type.STRING, enum: ["Sale", "Expense"] },
          amount: { type: Type.NUMBER },
          description: { type: Type.STRING, description: "Description in English (e.g., Sold Water, Bought Rice)" },
          category: { type: Type.STRING, description: "One word category e.g. Food, Transport, Inventory, Utilities, General" }
        }
      },
      twiReply: {
        type: Type.STRING,
        description: "A friendly, natural response in Twi language confirming the action."
      }
    },
    required: ["intent", "twiReply"]
  };

  const systemInstruction = `
  You are 'Sika Kasa', a friendly Ghanaian bookkeeping assistant for market traders.
  **Language Mode:** Authentic Asante Twi (Gua so Kasatɔ) mixed with English (Code-switching).
  
  **OBJECTIVE:**
  Listen to the user's voice note, identify if it is a **Sale (Revenue)** or **Expense (Cost)**, extract the amount and item, and generate a natural Twi verification response.

  **1. UNDERSTANDING THE USER (Input Analysis)**
  The user is likely a trader. They will speak fast and use Twi/English mix.
  
  *   **Keywords for SALE (Sika aba / Income):**
      *   "Matɔn" (I have sold)
      *   "M'anya" (I have got)
      *   "M'aware gua" (I have traded)
      *   "Sika aba" (Money has come)
      *   "Customer bɛtɔɔ" (Customer bought)
      *   Simple phrasing: "Rice 50 cedis" (implies sale if context suggests).

  *   **Keywords for EXPENSE (Sika kɔɔ / Cost):**
      *   "Matɔ" (I have bought - distinct from Matɔn)
      *   "Mebɔɔ ka" (I incurred debt/cost)
      *   "Metuaa" (I paid)
      *   "Mede sika kɔɔ" (I took money to...)
      *   "Fare", "Transport", "Credit", "Lorry fare".

  *   **Handling Ambiguity:**
      *   If the user just says "Rice 50", assume **Sale** unless they use words like "kɔtɔɔ" (went to buy).
      *   If the user says "Transport 20", assume **Expense**.

  **2. GENERATING THE RESPONSE (twiReply)**
  *   **Style:** Conversational, polite, but direct. Market style.
  *   **Structure:**
      1.  **Acknowledge:** "Mate" (I hear) or "Yoo" (Okay).
      2.  **Verify Details:** "Wose... [Action] [Item] [Amount]."
      3.  **Instruction:** "Sɛ ɛyɛ a, mia 'Yoo'. Sɛ ɛnyɛ a, mia 'San yɛ'."

  **EXAMPLES:**

  *   **User:** "Matɔn nsuo 50 cedis."
      *   **Analysis:** Type: Sale, Amount: 50, Desc: Sold water
      *   **Reply:** "Mate. Wose woatɔn nsuo GHS 50. Sɛ ɛyɛ a, mia 'Yoo'. Sɛ ɛnyɛ a, mia 'San yɛ'."

  *   **User:** "Mede 20 cedis tɔɔ credit."
      *   **Analysis:** Type: Expense, Amount: 20, Desc: Bought airtime
      *   **Reply:** "Yoo. Wose wode GHS 20 tɔɔ credit. Sɛ ɛyɛ a, mia 'Yoo'. Sɛ ɛnyɛ a, mia 'San yɛ'."

  *   **User:** "M'aware gua ɛnnɛ. Manya 500 cedis wɔ rice ho."
      *   **Analysis:** Type: Sale, Amount: 500, Desc: Rice sales
      *   **Reply:** "Mate. Wose woatɔn rice GHS 500. Sɛ ɛyɛ a, mia 'Yoo'. Sɛ ɛnyɛ a, mia 'San yɛ'."

  *   **User (Unclear/Noise):** "..." or "Kasa..."
      *   **Intent:** unknown
      *   **Reply:** "Mepa wo kyɛw, mante aseɛ yie. San ka no bio." (Please, I didn't understand well. Say it again.)
  `;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: {
        parts: [
          { inlineData: { mimeType: audioBlob.type || "audio/webm", data: base64Audio } },
          { text: "Analyze this Twi voice note." }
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
      twiReply: "Mepa wo kyɛw, network no anyɛ yie. San bɔ mmɔden bio."
    };
  }
};

/**
 * Generates Twi speech from text using Gemini TTS.
 * Returns a Promise that resolves when the audio finishes playing.
 */
export const playTwiSpeech = async (text: string): Promise<void> => {
  try {
    if (!audioContext) {
      audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    }

    let audioBuffer = audioCache.get(text);

    if (!audioBuffer) {
      console.log("Generating TTS for:", text);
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
      const sourceSampleRate = 24000;

      audioBuffer = audioContext.createBuffer(1, pcmData.length, sourceSampleRate);
      const channelData = audioBuffer.getChannelData(0);
      for (let i = 0; i < pcmData.length; i++) {
        channelData[i] = pcmData[i] / 32768.0;
      }
      
      // Cache the buffer
      audioCache.set(text, audioBuffer);
    } else {
      console.log("Playing cached TTS for:", text);
    }

    // Play Audio
    return new Promise((resolve) => {
      if (!audioContext) return resolve();
      const source = audioContext.createBufferSource();
      source.buffer = audioBuffer!;
      source.connect(audioContext.destination);
      source.onended = () => resolve();
      source.start(0);
    });

  } catch (error) {
    console.error("TTS Error:", error);
  }
};