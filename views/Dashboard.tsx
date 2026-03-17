
import React, { useState, useMemo, useEffect } from 'react';
import { CATEGORIES, MOCK_USER } from '../constants';
import { ReportCard } from '../components/ReportCard';
import { Filter, Search, Sparkles, TrendingUp, BarChart3, Users as UsersIcon, Activity } from 'lucide-react';
import { useApp } from '../App';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';

export const Dashboard: React.FC = () => {
  const { reports, setReports, config, currentUser, users, logs } = useApp();
  const navigate = useNavigate();
  const [selectedCategory, setSelectedCategory] = useState('Todos');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredReports = useMemo(() => {
    return reports.filter(r => {
      const matchesCategory = selectedCategory === 'Todos' || r.category === selectedCategory;
      const matchesSearch = r.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                            r.description.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCategory && matchesSearch;
    });
  }, [reports, selectedCategory, searchQuery]);

  const handleToggleFavorite = (id: string) => {
    setReports(reports.map(r => r.id === id ? { ...r, isFavorite: !r.isFavorite } : r));
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <section className="relative overflow-hidden rounded-3xl p-8 md:p-12 text-white shadow-2xl transition-all duration-500" style={{ backgroundColor: config.primaryColor }}>
        <div className="relative z-10 max-w-2xl">
          <div className="flex items-center gap-2 mb-4">
             <div className="px-3 py-1 bg-white/20 backdrop-blur-md rounded-full text-xs font-bold uppercase tracking-wider flex items-center gap-2">
               <Sparkles className="w-3 h-3 text-amber-300" /> 
               Hub de BI Ativo
             </div>
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold mb-4 leading-tight">
            Olá, {currentUser.name.split(' ')[0]}! Seu Hub de BI está pronto.
          </h1>
          <p className="text-indigo-100 text-lg mb-8 opacity-90">
            Acesse seus relatórios e acompanhe os indicadores de performance da sua empresa em tempo real.
          </p>
          <div className="flex flex-wrap gap-4">
            <button 
              onClick={() => navigate('/relatorios')}
              className="px-6 py-3 bg-white text-indigo-600 font-bold rounded-xl hover:shadow-xl transition-all flex items-center gap-2 active:scale-95" 
              style={{ color: config.primaryColor }}
            >
              Meus Relatórios
            </button>
          </div>
        </div>
        
        <div className="absolute top-0 right-0 w-1/3 h-full opacity-10 pointer-events-none">
          <TrendingUp className="w-full h-full text-white" strokeWidth={1} />
        </div>
      </section>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-white/60 dark:bg-slate-900/40 backdrop-blur-md p-6 rounded-3xl border border-slate-200/50 dark:border-slate-800/50 shadow-sm flex items-center gap-4"
        >
          <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 flex items-center justify-center text-indigo-500">
            <BarChart3 className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total de Relatórios</p>
            <p className="text-3xl font-black text-slate-900 dark:text-white mt-1">{reports.length}</p>
          </div>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-white/60 dark:bg-slate-900/40 backdrop-blur-md p-6 rounded-3xl border border-slate-200/50 dark:border-slate-800/50 shadow-sm flex items-center gap-4"
        >
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 flex items-center justify-center text-emerald-500">
            <Activity className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Relatórios Ativos</p>
            <p className="text-3xl font-black text-emerald-500 mt-1">
              {reports.filter(r => (r.accessCount || 0) > 0).length}
            </p>
          </div>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-white/60 dark:bg-slate-900/40 backdrop-blur-md p-6 rounded-3xl border border-slate-200/50 dark:border-slate-800/50 shadow-sm flex items-center gap-4"
        >
          <div className="w-12 h-12 rounded-2xl bg-sky-500/10 flex items-center justify-center text-sky-500">
            <UsersIcon className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Acessos ao Sistema</p>
            <p className="text-3xl font-black text-sky-500 mt-1">
              {logs.filter(l => l.type === 'LOGIN').length}
            </p>
          </div>
        </motion.div>
      </div>

      <div className="space-y-8">
        <div className="flex flex-col md:flex-row gap-6 items-center justify-between">
          <div className="flex items-center gap-2 overflow-x-auto pb-2 w-full md:w-auto custom-scrollbar">
            {CATEGORIES.map(cat => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-5 py-2.5 rounded-2xl text-sm font-bold whitespace-nowrap transition-all duration-300 backdrop-blur-md ${
                  selectedCategory === cat 
                    ? 'text-white shadow-xl scale-105' 
                    : 'bg-white/60 dark:bg-slate-900/60 text-slate-500 dark:text-slate-400 border border-slate-200/50 dark:border-slate-800/50 hover:bg-white dark:hover:bg-slate-800'
                }`}
                style={selectedCategory === cat ? { backgroundColor: config.primaryColor } : {}}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-80 group">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4 group-focus-within:text-indigo-500 transition-colors" />
            <input 
              type="text" 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Busca rápida..."
              className="w-full pl-12 pr-4 py-3.5 bg-white/60 dark:bg-slate-900/60 backdrop-blur-md border border-slate-200/50 dark:border-slate-800/50 rounded-[1.25rem] text-sm focus:ring-2 outline-none shadow-sm transition-all dark:text-white"
              style={{ '--tw-ring-color': config.primaryColor } as any}
            />
          </div>
        </div>

        <motion.div 
          layout
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8"
        >
          {filteredReports.map(report => (
            <ReportCard 
              key={report.id} 
              report={report} 
              onToggleFavorite={handleToggleFavorite} 
            />
          ))}
        </motion.div>

        {filteredReports.length === 0 && (
          <div className="py-32 text-center bg-slate-50 dark:bg-slate-900/50 rounded-[3rem] border-2 border-dashed border-slate-200 dark:border-slate-800">
            <div className="w-20 h-20 bg-white dark:bg-slate-800 rounded-full flex items-center justify-center mx-auto mb-6 shadow-xl">
               <Filter className="text-slate-400 w-10 h-10" />
            </div>
            <h3 className="text-2xl font-bold text-slate-800 dark:text-white">Nenhum relatório encontrado</h3>
            <p className="text-slate-500 mt-2 max-w-xs mx-auto">Tente ajustar seus filtros ou termos de busca para encontrar o que precisa.</p>
          </div>
        )}
      </div>
    </div>
  );
};
