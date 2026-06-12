import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Trophy, Medal, Crown, Star, Zap, Target, Search, Loader2, User as UserIcon, Code, TrendingUp, Ghost, X, ChevronRight } from 'lucide-react';

export default function Leaderboard({ userProfile }) {
  const [leaders, setLeaders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [ghostMatch, setGhostMatch] = useState(null);
  const [ghostLoading, setGhostLoading] = useState(false);
  const [ghostTarget, setGhostTarget] = useState(null);

  useEffect(() => {
    fetchLeaderboard();
  }, []);

  const fetchLeaderboard = async () => {
    try {
      const res = await axios.get('http://localhost:5000/api/leaderboard', {
        headers: { 'x-user-id': userProfile.userId }
      });
      setLeaders(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const filteredLeaders = leaders.filter(l => 
    l.name.toLowerCase().includes(search.toLowerCase()) || 
    l.userId.toLowerCase().includes(search.toLowerCase())
  );

  const getRankIcon = (index) => {
    if (index === 0) return <Crown className="text-yellow-400" size={28} />;
    if (index === 1) return <Medal className="text-slate-300" size={26} />;
    if (index === 2) return <Medal className="text-amber-600" size={24} />;
    return <span className="text-gray-500 font-bold text-lg">{index + 1}</span>;
  };

  const runGhostMatch = async (targetPlayer) => {
    setGhostTarget(targetPlayer);
    setGhostMatch(null);
    setGhostLoading(true);
    try {
      const myScore = (userProfile.points || 0) + ((userProfile.totalSolved || 0) * 5) + ((userProfile.highestStreak || 0) * 10);
      const res = await axios.post('http://localhost:5001/api/ghost-match', {
        currentUser: {
          name: userProfile.name,
          points: userProfile.points || 0,
          totalSolved: userProfile.totalSolved || 0,
          highestStreak: userProfile.highestStreak || 0,
          eliteScore: myScore
        },
        targetUser: {
          name: targetPlayer.name,
          points: targetPlayer.points || 0,
          totalSolved: targetPlayer.totalSolved || 0,
          highestStreak: targetPlayer.highestStreak || 0,
          eliteScore: targetPlayer.eliteScore || 0
        }
      });
      setGhostMatch(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setGhostLoading(false);
    }
  };

  return (
    <div className="w-full pb-16 font-sans">
      {/* Ghost Match Modal */}
      {ghostTarget && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-6" onClick={() => { setGhostTarget(null); setGhostMatch(null); }}>
          <div className="bg-[#0a0a0a] border border-white/10 rounded-3xl p-8 max-w-lg w-full shadow-2xl relative" onClick={e => e.stopPropagation()}>
            <button onClick={() => { setGhostTarget(null); setGhostMatch(null); }} className="absolute top-4 right-4 text-gray-500 hover:text-white transition"><X size={22} /></button>
            
            <div className="flex items-center space-x-3 mb-6">
              <Ghost className="text-purple-400" size={28} />
              <div>
                <h3 className="text-xl font-black text-white">Ghost Match</h3>
                <p className="text-sm text-gray-500">How to catch <span className="text-yellow-400 font-bold">{ghostTarget.name}</span></p>
              </div>
            </div>

            {ghostLoading && (
              <div className="flex flex-col items-center justify-center py-12 space-y-4">
                <Loader2 className="animate-spin text-purple-400" size={40} />
                <p className="text-gray-400 animate-pulse font-medium">Simulating the path to victory...</p>
              </div>
            )}

            {ghostMatch && !ghostLoading && (
              <div className="space-y-5">
                {/* Score gap */}
                <div className="grid grid-cols-3 gap-3 text-center">
                  <div className="bg-white/5 rounded-2xl p-4">
                    <p className="text-2xl font-black text-white">{ghostMatch.currentScore}</p>
                    <p className="text-[10px] text-gray-500 font-black uppercase tracking-widest mt-1">Your Score</p>
                  </div>
                  <div className="bg-red-500/10 rounded-2xl p-4 border border-red-500/20">
                    <p className="text-2xl font-black text-red-400">+{ghostMatch.scoreDiff}</p>
                    <p className="text-[10px] text-gray-500 font-black uppercase tracking-widest mt-1">Gap</p>
                  </div>
                  <div className="bg-white/5 rounded-2xl p-4">
                    <p className="text-2xl font-black text-yellow-400">{ghostMatch.targetScore}</p>
                    <p className="text-[10px] text-gray-500 font-black uppercase tracking-widest mt-1">Target</p>
                  </div>
                </div>

                {/* Narrative */}
                <p className="text-gray-300 text-sm leading-relaxed border-l-4 border-purple-500 pl-4">{ghostMatch.narrative}</p>

                {/* 7-day plan */}
                <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                  <p className="text-xs font-black text-purple-400 uppercase tracking-widest">7-Day Battle Plan</p>
                  {ghostMatch.plan?.map((day, i) => (
                    <div key={i} className="flex items-start space-x-3 bg-white/5 rounded-xl p-3">
                      <span className="text-[10px] bg-purple-500/20 text-purple-400 px-2 py-0.5 rounded font-black shrink-0 mt-0.5">{day.day}</span>
                      <p className="text-sm text-gray-300 flex-1">{day.action}</p>
                      <span className="text-[#00ff9d] font-black text-sm shrink-0">+{day.pointsGained}</span>
                    </div>
                  ))}
                </div>

                <p className="text-xs text-gray-600 text-center">
                  Estimated close in <span className="text-white font-bold">{ghostMatch.daysToClose} days</span> at this pace.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
      <header className="mb-10 flex flex-col md:flex-row justify-between items-start md:items-center">
        <div>
          <h2 className="text-4xl font-extrabold tracking-tight text-white flex items-center space-x-3 mb-2">
            <Trophy className="text-yellow-500" size={40} />
            <span>Elite Hall of Fame</span>
          </h2>
          <p className="text-gray-400 mt-2 text-lg font-medium">
            Comparing top performers across productivity and competitive coding.
          </p>
        </div>
        
        <div className="mt-6 md:mt-0 relative group">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 group-focus-within:text-yellow-500 transition-colors" size={20} />
          <input 
            type="text" 
            placeholder="Search users..." 
            className="bg-black/40 border border-white/10 rounded-2xl pl-12 pr-6 py-3.5 text-white focus:outline-none focus:border-yellow-500/50 w-full md:w-80 backdrop-blur-xl transition-all"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
      </header>

      {loading ? (
        <div className="h-96 flex flex-col items-center justify-center space-y-4">
          <Loader2 className="animate-spin text-yellow-500" size={48} />
          <p className="text-gray-400 font-bold animate-pulse">Calculating Global Rankings...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-8">
          {/* Top 3 Spotlight */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-4">
            {filteredLeaders.slice(0, 3).map((player, i) => (
              <div key={i} className={`relative p-8 rounded-3xl border ${i === 0 ? 'bg-gradient-to-br from-yellow-500/20 to-transparent border-yellow-500/30' : 'bg-black/40 border-white/10'} backdrop-blur-2xl flex flex-col items-center text-center shadow-2xl overflow-hidden group`}>
                {i === 0 && <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-yellow-500 to-transparent"></div>}
                <div className="mb-4 transform group-hover:scale-110 transition-transform duration-500">
                  {getRankIcon(i)}
                </div>
                <h3 className="text-2xl font-black text-white mb-1 truncate w-full">{player.name}</h3>
                <p className="text-xs text-gray-500 uppercase tracking-widest font-black mb-4">@{player.userId.split('@')[0]}</p>
                
                <div className="flex items-center space-x-2 bg-white/5 px-4 py-2 rounded-xl mb-6">
                  <Star className="text-yellow-500 fill-yellow-500" size={16} />
                  <span className="text-2xl font-black text-white">{player.eliteScore}</span>
                  <span className="text-xs text-gray-400 font-bold">PTS</span>
                </div>

                <div className="grid grid-cols-2 gap-4 w-full pt-4 border-t border-white/5">
                  <div className="text-center">
                    <p className="text-xs text-gray-500 font-bold uppercase mb-1">Solved</p>
                    <p className="text-lg font-black text-white">{player.totalSolved}</p>
                  </div>
                  <div className="text-center">
                    <p className="text-xs text-gray-500 font-bold uppercase mb-1">Streak</p>
                    <p className="text-lg font-black text-orange-500">{player.streak}d</p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Full List */}
          <div className="bg-black/40 border border-white/10 rounded-[2.5rem] overflow-hidden backdrop-blur-2xl shadow-2xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-white/5 bg-white/5 text-gray-400 text-xs font-black uppercase tracking-widest">
                    <th className="px-8 py-5">Rank</th>
                    <th className="px-8 py-5">Elite User</th>
                    <th className="px-8 py-5">Persona</th>
                    <th className="px-8 py-5">Coding</th>
                    <th className="px-8 py-5">Productivity</th>
                    <th className="px-8 py-5">Elite Score</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {filteredLeaders.map((player, i) => (
                    <tr key={i} className={`group hover:bg-white/5 transition-colors ${player.userId === userProfile.userId ? 'bg-yellow-500/5' : ''}`}>
                      <td className="px-8 py-6">
                        <div className="flex items-center space-x-3">
                          {getRankIcon(i)}
                          {player.userId === userProfile.userId && <span className="text-[10px] bg-yellow-500 text-black px-1.5 py-0.5 rounded font-black uppercase">You</span>}
                        </div>
                      </td>
                      <td className="px-8 py-6">
                        <div className="flex items-center space-x-4">
                          <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-gray-700 to-gray-600 flex items-center justify-center text-white border border-white/10 font-bold">
                            {player.name[0]}
                          </div>
                          <div>
                            <p className="font-bold text-white group-hover:text-yellow-500 transition-colors">{player.name}</p>
                            <p className="text-xs text-gray-500">@{player.userId.split('@')[0]}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-8 py-6 text-sm text-gray-400">
                        <span className="flex items-center">
                          <Zap size={14} className="mr-2 text-orange-500" />
                          {player.aiPersona}
                        </span>
                      </td>
                      <td className="px-8 py-6">
                        <div className="flex flex-col">
                          <span className="text-white font-bold">{player.totalSolved}</span>
                          <span className="text-[10px] text-gray-500 uppercase font-black tracking-tighter">Solved Problems</span>
                        </div>
                      </td>
                      <td className="px-8 py-6">
                        <div className="flex flex-col">
                          <span className="text-white font-bold">{player.points} PTs</span>
                          <span className="text-[10px] text-gray-500 uppercase font-black tracking-tighter">{player.streak} Day Streak</span>
                        </div>
                      </td>
                      <td className="px-8 py-6">
                        <div className="flex items-center space-x-3">
                          <div className="flex items-center space-x-2">
                            <TrendingUp className="text-green-500" size={16} />
                            <span className="text-xl font-black text-white">{player.eliteScore}</span>
                          </div>
                          {/* Ghost Match button — only show for users ranked above current user */}
                          {player.userId !== userProfile.userId && (
                            <button
                              onClick={() => runGhostMatch(player)}
                              title={`Ghost match ${player.name}`}
                              className="ml-2 p-2 rounded-lg bg-purple-500/10 border border-purple-500/20 text-purple-400 hover:bg-purple-500/20 transition-all opacity-0 group-hover:opacity-100"
                            >
                              <Ghost size={16} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
