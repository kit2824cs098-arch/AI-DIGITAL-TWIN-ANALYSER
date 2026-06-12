import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { AreaChart, Area, BarChart, Bar, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Target, TrendingUp, AlertCircle, Zap, Activity, Trophy, BrainCircuit, Info, Github, CodeSquare, Star, Users, RefreshCcw, AlertTriangle, Clock, Sparkles, Flame, ShieldAlert, Settings, PlusCircle } from 'lucide-react';

export default function Dashboard({ activities, userProfile, isDistracted, onToggleDistraction }) {
  const [demoMode, setDemoMode] = useState(false);
  const [dailyScore, setDailyScore] = useState(null);
  const [xaiData, setXaiData] = useState({ analysis: '', suggestedActions: null });
  const [loadingAI, setLoadingAI] = useState(false);
  const [applyingActions, setApplyingActions] = useState(false);
  const [devStats, setDevStats] = useState({});
  const [loadingDev, setLoadingDev] = useState(false);
  const [devError, setDevError] = useState('');
  const [burnoutData, setBurnoutData] = useState(null);
  const [loadingBurnout, setLoadingBurnout] = useState(false);

  const fetchDevStats = async () => {
    const hasAny = userProfile?.githubUsername || userProfile?.codeforcesUsername ||
                   userProfile?.leetcodeUsername || userProfile?.codechefUsername ||
                   userProfile?.hackerrankUsername || userProfile?.atcoderUsername;
    if (!hasAny) return;
    setLoadingDev(true);
    setDevError('');
    const stats = {};

    const tryFetch = async (key, url) => {
      try {
        const res = await fetch(url);
        if (res.ok) stats[key] = await res.json();
      } catch {}
    };

    await Promise.all([
      userProfile.githubUsername && tryFetch('github', `https://api.github.com/users/${userProfile.githubUsername}`),
      userProfile.codeforcesUsername && tryFetch('codeforces', `https://codeforces.com/api/user.info?handles=${userProfile.codeforcesUsername}`),
      userProfile.leetcodeUsername && tryFetch('leetcode', `http://localhost:5000/api/stats/leetcode/${userProfile.leetcodeUsername}`),
      userProfile.codechefUsername && tryFetch('codechef', `http://localhost:5000/api/stats/codechef/${userProfile.codechefUsername}`),
      userProfile.hackerrankUsername && tryFetch('hackerrank', `http://localhost:5000/api/stats/hackerrank/${userProfile.hackerrankUsername}`),
      userProfile.atcoderUsername && tryFetch('atcoder', `http://localhost:5000/api/stats/atcoder/${userProfile.atcoderUsername}`),
    ].filter(Boolean));

    if (stats.codeforces?.status === 'OK') stats.codeforces = stats.codeforces.result[0];
    setDevStats(stats);
    setLoadingDev(false);

    // Calculate Total Solved across platforms for Global Leaderboard
    const total = 
      (stats.leetcode?.totalSolved || 0) + 
      (stats.codeforces?.solvedCount || 0) + 
      (stats.codechef?.totalSolved || 0) + 
      (stats.atcoder?.rating > 0 ? 10 : 0) + // Using rating as a proxy if solved count is hidden
      (stats.hackerrank?.score || 0) / 10; // Nominal conversion for HR badges

    try {
      await axios.put('http://localhost:5000/api/profile', 
        { totalSolved: Math.round(total) }, 
        { headers: { 'x-user-id': userProfile.userId } }
      );
    } catch (err) {
      console.error("Leaderboard Sync Error:", err);
    }
  };

  useEffect(() => {
    if (activities.length > 0) {
      fetchDailyScore();
      fetchXAI();
      fetchBurnout();
    }
  }, [activities]);

  useEffect(() => {
    fetchDevStats();
  }, [userProfile]);

  const fetchDailyScore = async () => {
    try {
      const todayActivity = activities[activities.length - 1];
      const res = await axios.post('http://localhost:5001/api/daily-score', {
        todayActivity,
        pastActivities: activities.slice(0, -1),
        aiPersona: userProfile?.aiPersona || 'Supportive Mentor'
      });
      setDailyScore(res.data);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchXAI = async () => {
    setLoadingAI(true);
    try {
      const res = await axios.post('http://localhost:5001/api/analyze-behavior', {
        activitiesContext: activities,
        aiPersona: userProfile?.aiPersona || 'Supportive Mentor'
      });
      setXaiData({
        analysis: res.data.analysis,
        suggestedActions: res.data.suggestedActions
      });
    } catch (e) {
      console.error(e);
      setXaiData({ analysis: "Unable to analyze patterns at this time. Network error.", suggestedActions: null });
    } finally {
      setLoadingAI(false);
    }
  };

  const fetchBurnout = async () => {
    setLoadingBurnout(true);
    try {
      const res = await axios.post('http://localhost:5001/api/predict-burnout', {
        activities
      });
      setBurnoutData(res.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingBurnout(false);
    }
  };

  const applySmartActions = async () => {
    if (!xaiData.suggestedActions) return;
    setApplyingActions(true);
    try {
      const { schedules, tasks } = xaiData.suggestedActions;
      
      // Apply schedules
      if (schedules && schedules.length > 0) {
        await Promise.all(schedules.map(s => 
          axios.post('http://localhost:5000/api/schedules', { 
            title: s.title, 
            time: s.time, 
            isChallenge: true 
          })
        ));
      }
      
      // Apply tasks (as schedules without specific time or default time)
      if (tasks && tasks.length > 0) {
        await Promise.all(tasks.map(t => 
          axios.post('http://localhost:5000/api/schedules', { 
            title: t, 
            time: "12:00", 
            isChallenge: false 
          })
        ));
      }
      
      alert("Smart Actions applied to your schedule and tasks!");
      // Optionally refresh schedules if we had access to that state, 
      // but since it's in another tab, it will refresh when the user navigates there.
    } catch (e) {
      console.error(e);
      alert("Failed to apply some actions.");
    } finally {
      setApplyingActions(false);
    }
  };

  const totalPlanned = activities.reduce((acc, curr) => acc + (curr.plannedHours || 0), 0);
  const totalActual = activities.reduce((acc, curr) => acc + (curr.actualHours || 0), 0);
  const completionRate = totalPlanned > 0 ? Math.round((totalActual / totalPlanned) * 100) : 0;

  return (
    <div className="space-y-8 pb-16 md:pb-10 font-sans w-full relative">
      {/* Demo Mode Controller - Floating */}
      <div className="fixed bottom-10 right-10 z-50 flex flex-col items-end space-y-4">
        {demoMode && (
          <div className="bg-black/90 backdrop-blur-2xl border border-white/10 p-6 rounded-3xl shadow-2xl animate-in slide-in-from-bottom-4 flex flex-col space-y-4 w-64">
            <h4 className="text-xs font-black text-white uppercase tracking-widest flex items-center">
              <Sparkles size={14} className="mr-2 text-yellow-500" /> Hackathon Demo Mode
            </h4>
            <div className="space-y-2">
              <p className="text-[10px] text-gray-500 font-bold uppercase">Simulation Triggers</p>
              <button 
                onClick={onToggleDistraction}
                className={`w-full flex items-center justify-between px-4 py-3 rounded-xl border transition-all ${isDistracted ? 'bg-red-500/20 border-red-500 text-red-400' : 'bg-white/5 border-white/10 text-gray-400 hover:bg-white/10'}`}
              >
                <span className="font-bold text-sm">Simulate YouTube</span>
                {isDistracted ? <RefreshCcw size={14} className="animate-spin" /> : <PlusCircle size={14} />}
              </button>
            </div>
          </div>
        )}
        <button 
          onClick={() => setDemoMode(!demoMode)}
          className={`p-4 rounded-full shadow-2xl transition-all ${demoMode ? 'bg-white text-black' : 'bg-[#00ff9d] text-black hover:scale-110 shadow-[0_0_30px_rgba(0,255,157,0.4)]'}`}
        >
          <Settings size={24} className={demoMode ? 'animate-spin-slow' : ''} />
        </button>
      </div>
      <header className="flex flex-col md:flex-row justify-between items-start md:items-center">
        <div>
          <h2 className="text-4xl font-extrabold tracking-tight text-white mb-2">My Dashboard Overview</h2>
          <p className="text-gray-400 font-medium text-base md:text-lg flex items-center">
            <Info className="mr-2 text-blue-400" size={18} />
            This page tracks your productivity data, scores your daily output, and explains your performance.
          </p>
        </div>
        
        {/* Gamification Stats */}
        <div className="flex space-x-4 mt-6 md:mt-0">
          <div className="flex items-center space-x-3 bg-yellow-500/10 border border-yellow-500/20 px-5 py-3 rounded-xl backdrop-blur-md">
            <Trophy className="text-yellow-500 shadow-glow" size={24} />
            <div className="flex flex-col">
              <span className="text-xs text-yellow-500/80 font-bold uppercase tracking-widest">Total Points</span>
              <span className="font-black text-white text-xl">{userProfile?.points || 0}</span>
            </div>
          </div>
          <div className="flex items-center space-x-3 bg-orange-500/10 border border-orange-500/20 px-5 py-3 rounded-xl backdrop-blur-md">
            <Zap className="text-orange-500 shadow-glow" size={24} />
            <div className="flex flex-col">
              <span className="text-xs text-orange-500/80 font-bold uppercase tracking-widest">Daily Streak</span>
              <span className="font-black text-white text-xl">{userProfile?.currentStreak || 0} Days</span>
            </div>
          </div>
        </div>
      </header>

      {/* AI Behavior Score Component */}
      {dailyScore ? (
        <div className="relative overflow-hidden p-8 rounded-3xl bg-black/60 border border-white/5 shadow-2xl flex flex-col md:flex-row items-center justify-between backdrop-blur-3xl">
          <div className="absolute top-0 right-0 w-96 h-96 bg-[#00ff9d]/5 rounded-full blur-[100px] -mr-32 -mt-32"></div>
          
          <div className="flex flex-col md:flex-row items-center md:space-x-12 z-10 w-full text-center md:text-left">
            <div className="relative w-40 h-40 flex items-center justify-center rounded-full border border-white/10 bg-black/50 shadow-inner mb-6 md:mb-0">
               <div className="absolute inset-0 rounded-full border-4 border-[#00ff9d]/30 border-t-[#00ff9d] animate-spin" style={{ animationDuration: '4s' }}></div>
               <div className="flex flex-col items-center justify-center">
                 <span className="text-5xl font-black text-white">{dailyScore.score}</span>
                 <span className="text-xs text-gray-400 font-bold tracking-widest uppercase mt-1">/ 100 Score</span>
               </div>
            </div>
            
            <div className="flex-1 max-w-2xl px-4 md:px-0">
              <div className="flex items-center justify-center md:justify-start space-x-3 mb-3">
                <h3 className="text-2xl font-bold text-white">REAL-TIME BEHAVIOR SCORE</h3>
                <span className={`px-3 py-1 rounded text-xs font-bold uppercase ${dailyScore.score >= 80 ? 'bg-[#00ff9d]/20 text-[#00ff9d]' : dailyScore.score >= 50 ? 'bg-yellow-500/20 text-yellow-500' : 'bg-red-500/20 text-red-500'}`}>
                  {dailyScore.label}
                </span>
                <span className={`flex items-center space-x-1 px-2 py-1 rounded text-[10px] font-black uppercase ${dailyScore.trend === 'Improving' ? 'text-emerald-400 bg-emerald-500/10' : 'text-red-400 bg-red-500/10'}`}>
                  <span>{dailyScore.trend}</span>
                </span>
              </div>
              <p className="text-gray-300 text-lg mb-4 leading-relaxed italic border-l-4 border-[#00ff9d] pl-4">"{dailyScore.brief}"</p>
              
              {/* AI Memory Insight */}
              {dailyScore.memoryInsight && (
                <div className="mb-6 bg-white/5 border border-white/10 p-4 rounded-xl flex items-start space-x-3">
                  <BrainCircuit className="text-purple-400 shrink-0 mt-1" size={18} />
                  <div>
                    <span className="text-[10px] font-bold text-purple-400 uppercase tracking-widest block mb-1">AI Memory System</span>
                    <p className="text-sm font-medium text-gray-200">{dailyScore.memoryInsight}</p>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="flex-1">
                  <div className="flex justify-between text-[10px] text-gray-400 font-bold uppercase tracking-widest mb-2">
                    <span>Focus</span>
                    <span>{dailyScore.focusScore}%</span>
                  </div>
                  <div className="w-full bg-white/5 rounded-full h-1.5 overflow-hidden">
                    <div className="bg-[#00b8ff] h-full transition-all duration-1000" style={{ width: `${dailyScore.focusScore}%` }}></div>
                  </div>
                </div>
                <div className="flex-1">
                  <div className="flex justify-between text-[10px] text-gray-400 font-bold uppercase tracking-widest mb-2">
                    <span>Distraction</span>
                    <span>{dailyScore.distractionScore}%</span>
                  </div>
                  <div className="w-full bg-white/5 rounded-full h-1.5 overflow-hidden">
                    <div className="bg-red-500 h-full transition-all duration-1000" style={{ width: `${dailyScore.distractionScore}%` }}></div>
                  </div>
                </div>
                <div className="flex-1">
                  <div className="flex justify-between text-[10px] text-gray-400 font-bold uppercase tracking-widest mb-2">
                    <span>Consistency</span>
                    <span>{dailyScore.consistencyScore}%</span>
                  </div>
                  <div className="w-full bg-white/5 rounded-full h-1.5 overflow-hidden">
                    <div className="bg-[#7000ff] h-full transition-all duration-1000" style={{ width: `${dailyScore.consistencyScore}%` }}></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="p-8 rounded-3xl bg-black/40 border border-[#00ff9d]/20 flex justify-center items-center text-gray-400 font-medium h-48">
          Awaiting input data to generate your AI Performance Score. Use the "Log Productivity" tab!
        </div>
      )}

      {/* ====================== */}
      {/* BURNOUT HEATMAP         */}
      {/* ====================== */}
      {activities.length >= 2 && (
        <div className="relative overflow-hidden p-8 rounded-3xl bg-black/60 border border-orange-500/20 shadow-2xl backdrop-blur-3xl">
          <div className="absolute top-0 right-0 w-72 h-72 bg-orange-500/5 rounded-full blur-[100px] -mr-32 -mt-32" />
          <div className="flex items-center justify-between mb-6 relative z-10">
            <div>
              <h3 className="text-xl font-bold text-white flex items-center">
                <ShieldAlert className="text-orange-400 mr-3" size={22} />
                Burnout Forecast
                <span className="ml-3 text-[10px] bg-orange-500/20 text-orange-400 px-2 py-0.5 rounded font-black uppercase tracking-widest">NEW</span>
              </h3>
              <p className="text-gray-500 text-sm mt-1">AI predicts when you're likely to crash next week.</p>
            </div>
            <button
              onClick={fetchBurnout}
              className="flex items-center space-x-2 px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-gray-300 hover:text-white transition text-sm font-bold"
            >
              <RefreshCcw size={14} className={loadingBurnout ? 'animate-spin' : ''} />
              <span>Refresh</span>
            </button>
          </div>

          {loadingBurnout ? (
            <div className="h-40 flex items-center justify-center">
              <div className="animate-pulse space-y-3 w-full">
                <div className="h-4 bg-orange-500/10 rounded w-3/4" />
                <div className="h-32 bg-orange-500/5 rounded-2xl" />
              </div>
            </div>
          ) : burnoutData?.riskDays?.length > 0 ? (
            <div className="space-y-6 relative z-10">
              {/* Chart */}
              <div className="h-44 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={burnoutData.riskDays} margin={{ top: 5, right: 10, left: -30, bottom: 0 }}>
                    <XAxis dataKey="day" stroke="#555" tick={{ fill: '#888', fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis domain={[0, 100]} stroke="#555" tick={{ fill: '#888', fontSize: 10 }} axisLine={false} tickLine={false} />
                    <CartesianGrid strokeDasharray="3 3" stroke="#1a1a1a" vertical={false} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#111', borderColor: '#333', borderRadius: '12px', color: '#fff', fontSize: '12px' }}
                      formatter={(value, name) => [`${value} Risk`, name]}
                    />
                    <Bar dataKey="risk" radius={[6, 6, 0, 0]} maxBarSize={48}>
                      {burnoutData.riskDays.map((entry, i) => (
                        <Cell
                          key={i}
                          fill={
                            entry.risk >= 70 ? '#ef4444' :
                            entry.risk >= 40 ? '#f59e0b' :
                            '#22c55e'
                          }
                          fillOpacity={0.85}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* Legend + crash day */}
              <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div className="flex items-center space-x-4 text-xs font-bold">
                  <span className="flex items-center"><span className="w-3 h-3 rounded-full bg-green-500 mr-1"></span>Safe (0-39)</span>
                  <span className="flex items-center"><span className="w-3 h-3 rounded-full bg-yellow-500 mr-1"></span>Warning (40-69)</span>
                  <span className="flex items-center"><span className="w-3 h-3 rounded-full bg-red-500 mr-1"></span>Danger (70+)</span>
                </div>
                {burnoutData.crashDay && (
                  <div className="flex items-center space-x-2 px-4 py-2 bg-red-500/10 border border-red-500/20 rounded-xl">
                    <Flame className="text-red-400" size={16} />
                    <span className="text-red-400 font-bold text-sm">Predicted crash: {burnoutData.crashDay}</span>
                  </div>
                )}
              </div>

              {/* AI narrative + tip */}
              {burnoutData.narrative && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 bg-white/5 rounded-2xl border border-white/10">
                    <p className="text-xs font-black text-orange-400 uppercase tracking-widest mb-2">AI Analysis</p>
                    <p className="text-sm text-gray-300 leading-relaxed">{burnoutData.narrative}</p>
                  </div>
                  <div className="p-4 bg-[#00ff9d]/5 rounded-2xl border border-[#00ff9d]/20">
                    <p className="text-xs font-black text-[#00ff9d] uppercase tracking-widest mb-2">Protective Tip</p>
                    <p className="text-sm text-gray-300 leading-relaxed">{burnoutData.protectiveTip}</p>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <p className="text-gray-600 italic text-sm">{burnoutData?.narrative || 'Log more days to unlock your burnout forecast...'}</p>
          )}
        </div>
      )}

      {/* Core Stats Overview */}
      <h3 className="text-xl font-bold text-white mt-8 mb-4">Past 7 Days History</h3>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          { label: 'Total Tasks Completed', value: activities.reduce((acc, curr) => acc + (curr.completedTasks || 0), 0) + ' Tasks', icon: Target, color: 'text-[#00ff9d]' },
          { label: 'Total Actual Hours', value: `${totalActual} Hours`, icon: Activity, color: 'text-[#00b8ff]' },
          { label: 'Total Planned Target', value: `${totalPlanned} Hours`, icon: BrainCircuit, color: 'text-[#7000ff]' }
        ].map((stat, i) => (
           <div key={i} className="relative overflow-hidden p-6 rounded-2xl bg-black/40 border border-white/5 shadow-lg backdrop-blur-md group hover:bg-white/5 transition-all">
              <div className="flex items-center space-x-4 mb-4">
                <div className={`p-3 rounded-xl bg-white/5 ${stat.color} bg-opacity-10`}><stat.icon size={28} /></div>
                <h3 className="text-sm font-bold text-gray-400 uppercase tracking-widest">{stat.label}</h3>
              </div>
              <p className="text-4xl font-extrabold text-white tracking-tight">{stat.value}</p>
           </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mt-8">
        {/* Main Chart */}
        <div className="lg:col-span-2 p-8 rounded-3xl bg-black/40 border border-white/5 shadow-2xl backdrop-blur-md w-full">
          <h3 className="text-lg font-bold mb-8 text-white flex items-center">
            <TrendingUp className="text-[#00b8ff] mr-3" /> Productivity Growth Chart
          </h3>
          {activities.length > 0 ? (
            <div className="h-96 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={activities} margin={{ top: 10, right: 30, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorActual" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#00ff9d" stopOpacity={0.6}/>
                      <stop offset="95%" stopColor="#00ff9d" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="colorPlanned" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#7000ff" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#7000ff" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="date" stroke="#666" tick={{fill: '#aaa', fontSize: 13}} dy={15} axisLine={false} tickLine={false}/>
                  <YAxis stroke="#666" tick={{fill: '#aaa', fontSize: 13}} dx={-10} axisLine={false} tickLine={false}/>
                  <CartesianGrid strokeDasharray="4 4" stroke="#222" vertical={false} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#111', borderColor: '#333', borderRadius: '12px', color: '#fff', padding: '16px' }}
                    itemStyle={{ color: '#fff', fontWeight: 'bold' }}
                  />
                  <Area type="monotone" dataKey="actualHours" stroke="#00ff9d" strokeWidth={4} fillOpacity={1} fill="url(#colorActual)" name="Actual Work Done" />
                  <Area type="monotone" dataKey="plannedHours" stroke="#7000ff" strokeWidth={2} strokeDasharray="5 5" fillOpacity={1} fill="url(#colorPlanned)" name="Goal (Planned)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
             <div className="h-64 flex items-center justify-center text-gray-500 font-medium bg-black/20 rounded-2xl border border-dashed border-gray-700">Please go to "Log Productivity" to see your chart!</div>
          )}
        </div>

        {/* Explainable AI Side Panel */}
        <div className="p-8 rounded-3xl bg-[#030303] border border-[#7000ff]/40 shadow-[0_10px_40px_rgba(112,0,255,0.15)] relative overflow-hidden backdrop-blur-3xl w-full">
          <div className="absolute top-0 right-0 w-72 h-72 bg-[#7000ff]/10 rounded-full blur-[80px] -mr-32 -mt-32"></div>
          
          <h3 className="text-lg font-bold mb-6 flex items-center text-white relative z-10">
            <span className="w-3 h-3 rounded-full bg-[#7000ff] mr-3 animate-pulse shadow-[0_0_10px_rgba(112,0,255,0.8)]"></span> AI Analysis & Insights
          </h3>
          <p className="text-gray-400 text-sm mb-6 pb-4 border-b border-white/10 z-10 relative">
            The Digital Twin analyzes why your productivity dropped or increased.
          </p>
          
          <div className="text-base font-medium text-gray-200 leading-relaxed space-y-5 whitespace-pre-wrap relative z-10 max-h-[450px] overflow-y-auto scrollbar-hide pr-2">
            {loadingAI ? (
               <div className="animate-pulse space-y-4">
                 <div className="h-3 bg-[#7000ff]/30 rounded w-5/6"></div>
                 <div className="h-3 bg-[#7000ff]/30 rounded w-full"></div>
                 <div className="h-3 bg-[#7000ff]/30 rounded w-4/6"></div>
                 <div className="h-3 bg-[#7000ff]/30 rounded w-3/4"></div>
               </div>
            ) : xaiData.analysis ? (
               <div className="space-y-6">
                 <div className="prose prose-invert prose-p:leading-8 prose-p:text-gray-300 prose-strong:text-[#00b8ff] prose-strong:font-bold">{xaiData.analysis}</div>
                 
                 {/* Smart Action Engine UI */}
                 {xaiData.suggestedActions && (
                   <div className="bg-[#7000ff]/10 border border-[#7000ff]/30 rounded-2xl p-6 mt-8">
                     <h4 className="text-[#cb96ff] font-black text-sm uppercase tracking-widest flex items-center mb-4">
                       <Zap size={16} className="mr-2" /> Smart Action Engine
                     </h4>
                     <div className="space-y-3 mb-6">
                        {xaiData.suggestedActions.tasks?.map((t, i) => (
                          <div key={i} className="flex items-center text-xs text-gray-300 bg-white/5 p-2 rounded-lg">
                            <div className="w-1.5 h-1.5 rounded-full bg-[#00ff9d] mr-2" /> {t}
                          </div>
                        ))}
                        {xaiData.suggestedActions.schedules?.map((s, i) => (
                          <div key={i} className="flex items-center text-xs text-gray-300 bg-white/5 p-2 rounded-lg">
                            <Clock size={12} className="mr-2 text-[#00b8ff]" /> {s.title} at {s.time}
                          </div>
                        ))}
                     </div>
                     <button 
                        onClick={applySmartActions}
                        disabled={applyingActions}
                        className="w-full bg-gradient-to-r from-[#7000ff] to-[#00b8ff] text-white font-black py-3 rounded-xl shadow-lg hover:opacity-90 transition-all flex items-center justify-center space-x-2 disabled:opacity-50"
                     >
                       {applyingActions ? <RefreshCcw size={18} className="animate-spin" /> : <Sparkles size={18} />}
                       <span>{applyingActions ? 'Applying...' : 'Auto-Apply Actions'}</span>
                     </button>
                   </div>
                 )}
               </div>
            ) : (
               <p className="text-gray-500 italic">"Go to 'Log Productivity' and add data to unlock personalized AI analysis."</p>
            )}
          </div>
        </div>
      </div>

      {/* ====================== */}
      {/* DEVELOPER STATS SECTION */}
      {/* ====================== */}
      {(userProfile?.githubUsername || userProfile?.codeforcesUsername ||
        userProfile?.leetcodeUsername || userProfile?.codechefUsername ||
        userProfile?.hackerrankUsername || userProfile?.atcoderUsername) && (
        <div className="mt-10">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-2xl font-extrabold text-white flex items-center">
              <CodeSquare className="text-[#00b8ff] mr-3" size={28}/> Developer Platform Stats
            </h3>
            <button 
              onClick={fetchDevStats} 
              className="flex items-center space-x-2 px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-gray-300 hover:text-white hover:bg-white/10 transition font-bold text-sm"
            >
              <RefreshCcw size={16} className={loadingDev ? 'animate-spin' : ''}/>
              <span>Refresh</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">

            {/* GitHub */}
            {userProfile?.githubUsername && (
              <div className="p-5 rounded-2xl bg-black/60 border border-white/10 backdrop-blur-xl relative overflow-hidden">
                <div className="flex items-center space-x-3 mb-4">
                  <div className="p-2 rounded-lg bg-white/10"><Github size={22} className="text-white" /></div>
                  <div><h4 className="font-bold text-white">GitHub</h4><p className="text-xs text-gray-500">@{userProfile.githubUsername}</p></div>
                </div>
                {loadingDev ? <div className="animate-pulse h-16 bg-white/5 rounded-xl" /> : devStats.github ? (
                  <>
                    <div className="flex items-center space-x-3 mb-4">
                      <img src={devStats.github.avatar_url} className="w-12 h-12 rounded-full border border-white/20" />
                      <div>
                        <p className="font-bold text-white text-sm">{devStats.github.name || devStats.github.login}</p>
                        {devStats.github.bio && <p className="text-gray-500 text-xs">{devStats.github.bio.substring(0,60)}...</p>}
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {[['Repos', devStats.github.public_repos],['Followers', devStats.github.followers],['Following', devStats.github.following]]
                        .map(([l,v],i) => <div key={i} className="bg-white/5 rounded-lg p-2 text-center"><p className="text-lg font-black text-white">{v}</p><p className="text-xs text-gray-500">{l}</p></div>)}
                    </div>
                  </>
                ) : <p className="text-gray-600 text-sm italic">Username not found.</p>}
              </div>
            )}

            {/* CodeForces */}
            {userProfile?.codeforcesUsername && (
              <div className="p-5 rounded-2xl bg-black/60 border border-red-900/30 backdrop-blur-xl">
                <div className="flex items-center space-x-3 mb-4">
                  <div className="p-2 rounded-lg bg-red-500/10"><CodeSquare size={22} className="text-red-400" /></div>
                  <div><h4 className="font-bold text-white">CodeForces</h4><p className="text-xs text-gray-500">@{userProfile.codeforcesUsername}</p></div>
                </div>
                {loadingDev ? <div className="animate-pulse h-16 bg-red-500/5 rounded-xl" /> : devStats.codeforces ? (
                  <>
                    <p className="font-bold text-white mb-1">{devStats.codeforces.handle}</p>
                    <p className="text-sm text-red-400 font-bold mb-4">{devStats.codeforces.rank || 'Unranked'}</p>
                    <div className="grid grid-cols-3 gap-2">
                      {[['Rating', devStats.codeforces.rating ?? '—'],['Max', devStats.codeforces.maxRating ?? '—'],['Contrib', devStats.codeforces.contribution ?? 0]]
                        .map(([l,v],i) => <div key={i} className="bg-white/5 rounded-lg p-2 text-center"><p className="text-lg font-black text-red-400">{v}</p><p className="text-xs text-gray-500">{l}</p></div>)}
                    </div>
                  </>
                ) : <p className="text-gray-600 text-sm italic">Username not found.</p>}
              </div>
            )}

            {/* LeetCode */}
            {userProfile?.leetcodeUsername && (
              <div className="p-5 rounded-2xl bg-black/60 border border-yellow-900/30 backdrop-blur-xl">
                <div className="flex items-center space-x-3 mb-4">
                  <div className="p-2 rounded-lg bg-yellow-500/10"><CodeSquare size={22} className="text-yellow-400" /></div>
                  <div><h4 className="font-bold text-white">LeetCode</h4><p className="text-xs text-gray-500">@{userProfile.leetcodeUsername}</p></div>
                </div>
                {loadingDev ? <div className="animate-pulse h-16 bg-yellow-500/5 rounded-xl" /> :
                  devStats.leetcode?.fallback ? (
                    <div className="text-center py-2">
                      <p className="text-gray-400 text-sm mb-3">Live stats not available via free API.</p>
                      <a href={devStats.leetcode.profileUrl} target="_blank" rel="noreferrer"
                        className="inline-flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-yellow-500/20 border border-yellow-500/30 text-yellow-400 font-bold text-sm hover:bg-yellow-500/30 transition">
                        <span>🔗 Visit LeetCode Profile</span>
                      </a>
                    </div>
                  ) : devStats.leetcode ? (
                    <>
                      <div className="grid grid-cols-3 gap-2">
                        {[['Solved', devStats.leetcode.totalSolved ?? '—'],['Easy', devStats.leetcode.easySolved ?? '—'],['Hard', devStats.leetcode.hardSolved ?? '—']]
                          .map(([l,v],i) => <div key={i} className="bg-white/5 rounded-lg p-2 text-center"><p className="text-lg font-black text-yellow-400">{v}</p><p className="text-xs text-gray-500">{l}</p></div>)}
                      </div>
                      <a href={`https://leetcode.com/${userProfile.leetcodeUsername}`} target="_blank" rel="noreferrer" className="mt-3 inline-block text-xs text-yellow-500 hover:underline">View full profile →</a>
                    </>
                  ) : <p className="text-gray-600 text-sm italic">Loading...</p>}
              </div>
            )}

            {/* CodeChef */}
            {userProfile?.codechefUsername && (
              <div className="p-5 rounded-2xl bg-black/60 border border-amber-900/30 backdrop-blur-xl">
                <div className="flex items-center space-x-3 mb-4">
                  <div className="p-2 rounded-lg bg-amber-800/20"><CodeSquare size={22} className="text-amber-600" /></div>
                  <div><h4 className="font-bold text-white">CodeChef</h4><p className="text-xs text-gray-500">@{userProfile.codechefUsername}</p></div>
                </div>
                {loadingDev ? <div className="animate-pulse h-16 bg-amber-900/5 rounded-xl" /> :
                  devStats.codechef?.fallback ? (
                    <div className="text-center py-2">
                      <p className="text-gray-400 text-sm mb-3">Live stats not available via free API.</p>
                      <a href={devStats.codechef.profileUrl} target="_blank" rel="noreferrer"
                        className="inline-flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-amber-800/20 border border-amber-700/30 text-amber-500 font-bold text-sm hover:bg-amber-800/30 transition">
                        <span>🔗 Visit CodeChef Profile</span>
                      </a>
                    </div>
                  ) : devStats.codechef ? (
                    <div className="grid grid-cols-3 gap-2">
                      {[['Rating', devStats.codechef.currentRating ?? '—'],['Stars', devStats.codechef.stars ?? '—'],['Solved', devStats.codechef.totalSolved ?? '—']]
                        .map(([l,v],i) => <div key={i} className="bg-white/5 rounded-lg p-2 text-center"><p className="text-base font-black text-amber-600">{v}</p><p className="text-xs text-gray-500">{l}</p></div>)}
                    </div>
                  ) : null}
              </div>
            )}

            {/* HackerRank */}
            {userProfile?.hackerrankUsername && (
              <div className="p-5 rounded-2xl bg-black/60 border border-emerald-900/30 backdrop-blur-xl">
                <div className="flex items-center space-x-3 mb-4">
                  <div className="p-2 rounded-lg bg-emerald-500/10"><CodeSquare size={22} className="text-emerald-400" /></div>
                  <div><h4 className="font-bold text-white">HackerRank</h4><p className="text-xs text-gray-500">@{userProfile.hackerrankUsername}</p></div>
                </div>
                {loadingDev ? <div className="animate-pulse h-16 bg-emerald-500/5 rounded-xl" /> :
                  devStats.hackerrank?.fallback ? (
                    <div className="text-center py-2">
                      <p className="text-gray-400 text-sm mb-3">Live stats not available via free API.</p>
                      <a href={devStats.hackerrank.profileUrl} target="_blank" rel="noreferrer"
                        className="inline-flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 font-bold text-sm hover:bg-emerald-500/30 transition">
                        <span>🔗 Visit HackerRank Profile</span>
                      </a>
                    </div>
                  ) : devStats.hackerrank ? (
                    <div className="grid grid-cols-2 gap-2">
                      {[['Level', devStats.hackerrank.level ?? '—'],['Score', devStats.hackerrank.score ?? '—']]
                        .map(([l,v],i) => <div key={i} className="bg-white/5 rounded-lg p-2 text-center"><p className="text-base font-black text-emerald-400">{v}</p><p className="text-xs text-gray-500">{l}</p></div>)}
                    </div>
                  ) : null}
              </div>
            )}

            {/* AtCoder */}
            {userProfile?.atcoderUsername && (
              <div className="p-5 rounded-2xl bg-black/60 border border-sky-900/30 backdrop-blur-xl">
                <div className="flex items-center space-x-3 mb-4">
                  <div className="p-2 rounded-lg bg-sky-500/10"><CodeSquare size={22} className="text-sky-400" /></div>
                  <div><h4 className="font-bold text-white">AtCoder</h4><p className="text-xs text-gray-500">@{userProfile.atcoderUsername}</p></div>
                </div>
                {loadingDev ? <div className="animate-pulse h-16 bg-sky-500/5 rounded-xl" /> :
                  devStats.atcoder?.fallback ? (
                    <div className="text-center py-2">
                      <p className="text-gray-400 text-sm mb-3">Live stats not available via free API.</p>
                      <a href={devStats.atcoder.profileUrl} target="_blank" rel="noreferrer"
                        className="inline-flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-sky-500/20 border border-sky-500/30 text-sky-400 font-bold text-sm hover:bg-sky-500/30 transition">
                        <span>🔗 Visit AtCoder Profile</span>
                      </a>
                    </div>
                  ) : devStats.atcoder ? (
                    <div className="grid grid-cols-3 gap-2 mt-3">
                      {[['Rating', devStats.atcoder.rating ?? '—'],
                        ['Max', devStats.atcoder.highestRating ?? '—'],
                        ['Rank', devStats.atcoder.rank ?? '—']]
                        .map(([l,v],i) => <div key={i} className="bg-white/5 rounded-lg p-2 text-center"><p className="text-base font-black text-sky-400">{v}</p><p className="text-xs text-gray-500">{l}</p></div>)}
                    </div>
                  ) : null}
              </div>
            )}

          </div>
        </div>
      )}
    </div>
  );
}

