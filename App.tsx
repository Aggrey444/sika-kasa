import React, { useState, useEffect } from 'react';
import { Wallet, Home, MessageSquareQuote, Volume2, HelpCircle } from 'lucide-react';
import { MainMenu } from './components/MainMenu.tsx';
import { VoiceRecorder } from './components/VoiceRecorder.tsx';
import { Dashboard } from './components/Dashboard.tsx';
import { TransactionList } from './components/TransactionList.tsx';
import { LiveAssistant } from './components/LiveAssistant.tsx';
import { subscribeToTransactions } from './services/firebase.ts';
import { Transaction } from './types.ts';
import { playTwiSpeech } from './services/geminiService.ts';

type View = 'menu' | 'record' | 'dashboard' | 'history';

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<View>('menu');
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [isLiveActive, setIsLiveActive] = useState(false);
  const [isAudioEnabled, setIsAudioEnabled] = useState(false);

  // Load Transactions
  useEffect(() => {
    const unsubscribe = subscribeToTransactions((data) => {
      setTransactions(data);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  // Financial Summary Helper for Assistant
  const getSummary = () => {
    const sales = transactions.filter(t => t.type === 'Sale').reduce((s, t) => s + t.amount, 0);
    const expenses = transactions.filter(t => t.type === 'Expense').reduce((s, t) => s + t.amount, 0);
    return `Total Sales: GHS ${sales}, Total Expenses: GHS ${expenses}, Profit: GHS ${sales - expenses}. User has ${transactions.length} transactions recorded.`;
  };

  // Manual Navigation Guidance
  useEffect(() => {
    if (!isAudioEnabled) return;

    const speakNavigation = async () => {
      if (currentView === 'menu') {
        await playTwiSpeech("Akwaaba. Sika Kasa nie. Sɛ wobɛtwerɛ sika a, mia baako. Sɛ wobɛhwɛ wo sika mu a, mia mmienu. Nneɛma a woatwerɛ, mia mmiɛnsa."); 
      } else if (currentView === 'record') {
        await playTwiSpeech("Kasa. Mia 'Mic' no. Ka sika a woatɔn, anaa deɛ woasɛe kyerɛ me.");
      } else if (currentView === 'dashboard') {
        await playTwiSpeech("Wo sika akontaabuo nyinaa nie.");
      } else if (currentView === 'history') {
        await playTwiSpeech("Hwɛ nneɛma a woatwerɛ atwam no.");
      }
    };

    const timer = setTimeout(() => {
      speakNavigation();
    }, 500);

    return () => clearTimeout(timer);
  }, [currentView, isAudioEnabled]);

  const handleMenuSelect = async (option: number) => {
    if (isAudioEnabled) {
      if (option === 1) await playTwiSpeech("Yoo, yɛretwerɛ sika.");
      if (option === 2) await playTwiSpeech("Yoo, yɛrehwɛ akontaabuo.");
      if (option === 3) await playTwiSpeech("Yoo, yɛrehwɛ abakɔsɛm.");
    }
    
    if (option === 1) setCurrentView('record');
    if (option === 2) setCurrentView('dashboard');
    if (option === 3) setCurrentView('history');
  };

  const handleEnableAudio = async () => {
    setIsAudioEnabled(true);
    // Initial greeting triggered on enabling
    await playTwiSpeech("Akwaaba. Audio no abue. Sɛ wobɛtwerɛ sika a, mia baako. Sɛ wobɛhwɛ wo sika mu a, mia mmienu. Nneɛma a woatwerɛ, mia mmiɛnsa.");
  };

  return (
    <div className="min-h-screen flex flex-col max-w-md mx-auto bg-white shadow-2xl overflow-hidden relative border-x border-gray-100">
      {/* Header */}
      <header className="bg-emerald-700 text-white p-4 sticky top-0 z-10 shadow-lg flex justify-between items-center">
        <div className="flex items-center gap-3 cursor-pointer" onClick={() => setCurrentView('menu')}>
          <div className="bg-white/20 p-2 rounded-xl">
            <Wallet className="w-6 h-6 text-emerald-100" />
          </div>
          <div>
            <h1 className="text-xl font-black leading-none tracking-tight uppercase">Sika Kasa</h1>
            <span className="text-[10px] text-emerald-200 font-bold uppercase tracking-widest opacity-80">Bookkeeping</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {!isAudioEnabled ? (
            <button 
              onClick={handleEnableAudio}
              className="bg-amber-500 text-white px-3 py-1.5 rounded-full text-[10px] font-black uppercase tracking-wider shadow-lg flex items-center gap-1.5 animate-bounce"
            >
              <Volume2 className="w-3.5 h-3.5" />
              Enable Sound
            </button>
          ) : (
            <button 
              onClick={() => setIsAudioEnabled(false)}
              className="bg-white/20 p-2.5 rounded-full transition-all active:scale-90"
              title="Mute App"
            >
              <Volume2 className="w-5 h-5" />
            </button>
          )}
          
          <button 
            onClick={() => setIsLiveActive(true)}
            className="bg-white/10 p-2.5 rounded-full hover:bg-white/20 transition-all active:scale-90 relative"
            title="Live Assistant"
          >
            <MessageSquareQuote className="w-5 h-5" />
            <span className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full border-2 border-emerald-700 animate-pulse"></span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto bg-gray-50 flex flex-col relative">
        
        {currentView === 'menu' && (
          <div className="flex-1 flex flex-col animate-fade-in">
            <MainMenu onSelect={handleMenuSelect} />
            <div className="p-4 mt-auto">
              <button 
                onClick={() => setIsLiveActive(true)}
                className="w-full py-5 bg-amber-50 text-amber-800 border-2 border-amber-200 rounded-[2rem] font-black text-lg flex items-center justify-center gap-3 shadow-md hover:bg-amber-100 transition-all active:scale-95"
              >
                <HelpCircle className="w-6 h-6" />
                BISA Mmoa (Live Help)
              </button>
            </div>
          </div>
        )}

        {currentView === 'record' && (
          <div className="flex-1 p-4 animate-fade-in">
            <VoiceRecorder 
              onTransactionComplete={() => setCurrentView('dashboard')}
              onCancel={() => setCurrentView('menu')}
              isAudioEnabled={isAudioEnabled}
            />
          </div>
        )}

        {currentView === 'dashboard' && (
          <div className="p-4 space-y-6 animate-fade-in">
             <div className="flex justify-between items-end px-1">
               <h2 className="text-2xl font-black text-gray-800">Sika Akontaabuo</h2>
               <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">Dashboard</span>
             </div>
             <Dashboard transactions={transactions} isLoading={loading} />
             <button 
               onClick={() => setCurrentView('menu')}
               className="w-full py-5 text-emerald-700 font-black mt-8 bg-emerald-50 rounded-[2rem] border-2 border-emerald-100 hover:bg-emerald-100 transition-all active:scale-95"
             >
               SAN KƆ AKYI
             </button>
          </div>
        )}

        {currentView === 'history' && (
          <div className="p-4 space-y-4 animate-fade-in flex flex-col h-full">
            <div className="flex justify-between items-end px-1">
               <h2 className="text-2xl font-black text-gray-800">Abakɔsɛm</h2>
               <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">History</span>
             </div>
            <div className="flex-1 overflow-y-auto pb-20">
               <TransactionList transactions={transactions} isLoading={loading} />
            </div>
            <button 
               onClick={() => setCurrentView('menu')}
               className="w-full py-5 text-emerald-700 font-black bg-emerald-50 rounded-[2rem] border-2 border-emerald-100 mt-4 active:scale-95 transition-all"
             >
               SAN KƆ AKYI
             </button>
          </div>
        )}
      </main>

      {/* Live Assistant Modal */}
      {isLiveActive && (
        <LiveAssistant 
          financialSummary={getSummary()} 
          onClose={() => setIsLiveActive(false)} 
        />
      )}
    </div>
  );
};

export default App;