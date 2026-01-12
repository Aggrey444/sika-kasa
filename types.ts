export interface Transaction {
  id?: string;
  type: 'Sale' | 'Expense';
  amount: number;
  description: string;
  category: string;
  timestamp: any; // Firestore Timestamp
  language: string;
  originalTwiAudio?: string; // Optional URL if we stored the audio
}

export interface VoiceAnalysisResult {
  transaction?: {
    type: 'Sale' | 'Expense';
    amount: number;
    description: string;
    category: string;
  };
  twiReply: string;
  intent: 'transaction' | 'summary' | 'unknown';
}
