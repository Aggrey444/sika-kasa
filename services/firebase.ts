import { initializeApp } from "firebase/app";
import { 
  getFirestore, 
  collection, 
  addDoc, 
  query, 
  orderBy, 
  onSnapshot, 
  serverTimestamp 
} from "firebase/firestore";
import { Transaction } from "../types.ts";

/**
 * Sensitive configuration is now sourced from environment variables.
 * Set these in your Netlify site settings to ensure the app functions in production.
 */
const firebaseConfig = {
  apiKey: process.env.FIREBASE_API_KEY || "",
  authDomain: "sika-kasa.firebaseapp.com",
  projectId: "sika-kasa",
  storageBucket: "sika-kasa.firebasestorage.app",
  messagingSenderId: "492470346320",
  appId: "1:492470346320:web:b4e617be8ce43629502755",
  measurementId: "G-TEL8YWQYQX"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const COLLECTION_NAME = 'transactions';

export const addTransaction = async (
  type: 'Sale' | 'Expense', 
  amount: number, 
  description: string, 
  category: string
) => {
  try {
    await addDoc(collection(db, COLLECTION_NAME), {
      type,
      amount,
      description,
      category,
      language: 'Translated from Twi',
      timestamp: serverTimestamp()
    });
    return true;
  } catch (error) {
    console.error("Error adding transaction: ", error);
    throw error;
  }
};

export const subscribeToTransactions = (callback: (data: Transaction[]) => void) => {
  const q = query(collection(db, COLLECTION_NAME), orderBy("timestamp", "desc"));
  return onSnapshot(q, (snapshot) => {
    const transactions: Transaction[] = [];
    snapshot.forEach((doc) => {
      transactions.push({ id: doc.id, ...doc.data() } as Transaction);
    });
    callback(transactions);
  });
};