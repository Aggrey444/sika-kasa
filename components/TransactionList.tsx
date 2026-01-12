import React from 'react';
import { Transaction } from '../types';
import { ArrowUpRight, ArrowDownLeft, Calendar } from 'lucide-react';

interface TransactionListProps {
  transactions: Transaction[];
  isLoading: boolean;
}

export const TransactionList: React.FC<TransactionListProps> = ({ transactions, isLoading }) => {
  if (isLoading) return <div className="p-4 text-center text-gray-400">Loading history...</div>;
  
  if (transactions.length === 0) {
    return (
      <div className="p-8 text-center bg-gray-50 rounded-xl border border-dashed border-gray-300">
        <p className="text-gray-500">No transactions recorded yet.</p>
        <p className="text-sm text-gray-400 mt-1">Start by recording a voice note.</p>
      </div>
    );
  }

  const formatDate = (timestamp: any) => {
    if (!timestamp) return 'Just now';
    // Handle Firestore Timestamp
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return new Intl.DateTimeFormat('en-GH', { 
      month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' 
    }).format(date);
  };

  return (
    <div className="space-y-3">
      {transactions.map((t, index) => (
        <div key={t.id || index} className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
              t.type === 'Sale' ? 'bg-emerald-100 text-emerald-600' : 'bg-red-100 text-red-600'
            }`}>
              {t.type === 'Sale' ? <ArrowUpRight className="w-5 h-5" /> : <ArrowDownLeft className="w-5 h-5" />}
            </div>
            <div>
              <p className="font-semibold text-gray-800">{t.description}</p>
              <div className="flex items-center gap-2 text-xs text-gray-500 mt-0.5">
                <span className="bg-gray-100 px-1.5 py-0.5 rounded text-gray-600 uppercase tracking-wide text-[10px] font-bold">
                  {t.category || 'General'}
                </span>
                <span className="flex items-center gap-1">
                  <Calendar className="w-3 h-3" />
                  {formatDate(t.timestamp)}
                </span>
              </div>
            </div>
          </div>
          <div className="text-right">
             <p className={`font-bold ${t.type === 'Sale' ? 'text-emerald-600' : 'text-red-600'}`}>
               {t.type === 'Sale' ? '+' : '-'} GHS {t.amount}
             </p>
             <p className="text-[10px] text-gray-400 italic">Transcribed</p>
          </div>
        </div>
      ))}
    </div>
  );
};
