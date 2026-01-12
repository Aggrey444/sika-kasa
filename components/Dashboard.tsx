import React from 'react';
import { Transaction } from '../types';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import { ArrowUpCircle, ArrowDownCircle, Wallet } from 'lucide-react';

interface DashboardProps {
  transactions: Transaction[];
  isLoading: boolean;
}

export const Dashboard: React.FC<DashboardProps> = ({ transactions, isLoading }) => {
  if (isLoading) return <div className="p-10 text-center text-gray-400">Loading data...</div>;

  const totalSales = transactions
    .filter(t => t.type === 'Sale')
    .reduce((sum, t) => sum + t.amount, 0);

  const totalExpenses = transactions
    .filter(t => t.type === 'Expense')
    .reduce((sum, t) => sum + t.amount, 0);

  const balance = totalSales - totalExpenses;

  const chartData = [
    { name: 'Sales', value: totalSales },
    { name: 'Expenses', value: totalExpenses },
  ];

  const COLORS = ['#10B981', '#EF4444']; // Emerald-500, Red-500

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-emerald-50 p-4 rounded-xl border border-emerald-100">
          <div className="flex items-center gap-2 text-emerald-800 mb-1">
            <ArrowUpCircle className="w-4 h-4" />
            <span className="text-sm font-semibold">Sales</span>
          </div>
          <p className="text-2xl font-bold text-emerald-700">GHS {totalSales.toFixed(2)}</p>
        </div>

        <div className="bg-red-50 p-4 rounded-xl border border-red-100">
          <div className="flex items-center gap-2 text-red-800 mb-1">
            <ArrowDownCircle className="w-4 h-4" />
            <span className="text-sm font-semibold">Expenses</span>
          </div>
          <p className="text-2xl font-bold text-red-700">GHS {totalExpenses.toFixed(2)}</p>
        </div>
      </div>

      {/* Balance Card */}
      <div className="bg-gradient-to-r from-gray-900 to-gray-800 text-white p-6 rounded-2xl shadow-lg relative overflow-hidden">
        <div className="relative z-10">
          <div className="flex items-center gap-2 mb-2 opacity-80">
            <Wallet className="w-5 h-5" />
            <span className="text-sm font-medium">Net Profit / Loss</span>
          </div>
          <p className={`text-4xl font-bold ${balance >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
            GHS {balance.toFixed(2)}
          </p>
        </div>
        <div className="absolute right-0 top-0 opacity-5 w-32 h-32 -mr-8 -mt-8 bg-white rounded-full blur-2xl"></div>
      </div>

      {/* Chart */}
      <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 h-64">
        <h3 className="text-sm font-bold text-gray-600 mb-2">Income vs Expense</h3>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={chartData}
              cx="50%"
              cy="50%"
              innerRadius={60}
              outerRadius={80}
              paddingAngle={5}
              dataKey="value"
            >
              {chartData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip formatter={(value: number) => `GHS ${value}`} />
            <Legend verticalAlign="bottom" height={36}/>
          </PieChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};
