import React from 'react';
import { Mic, LayoutDashboard, History } from 'lucide-react';

interface MainMenuProps {
  onSelect: (option: number) => void;
}

export const MainMenu: React.FC<MainMenuProps> = ({ onSelect }) => {
  return (
    <div className="flex flex-col gap-6 p-6 h-full justify-center">
      <div className="text-center mb-4 space-y-1">
        <h2 className="text-3xl font-black text-gray-900 tracking-tighter uppercase">Paw Opul</h2>
        <p className="text-gray-400 font-bold text-[10px] tracking-[0.2em] uppercase">Select an Option</p>
      </div>

      <button
        onClick={() => onSelect(1)}
        className="flex items-center gap-5 bg-emerald-600 text-white p-7 rounded-[2rem] shadow-2xl hover:bg-emerald-700 transition-all active:scale-95 group relative overflow-hidden"
      >
        <div className="bg-white text-emerald-800 font-black w-14 h-14 rounded-full flex items-center justify-center text-3xl shadow-inner group-hover:scale-110 transition-transform">
          1
        </div>
        <div className="text-left">
          <div className="flex items-center gap-2">
            <Mic className="w-5 h-5 text-emerald-200" />
            <span className="text-2xl font-black tracking-tight uppercase">Twerɛ Sika</span>
          </div>
          <span className="text-emerald-100 text-xs font-bold opacity-80 uppercase tracking-widest">Record (Mia Baako)</span>
        </div>
        <div className="absolute right-[-10px] top-[-10px] opacity-10 bg-white w-20 h-20 rounded-full blur-xl"></div>
      </button>

      <button
        onClick={() => onSelect(2)}
        className="flex items-center gap-5 bg-white text-gray-900 p-7 rounded-[2rem] shadow-xl border-4 border-gray-100 hover:border-emerald-100 transition-all active:scale-95 group"
      >
        <div className="bg-gray-100 text-gray-900 font-black w-14 h-14 rounded-full flex items-center justify-center text-3xl group-hover:bg-emerald-100 group-hover:text-emerald-600 transition-colors">
          2
        </div>
        <div className="text-left">
          <div className="flex items-center gap-2">
            <LayoutDashboard className="w-5 h-5 text-emerald-600" />
            <span className="text-2xl font-black tracking-tight uppercase">Sika Akonta</span>
          </div>
          <span className="text-gray-400 text-xs font-bold uppercase tracking-widest">Dashboard (Mia Mmienu)</span>
        </div>
      </button>

      <button
        onClick={() => onSelect(3)}
        className="flex items-center gap-5 bg-white text-gray-900 p-7 rounded-[2rem] shadow-xl border-4 border-gray-100 hover:border-emerald-100 transition-all active:scale-95 group"
      >
        <div className="bg-gray-100 text-gray-900 font-black w-14 h-14 rounded-full flex items-center justify-center text-3xl group-hover:bg-emerald-100 group-hover:text-emerald-600 transition-colors">
          3
        </div>
        <div className="text-left">
          <div className="flex items-center gap-2">
            <History className="w-5 h-5 text-emerald-600" />
            <span className="text-2xl font-black tracking-tight uppercase">Abakɔsɛm</span>
          </div>
          <span className="text-gray-400 text-xs font-bold uppercase tracking-widest">History (Mia Mmiɛnsa)</span>
        </div>
      </button>
    </div>
  );
};