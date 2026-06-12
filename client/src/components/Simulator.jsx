import React, { useState } from 'react';
import axios from 'axios';
import { Sparkles, ArrowRight, Loader2, LineChart as ChartIcon, Code, Info } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';

export default function Simulator({ activities, userProfile }) {
  const [scenario, setScenario] = useState('');
  const [simulationData, setSimulationData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const runSimulation = async (e) => {
    e.preventDefault();
    if (!scenario || activities.length === 0) {
      setError('You must input a "What-If" scenario and have at least one Productivity Log entry to simulate the future.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const res = await axios.post('http://localhost:5001/api/simulate', {
        scenario,
        userProfile,
        activitiesContext: activities.slice(-7)
      });
      setSimulationData(res.data);
    } catch (err) {
      const msg = err.response?.data?.error || 'AI Simulation failed. Please check your network connection.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full pb-16 font-sans">
      <header className="mb-10">
        <h2 className="text-4xl font-extrabold tracking-tight text-white flex items-center space-x-3 mb-2">
          <Sparkles className="text-[#ff00a0]" size={40} />
          <span>Predict Your Future</span>
        </h2>
        <p className="text-gray-400 mt-2 text-lg font-medium flex items-center">
          <Info className="mr-2 text-blue-400 shrink-0" size={18} />
          Ask the AI what would happen to your productivity if you changed a habit (e.g., "What if I get 8 hours of sleep?").
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-8">
          <form className="bg-black/60 border border-white/10 p-8 rounded-3xl mb-8 flex flex-col md:flex-row space-y-4 md:space-y-0 md:space-x-4 backdrop-blur-2xl shadow-2xl relative overflow-hidden" onSubmit={runSimulation}>
            <div className="absolute top-0 right-0 w-32 h-32 bg-[#ff00a0]/10 rounded-full blur-[60px] pointer-events-none"></div>
            <input 
              type="text" 
              placeholder='Try typing: "What if I completely cut out social media?"' 
              className="flex-1 bg-black/80 border border-white/20 rounded-xl px-5 py-4 text-white focus:outline-none focus:border-[#ff00a0] text-lg font-medium relative z-10"
              value={scenario}
              onChange={e => setScenario(e.target.value)}
            />
            <button 
              type="submit" 
              disabled={loading}
              className="bg-[#ff00a0] hover:bg-[#ff00a0]/80 text-white rounded-xl px-8 py-4 font-extrabold text-lg transition-all flex items-center justify-center space-x-2 shadow-[0_0_20px_rgba(255,0,160,0.4)] disabled:opacity-50 relative z-10"
            >
              {loading ? <Loader2 className="animate-spin text-white" size={24} /> : <ArrowRight size={24} />}
              <span>{loading ? 'Thinking...' : 'Simulate Future'}</span>
            </button>
          </form>

          {error && (
            <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-500 mb-6 font-bold text-sm flex items-center">
              <Info className="mr-2" size={16}/> {error}
            </div>
          )}

          {simulationData ? (
             <div className="p-8 rounded-3xl bg-black/60 border border-white/5 shadow-2xl h-[500px] backdrop-blur-xl relative overflow-hidden">
               <div className="absolute bottom-0 left-0 w-64 h-64 bg-[#00ff9d]/5 rounded-full blur-[80px]"></div>
               <div className="absolute top-0 right-0 w-64 h-64 bg-[#ff00a0]/5 rounded-full blur-[80px]"></div>
               <h3 className="text-xl font-bold mb-6 text-white absolute top-6 left-8 z-20">Simulation Results (7 Days Forecast)</h3>
               <div className="mt-8 h-full w-full">
                 <ResponsiveContainer width="100%" height="90%" className="relative z-10">
                   <LineChart data={simulationData.chartData} margin={{ top: 30, right: 30, left: 0, bottom: 20 }}>
                     <CartesianGrid strokeDasharray="3 3" stroke="#222" vertical={false} />
                     <XAxis dataKey="day" stroke="#555" tick={{fill: '#888', fontSize: 13, fontWeight: 'bold'}} axisLine={false} tickLine={false}/>
                     <YAxis stroke="#555" tick={{fill: '#888', fontSize: 13, fontWeight: 'bold'}} axisLine={false} tickLine={false}/>
                     <Tooltip contentStyle={{ backgroundColor: '#111', borderColor: '#333', borderRadius: '12px', color: '#fff' }}/>
                     <Legend wrapperStyle={{ paddingTop: '20px', fontWeight: 'bold', fontSize: '13px', color: '#fff' }}/>
                     <Line type="monotone" dataKey="before" stroke="#444" strokeWidth={3} strokeDasharray="5 5" name="Your Current Speed" />
                     <Line type="monotone" dataKey="after" stroke="#00ff9d" strokeWidth={4} name="Predicted Speed (If you change)" activeDot={{ r: 8, fill: '#ff00a0', stroke: '#ff00a0' }} />
                   </LineChart>
                 </ResponsiveContainer>
               </div>
             </div>
          ) : (
            <div className="h-80 flex flex-col justify-center items-center border-2 border-dashed border-gray-700 rounded-3xl bg-black/50 shadow-inner">
              <ChartIcon className="text-gray-600 mb-4" size={56} />
              <p className="text-gray-400 font-bold text-center px-4 max-w-lg text-lg">
                Enter a hypothetical scenario in the box above to see how it would affect your future output!
              </p>
            </div>
          )}
        </div>

        {/* AI Analytics Panel */}
        <div className="lg:col-span-4 h-full">
           {simulationData && (
             <div className="p-8 rounded-3xl bg-black/60 border border-[#ff00a0]/30 shadow-[0_10px_40px_rgba(255,0,160,0.15)] backdrop-blur-xl h-full flex flex-col relative overflow-hidden">
               <div className="absolute top-0 right-0 p-4">
                 <div className="bg-[#ff00a0]/20 text-[#ff00a0] px-4 py-2 rounded-xl font-black text-2xl border border-[#ff00a0]/30 shadow-glow">
                   +{simulationData.improvementPercentage || 0}%
                 </div>
               </div>
               <h3 className="text-2xl font-black text-[#ff00a0] mb-6 flex items-center space-x-3">
                 <Code size={28} />
                 <span>AI Assessment</span>
               </h3>
               <p className="text-gray-200 text-lg font-medium leading-relaxed mb-8">{simulationData.explanation}</p>
               
               <div className="mt-auto p-4 bg-white/5 border border-white/10 rounded-2xl">
                 <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">Verdict</h4>
                 <p className="text-[#00ff9d] font-black text-xl">
                   {simulationData.improvementPercentage > 20 ? '🔥 Massive Growth Potential' : '📈 Steady Improvement'}
                 </p>
               </div>
             </div>
           )}
        </div>

      </div>
    </div>
  );
}
