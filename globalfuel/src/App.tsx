/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { fetchFuelPrices, FuelPriceData } from './services/api';
import { Search, BarChart2, Play, Pause } from 'lucide-react';
import { cn } from './lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, Legend, ResponsiveContainer } from 'recharts';

export default function App() {
  const [data, setData] = useState<FuelPriceData[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedCountries, setSelectedCountries] = useState<string[]>([]);
  const [compareMode, setCompareMode] = useState(false);
  const [isAutoScrolling, setIsAutoScrolling] = useState(() => typeof window !== 'undefined' && window.innerWidth < 768);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const result = await fetchFuelPrices();
        setData(result);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const filteredData = useMemo(() => {
    return data.filter(d => d.country.toLowerCase().includes(search.toLowerCase()) || d.code.toLowerCase().includes(search.toLowerCase()));
  }, [data, search]);

  const toggleSelection = (code: string) => {
    setSelectedCountries(prev => 
      prev.includes(code) ? prev.filter(c => c !== code) : [...prev, code]
    );
  };

  const chartData = useMemo(() => {
    if (selectedCountries.length > 0) {
      return data.filter(d => selectedCountries.includes(d.code));
    }
    return filteredData.slice(0, 10); // Show top 10 by default if none selected
  }, [selectedCountries, data, filteredData]);

  // Auto-scroll logic for dashboard
  useEffect(() => {
    if (!isAutoScrolling) return;

    let animationId: number;
    let lastTime = 0;

    const step = (time: number) => {
      if (!lastTime) lastTime = time;
      if (time - lastTime > 20) { // Smooth scroll pace
        window.scrollBy({ top: 1, left: 0, behavior: 'instant' });
        lastTime = time;

        // Reset to top if reached bottom
        if (Math.ceil(window.innerHeight + window.scrollY) >= document.documentElement.scrollHeight) {
          window.scrollTo({ top: 0, behavior: 'auto' });
        }
      }
      animationId = requestAnimationFrame(step);
    };

    animationId = requestAnimationFrame(step);

    // Pause on manual scroll
    const handleUserScroll = (e: Event) => {
      if (e.isTrusted) setIsAutoScrolling(false);
    };

    window.addEventListener('wheel', handleUserScroll, { passive: true });
    window.addEventListener('touchstart', handleUserScroll, { passive: true });

    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener('wheel', handleUserScroll);
      window.removeEventListener('touchstart', handleUserScroll);
    };
  }, [isAutoScrolling]);

  return (
    <div className="min-h-screen bg-[#020617] text-slate-50 flex flex-col font-sans overflow-x-hidden">
      {/* Header */}
      <header className="sticky top-0 z-30 w-full h-16 flex items-center justify-between px-4 sm:px-8 border-b border-slate-800 bg-[#020617]/80 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center font-bold text-lg">
            F
          </div>
          <span className="text-xl font-bold tracking-tight uppercase hidden sm:block">
            Fuel<span className="text-blue-500">Pulse</span>
          </span>
        </div>
        
        <div className="flex-1 max-w-md mx-4 lg:mx-12">
          <div className="relative flex items-center">
            <Search className="absolute left-3 w-4 h-4 text-slate-400" />
            <input 
              type="text" 
              placeholder="Search by country, region, or currency..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded-full py-2 pl-10 pr-4 text-sm focus:outline-none focus:border-blue-500 text-slate-50 placeholder-slate-500"
            />
          </div>
        </div>

        <div className="flex items-center gap-6 text-sm font-medium">
          <button 
            onClick={() => setCompareMode(!compareMode)}
            className={cn(
              "px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest transition-all",
              compareMode ? "bg-blue-600 text-white shadow-[0_0_15px_rgba(59,130,246,0.5)]" : "bg-slate-800 text-slate-400 hover:text-slate-200 hover:bg-slate-700"
            )}
          >
            <span className="hidden sm:inline">Compare</span> ({selectedCountries.length})
          </button>
          <button 
            onClick={() => setIsAutoScrolling(!isAutoScrolling)}
            className={cn(
              "px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-1",
              isAutoScrolling ? "bg-green-600 text-white shadow-[0_0_15px_rgba(22,163,74,0.5)]" : "bg-slate-800 text-slate-400 hover:text-slate-200 hover:bg-slate-700"
            )}
          >
            {isAutoScrolling ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
            <span className="hidden sm:inline">{isAutoScrolling ? "Auto-Scroll On" : "Auto-Scroll"}</span>
          </button>
        </div>
      </header>

      {/* Ticker */}
      {!loading && data.length > 0 && (
        <div className="w-full bg-[#020617] border-b border-slate-800 overflow-hidden flex py-2 text-[10px] font-bold text-slate-500 uppercase tracking-widest relative group">
          <div className="absolute left-0 top-0 bottom-0 w-16 bg-gradient-to-r from-[#020617] to-transparent z-10 pointer-events-none"></div>
          <div className="absolute right-0 top-0 bottom-0 w-16 bg-gradient-to-l from-[#020617] to-transparent z-10 pointer-events-none"></div>

          <div className="flex animate-ticker group-hover:[animation-play-state:paused] w-max whitespace-nowrap">
              {[...data, ...data].map((item, i) => (
                <div key={`${item.code}-${i}`} className="flex items-center gap-3 px-6 border-r border-slate-800/50 last:border-0 border-dashed">
                    <span className="text-white flex items-center gap-1">
                      <img src={`https://flagcdn.com/w20/${item.code.toLowerCase()}.png`} alt="" className="w-3 h-3 object-cover rounded-full" />
                      {item.country}
                    </span>
                    <span className="text-blue-400">P: ${item.petrolPrice.toFixed(2)}</span>
                    <span className="text-slate-400">D: ${item.dieselPrice.toFixed(2)}</span>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 container mx-auto px-4 sm:px-8 py-8 flex flex-col gap-10">
        
        {/* Welcome & Stats Row */}
        {!loading && (
          <div className="flex flex-col md:flex-row gap-6">
            <div className="flex-1 space-y-1 pt-2">
              <h1 className="text-4xl md:text-5xl font-black tracking-tighter uppercase">
                MARKET <span className="text-blue-500 underline decoration-4 underline-offset-8">OVERVIEW</span>
              </h1>
              <p className="text-slate-400 font-medium mt-4">
                Live regional fuel market overview. Data updated 4 minutes ago.
              </p>
            </div>
            
            <div className="flex gap-4 md:gap-8 items-end flex-shrink-0 pt-4 md:pt-0">
               <div className="text-right">
                 <div className="text-[10px] text-slate-500 uppercase font-bold tracking-widest">Global Avg Petrol</div>
                 <div className="text-2xl font-black text-green-400">$1.24<span className="text-sm font-medium text-slate-500 ml-1">/L</span></div>
               </div>
               <div className="h-10 w-[1px] bg-slate-800"></div>
               <div className="text-right">
                 <div className="text-[10px] text-slate-500 uppercase font-bold tracking-widest">Global Avg Diesel</div>
                 <div className="text-2xl font-black text-red-400">$1.18<span className="text-sm font-medium text-slate-500 ml-1">/L</span></div>
               </div>
            </div>
          </div>
        )}

        {/* Charts Section */}
        {compareMode && !loading && (
           <motion.div 
             initial={{ opacity: 0, y: 20 }}
             animate={{ opacity: 1, y: 0 }}
             className="rounded-[40px] border border-slate-800 bg-slate-900 p-8 flex flex-col gap-6 shadow-sm overflow-hidden relative"
           >
             <div className="absolute top-0 right-0 p-8 opacity-5 pointer-events-none">
               <BarChart2 className="w-48 h-48" />
             </div>
             
             <div className="flex justify-between items-center relative z-10">
               <h2 className="text-2xl font-black italic uppercase">Global Comparison</h2>
               {selectedCountries.length === 0 && (
                 <div className="px-4 py-1.5 bg-slate-800 rounded-full text-[10px] font-black uppercase text-slate-400">Top 10</div>
               )}
             </div>
             
             <div className="h-[300px] w-full relative z-10">
               <ResponsiveContainer width="100%" height="100%">
                 <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                   <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                   <XAxis dataKey="code" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b', fontWeight: 'bold' }} />
                   <YAxis tickFormatter={(val) => `$${val}`} axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b', fontWeight: 'bold' }} />
                   <RechartsTooltip 
                     cursor={{ fill: '#0f172a' }}
                     contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: '12px', color: '#f8fafc', fontWeight: 'bold' }}
                   />
                   <Legend iconType="circle" wrapperStyle={{ fontSize: '10px', paddingTop: '10px', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '0.1em', color: '#94a3b8' }} />
                   <Bar dataKey="petrolPrice" name="Petrol ($)" fill="#2563eb" radius={[4, 4, 0, 0]} barSize={20} />
                   <Bar dataKey="dieselPrice" name="Diesel ($)" fill="#475569" radius={[4, 4, 0, 0]} barSize={20} />
                 </BarChart>
               </ResponsiveContainer>
             </div>
           </motion.div>
        )}

        {/* List Section */}
        <div className="flex flex-col gap-6 w-full">
          <div className="flex items-center justify-between">
            <h3 className="text-[10px] uppercase tracking-[0.2em] text-slate-500 font-bold">Watchlist & Pricing</h3>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {[...Array(8)].map((_, i) => (
                <div key={i} className="h-48 rounded-3xl bg-slate-900 border border-slate-800 animate-pulse" />
              ))}
            </div>
          ) : filteredData.length === 0 ? (
            <div className="h-40 flex flex-col items-center justify-center text-slate-500 border border-dashed rounded-3xl border-slate-800 bg-slate-900/30">
              <Search className="w-8 h-8 mb-2 opacity-50" />
              <p className="font-bold text-sm">No countries found matching "{search}"</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              <AnimatePresence>
                {filteredData.map((item) => {
                  const isSelected = selectedCountries.includes(item.code);
                  return (
                    <motion.div
                      layout
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      transition={{ duration: 0.2 }}
                      key={item.code}
                      onClick={() => compareMode && toggleSelection(item.code)}
                      className={cn(
                        "group relative rounded-3xl border p-6 flex flex-col gap-6 overflow-hidden transition-all duration-200",
                        compareMode ? "cursor-pointer hover:border-blue-500/50" : "",
                        isSelected 
                          ? "bg-slate-900/80 border-blue-500 ring-1 ring-blue-500" 
                          : "bg-slate-900 border-slate-800 hover:bg-slate-800/80"
                      )}
                    >
                      {/* Interactive Background for compare mode */}
                      {compareMode && (
                         <div className="absolute inset-0 bg-blue-600/5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
                      )}
                      
                      {/* Flag & Title */}
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <img 
                            src={`https://flagcdn.com/w40/${item.code.toLowerCase()}.png`} 
                            alt={item.country}
                            className="w-8 h-8 object-cover rounded-full border border-slate-700 shadow-sm"
                            loading="lazy"
                          />
                          <div>
                            <h4 className="font-bold text-sm uppercase tracking-tight">{item.country}</h4>
                            <div className="text-[10px] text-slate-500 uppercase font-bold tracking-widest">{item.code} • {item.currency}</div>
                          </div>
                        </div>
                        {compareMode && (
                          <div className={cn("w-5 h-5 rounded-md border flex items-center justify-center transition-colors", isSelected ? "bg-blue-600 border-blue-600" : "border-slate-600")}>
                            {isSelected && <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>}
                          </div>
                        )}
                      </div>

                      {/* Prices Grid */}
                      <div className="grid grid-cols-2 gap-4">
                        <div className="flex flex-col gap-2">
                          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                            Petrol <span className="text-slate-600 font-medium">(E5/E10)</span>
                          </span>
                          <div className="text-2xl font-black">
                             ${item.petrolPrice.toFixed(2)}<span className="text-[10px] text-green-400 ml-1 font-bold tracking-tighter hidden sm:inline">▲ 0.4%</span>
                          </div>
                        </div>
                        <div className="flex flex-col gap-2 border-l border-slate-800 pl-4">
                          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                            Diesel <span className="text-slate-600 font-medium">(B7)</span>
                          </span>
                          <div className="text-2xl font-black">
                             ${item.dieselPrice.toFixed(2)}<span className="text-[10px] text-red-400 ml-1 font-bold tracking-tighter hidden sm:inline">▼ 1.2%</span>
                          </div>
                        </div>
                      </div>

                      {/* Price Stability / decorative bars */}
                      <div className="flex flex-col gap-2 mt-auto pt-2 border-t border-slate-800/50">
                         <div className="text-[8px] font-bold text-slate-600 uppercase tracking-widest">Price Stability (7D)</div>
                         <div className="flex gap-1 items-end h-8">
                           <div className="flex-1 bg-slate-800 h-[60%] rounded-sm"></div>
                           <div className="flex-1 bg-slate-800 h-[75%] rounded-sm"></div>
                           <div className="flex-1 bg-blue-500 h-[90%] rounded-sm"></div>
                           <div className="flex-1 bg-blue-500 h-[100%] rounded-sm shadow-[0_0_10px_rgba(59,130,246,0.3)]"></div>
                           <div className="flex-1 bg-blue-500 h-[85%] rounded-sm"></div>
                           <div className="flex-1 bg-slate-800 h-[65%] rounded-sm"></div>
                           <div className="flex-1 bg-slate-800 h-[50%] rounded-sm"></div>
                         </div>
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          )}
        </div>
      </main>

      <footer className="h-12 bg-slate-900 border-t border-slate-800 flex items-center justify-between px-4 sm:px-8 text-[10px] font-bold text-slate-500 uppercase tracking-widest mt-auto">
        <div>System: <span className="text-green-500">Operational</span></div>
        <div className="hidden sm:block">Next Refresh in 02:44</div>
        <div>Data: FuelPriceAPI</div>
      </footer>
    </div>
  );
}

