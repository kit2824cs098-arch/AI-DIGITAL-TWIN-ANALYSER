import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { Sword, Shield, Zap, Trophy, User, Bot, Loader2, Play, RefreshCcw, Terminal, AlertTriangle, Sparkles, Cpu, Users } from 'lucide-react';
import TwinAvatar from './TwinAvatar';

export default function SpectatorMode({ userProfile, activities }) {
  const [rivals, setRivals] = useState([]);
  const [selectedRival, setSelectedRival] = useState(null);
  const [isBattling, setIsBattling] = useState(false);
  const [battleLogs, setBattleLogs] = useState([]);
  const [scores, setScores] = useState({ you: 0, rival: 0 });
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [winner, setWinner] = useState(null);
  const logEndRef = useRef(null);

  useEffect(() => {
    fetchLeaderboard();
  }, []);

  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [battleLogs]);

  const fetchLeaderboard = async () => {
    try {
      const res = await axios.get('http://localhost:5000/api/leaderboard');
      // Filter out self
      const others = res.data.filter(u => u.name !== userProfile?.name).slice(0, 5);
      setRivals(others);
    } catch (e) {
      console.error(e);
    }
  };

  const startBattle = async () => {
    if (!selectedRival) return;
    setIsBattling(true);
    setWinner(null);
    setScores({ you: 0, rival: 0 });
    setBattleLogs([{ type: 'sys', msg: '--- INITIALIZING AI ARENA ---' }]);

    try {
      const res = await axios.post('http://localhost:5001/api/ghost-match', {
        currentUser: userProfile,
        targetUser: selectedRival
      });

      const plan = res.data.plan || [];
      runBattleSimulation(plan);
    } catch (e) {
      setBattleLogs(prev => [...prev, { type: 'err', msg: 'Connection to AI Engine lost...' }]);
      setIsBattling(false);
    }
  };

  const runBattleSimulation = async (plan) => {
    const actions = [
      { type: 'sys', msg: `Matching against ${selectedRival.name}...` },
      { type: 'sys', msg: 'Syncing GitHub commits & Behavior Scores...' },
      { type: 'you', msg: 'Executing Shadow Coder analysis...', pts: 10 },
      { type: 'rival', msg: `${selectedRival.name} deployed optimized React hooks.`, pts: 15 },
      { type: 'sys', msg: 'Evaluating Technical Quiz performance...' },
      ...plan.map(p => ({ 
        type: Math.random() > 0.5 ? 'you' : 'rival', 
        msg: p.action, 
        pts: Math.floor(Math.random() * 20) + 5 
      })),
      { type: 'sys', msg: 'Calculating final productivity delta...' }
    ];

    for (const action of actions) {
      await new Promise(r => setTimeout(r, 1200));
      setBattleLogs(prev => [...prev, action]);
      if (action.pts) {
        setScores(prev => ({
          ...prev,
          [action.type]: prev[action.type] + action.pts
        }));
      }
    }

    // Final result
    const youFinal = userProfile.points + scores.you;
    const rivalFinal = selectedRival.points + (scores.rival / 2); // Simulating actual point gap

    setTimeout(() => {
      setWinner(scores.you >= scores.rival ? 'You' : selectedRival.name);
      setIsBattling(false);
      setBattleLogs(prev => [...prev, { type: 'sys', msg: '--- BATTLE COMPLETE ---' }]);
    }, 1000);
  };

  return (
    <div className="w-full space-y-8 animate-in fade-in duration-700">
      <header className="flex flex-col md:flex-row justify-between items-start md:items-center">
        <div>
          <h2 className="text-4xl font-extrabold tracking-tight text-white mb-2 flex items-center">
            <Sword className="text-red-500 mr-4 shadow-glow" size={36} />
            AI Battle Arena
          </h2>
          <p className="text-gray-400 font-medium text-lg flex items-center">
            <Sparkles className="mr-2 text-yellow-400" size={18} />
            Spectate your Digital Twin as it battles the top ghosts on the leaderboard.
          </p>
        </div>
      </header>

      {!isBattling && !winner && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Rival Selection */}
          <div className="bg-black/60 border border-white/5 rounded-3xl p-8 backdrop-blur-3xl shadow-2xl">
            <h3 className="text-lg font-bold text-gray-400 uppercase tracking-widest mb-6 flex items-center">
              <Users size={18} className="mr-2 text-[#00b8ff]" /> Select Your Opponent
            </h3>
            <div className="space-y-4">
              {rivals.map(rival => (
                <button
                  key={rival._id}
                  onClick={() => setSelectedRival(rival)}
                  className={`w-full flex items-center justify-between p-4 rounded-2xl transition-all border-2 ${
                    selectedRival?._id === rival._id 
                      ? 'bg-[#00ff9d]/10 border-[#00ff9d] text-white shadow-[0_0_20px_rgba(0,255,157,0.1)]' 
                      : 'bg-white/5 border-transparent text-gray-400 hover:bg-white/10'
                  }`}
                >
                  <div className="flex items-center space-x-4">
                    <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center font-black">
                      {rival.name[0]}
                    </div>
                    <div className="text-left">
                      <p className="font-bold">{rival.name}</p>
                      <p className="text-[10px] uppercase font-black opacity-50 tracking-widest">{rival.points} Points</p>
                    </div>
                  </div>
                  {selectedRival?._id === rival._id && <Zap size={16} className="text-[#00ff9d] fill-[#00ff9d]" />}
                </button>
              ))}
            </div>
          </div>

          {/* Battle Intro */}
          <div className="bg-gradient-to-br from-[#7000ff]/20 to-[#00b8ff]/20 border border-white/10 rounded-3xl p-8 flex flex-col items-center justify-center text-center space-y-6">
            <div className="p-6 bg-white/5 rounded-full border border-white/10">
              <Cpu size={64} className="text-purple-400 animate-pulse" />
            </div>
            <div>
              <h3 className="text-2xl font-black text-white italic capitalize">
                {selectedRival ? `Ready to match ${selectedRival.name}?` : "Awaiting Selection"}
              </h3>
              <p className="text-gray-400 mt-2 max-w-sm">AI Arena simulates behavior, code quality, and consistency trends to project a real-time winner.</p>
            </div>
            <button
              onClick={startBattle}
              disabled={!selectedRival || isBattling}
              className="px-12 py-4 bg-[#00ff9d] text-black font-black text-lg rounded-2xl shadow-[0_0_40px_rgba(0,255,157,0.4)] hover:scale-105 transition-all disabled:opacity-30 disabled:grayscale"
            >
              LAUNCH BATTLE
            </button>
          </div>
        </div>
      )}

      {(isBattling || winner) && (
        <div className="space-y-8 animate-in zoom-in-95 duration-500">
           {/* Arena Visualization */}
           <div className="grid grid-cols-1 md:grid-cols-3 items-center gap-12 p-12 bg-black/80 rounded-[3rem] border border-white/10 relative overflow-hidden shadow-[0_0_100px_rgba(112,0,255,0.1)]">
              {/* Background scanline effect */}
              <div className="absolute inset-0 pointer-events-none opacity-10 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.25)_50%),linear-gradient(90deg,rgba(255,0,0,0.06),rgba(0,255,0,0.02),rgba(0,0,255,0.06))] z-0 bg-[length:100%_2px,3px_100%]" />
              
              {/* Left: You */}
              <div className="flex flex-col items-center space-y-6 z-10 transition-all">
                <div className="text-center">
                  <span className="text-xs font-black text-[#00ff9d] uppercase tracking-[0.3em] mb-2 block">Challenger</span>
                  <h4 className="text-2xl font-black text-white uppercase italic">YOU</h4>
                </div>
                <div className="relative group">
                  <div className="absolute -inset-4 bg-[#00ff9d]/50 rounded-full blur-2xl opacity-20 animate-pulse group-hover:opacity-40" />
                  <TwinAvatar userProfile={userProfile} activities={activities} size={160} />
                </div>
                <div className="w-full space-y-2">
                  <div className="flex justify-between text-xs font-black text-[#00ff9d]">
                     <span>POWER</span>
                     <span>{userProfile.points + scores.you}</span>
                  </div>
                  <div className="w-full bg-white/5 h-3 rounded-full overflow-hidden border border-white/5">
                    <div className="h-full bg-gradient-to-r from-[#00ff9d] to-emerald-500 transition-all duration-500" style={{ width: `${Math.min(100, (scores.you / 1.5))}%` }} />
                  </div>
                </div>
              </div>

              {/* Center: VS */}
              <div className="flex flex-col items-center justify-center space-y-4 z-10">
                {winner ? (
                  <div className="flex flex-col items-center animate-in bounce-in">
                    <Trophy className="text-yellow-400 mb-2 shadow-[0_0_30px_rgba(250,204,21,0.5)]" size={64} />
                    <span className="text-xs font-black text-yellow-400 uppercase tracking-widest">Victory</span>
                    <h5 className="text-3xl font-black text-white italic mt-2">{winner}</h5>
                    <button onClick={() => { setWinner(null); setIsBattling(false); }} className="mt-8 px-6 py-2 bg-white/10 hover:bg-white/20 border border-white/10 rounded-xl text-xs font-black uppercase tracking-widest text-white transition-all">
                      Rematch
                    </button>
                  </div>
                ) : (
                  <div className="relative">
                    <div className="absolute inset-0 bg-red-500/20 blur-3xl animate-pulse" />
                    <h2 className="text-7xl font-black text-white/10 italic select-none">VS</h2>
                    <Sword className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-red-500 animate-bounce" size={48} />
                  </div>
                )}
              </div>

              {/* Right: Ghost */}
              <div className="flex flex-col items-center space-y-6 z-10">
                <div className="text-center">
                  <span className="text-xs font-black text-red-500 uppercase tracking-[0.3em] mb-2 block">Opponent</span>
                  <h4 className="text-2xl font-black text-white uppercase italic">{selectedRival.name}</h4>
                </div>
                <div className="relative group">
                  <div className="absolute -inset-4 bg-red-500/50 rounded-full blur-2xl opacity-10 animate-pulse" />
                   {/* Ghost Avatar - Mocking profile for avatar component */}
                  <TwinAvatar userProfile={{ ...selectedRival, aiPersona: 'Ruthless Analyst' }} activities={[]} size={160} />
                </div>
                <div className="w-full space-y-2">
                  <div className="flex justify-between text-xs font-black text-red-500">
                     <span>POWER</span>
                     <span>{selectedRival.points + scores.rival}</span>
                  </div>
                  <div className="w-full bg-white/5 h-3 rounded-full overflow-hidden border border-white/5">
                    <div className="h-full bg-gradient-to-r from-red-600 to-orange-500 transition-all duration-500" style={{ width: `${Math.min(100, (scores.rival / 1.5))}%` }} />
                  </div>
                </div>
              </div>
           </div>

           {/* Battle Log */}
           <div className="bg-[#0a0a12] border border-white/5 rounded-3xl p-6 shadow-xl relative overflow-hidden">
              <div className="flex items-center space-x-3 mb-4 text-emerald-500/50">
                 <Terminal size={16} />
                 <span className="text-[10px] font-black uppercase tracking-widest">Arena Live Stream</span>
              </div>
              <div className="h-48 overflow-y-auto space-y-2 font-mono text-sm pr-4 scrollbar-hide">
                {battleLogs.map((log, i) => (
                  <div key={i} className={`flex items-start space-x-3 animate-in slide-in-from-left-2 duration-300 ${
                    log.type === 'you' ? 'text-emerald-400' : 
                    log.type === 'rival' ? 'text-red-400' : 'text-gray-500'
                  }`}>
                    <span className="opacity-40">[{new Date().toLocaleTimeString([], { hour12: false, minute: '2-digit', second: '2-digit'})}]</span>
                    <span className="font-extrabold uppercase text-[10px] mt-1 shrink-0 w-20">
                      {log.type === 'you' ? '>> YOU' : log.type === 'rival' ? `>> ${selectedRival.name.substring(0,6)}` : '>> SYS'}
                    </span>
                    <span className="flex-1 italic">{log.msg}</span>
                    {log.pts && <span className="font-black">+{log.pts}pts</span>}
                  </div>
                ))}
                <div ref={logEndRef} />
              </div>
           </div>
        </div>
      )}
    </div>
  );
}
