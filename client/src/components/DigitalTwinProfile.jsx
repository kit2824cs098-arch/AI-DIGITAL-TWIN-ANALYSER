import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { UserCircle, Save, Loader2, Award, Zap, Info, Code, Github, CheckCircle, Cpu, Brain, AlertTriangle, ShieldCheck } from 'lucide-react';

// Platform config: label, placeholder, color, fieldKey
const PLATFORMS = [
  { label: 'GitHub', placeholder: 'e.g. torvalds', color: '#ffffff', field: 'githubUsername' },
  { label: 'CodeForces', placeholder: 'e.g. tourist', color: '#ff4444', field: 'codeforcesUsername' },
  { label: 'LeetCode', placeholder: 'e.g. neal_wu', color: '#f89f1b', field: 'leetcodeUsername' },
  { label: 'CodeChef', placeholder: 'e.g. gennady.korotkevich', color: '#5b4638', field: 'codechefUsername' },
  { label: 'HackerRank', placeholder: 'e.g. dhruv_chauhan', color: '#2ec866', field: 'hackerrankUsername' },
  { label: 'AtCoder', placeholder: 'e.g. tourist', color: '#00b8ff', field: 'atcoderUsername' },
];

export default function DigitalTwinProfile({ userProfile, onProfileUpdated }) {
  const [formData, setFormData] = useState({
    name: '',
    context: 'Normal Day',
    aiPersona: 'Supportive Mentor',
    studyHabits: '',
    sleepPattern: '',
    githubUsername: '',
    codeforcesUsername: '',
    leetcodeUsername: '',
    codechefUsername: '',
    hackerrankUsername: '',
    atcoderUsername: ''
  });
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [shadowCoder, setShadowCoder] = useState(null);
  const [shadowLoading, setShadowLoading] = useState(false);
  const [shadowError, setShadowError] = useState('');

  useEffect(() => {
    if (userProfile) {
      setFormData({
        name: userProfile.name || '',
        context: userProfile.context || 'Normal Day',
        aiPersona: userProfile.aiPersona || 'Supportive Mentor',
        studyHabits: userProfile.studyHabits || '',
        sleepPattern: userProfile.sleepPattern || '',
        githubUsername: userProfile.githubUsername || '',
        codeforcesUsername: userProfile.codeforcesUsername || '',
        leetcodeUsername: userProfile.leetcodeUsername || '',
        codechefUsername: userProfile.codechefUsername || '',
        hackerrankUsername: userProfile.hackerrankUsername || '',
        atcoderUsername: userProfile.atcoderUsername || ''
      });
    }
  }, [userProfile]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setSuccess(false);
    try {
      await axios.put('http://localhost:5000/api/profile', formData);
      onProfileUpdated();
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const runShadowCoder = async () => {
    if (!formData.githubUsername) {
      setShadowError('Please enter your GitHub username first.');
      return;
    }
    setShadowLoading(true);
    setShadowError('');
    setShadowCoder(null);
    try {
      const res = await axios.post('http://localhost:5001/api/github-analyze', {
        githubUsername: formData.githubUsername
      });
      setShadowCoder(res.data);
    } catch (err) {
      setShadowError(err.response?.data?.error || 'Analysis failed. Try again.');
    } finally {
      setShadowLoading(false);
    }
  };

  const applyShadowTopics = async () => {
    if (!shadowCoder?.suggestedWeakTopics?.length) return;
    try {
      await axios.put('http://localhost:5000/api/profile', {
        weakTopics: shadowCoder.suggestedWeakTopics
      });
      onProfileUpdated();
      setShadowCoder(prev => ({ ...prev, applied: true }));
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="w-full pb-16 font-sans">
      <header className="mb-10">
        <h2 className="text-4xl font-extrabold tracking-tight text-white flex items-center space-x-3 mb-2">
          <UserCircle className="text-[#00ff9d]" size={40} />
          <span>My Profile & Integrations</span>
        </h2>
        <p className="text-gray-400 mt-2 text-lg font-medium flex items-center">
          <Info className="mr-2 text-blue-400 shrink-0" size={18} />
          Set your AI Coach personality and connect all your coding accounts to see live stats on the Dashboard.
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 border-t border-white/5 pt-10">
        
        <form onSubmit={handleSubmit} className="lg:col-span-8 p-8 md:p-10 rounded-3xl bg-black/60 border border-white/10 backdrop-blur-3xl shadow-2xl flex flex-col space-y-10 relative overflow-hidden">
          
          <div className="absolute -top-32 -left-32 w-80 h-80 bg-[#00ff9d]/5 rounded-full blur-[100px] pointer-events-none"></div>

          {/* Shadow Coder — GitHub Analysis */}
          <div className="relative z-10 w-full bg-gradient-to-br from-[#0d1f1a] to-black/60 border border-[#00ff9d]/20 p-6 rounded-2xl">
            <h3 className="text-xl font-bold text-white mb-2 flex items-center">
              <Cpu className="text-[#00ff9d] mr-2" size={22} /> Shadow Coder Analysis
              <span className="ml-3 text-[10px] bg-[#00ff9d]/20 text-[#00ff9d] px-2 py-0.5 rounded font-black uppercase tracking-widest">NEW</span>
            </h3>
            <p className="text-gray-500 text-sm mb-5">Your AI Twin reads your actual GitHub repos to find real coding patterns and auto-set your weak topics for the Quiz system.</p>

            {!shadowCoder && !shadowLoading && (
              <button
                type="button"
                onClick={runShadowCoder}
                disabled={!formData.githubUsername}
                className="flex items-center space-x-2 px-5 py-3 rounded-xl bg-[#00ff9d]/10 border border-[#00ff9d]/30 text-[#00ff9d] font-bold hover:bg-[#00ff9d]/20 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Brain size={18} />
                <span>Scan My Code</span>
              </button>
            )}

            {shadowLoading && (
              <div className="flex items-center space-x-3 text-gray-400">
                <Loader2 className="animate-spin text-[#00ff9d]" size={22} />
                <span className="text-sm font-medium animate-pulse">Your twin is scanning your repositories...</span>
              </div>
            )}

            {shadowError && (
              <div className="flex items-center space-x-2 text-red-400 text-sm">
                <AlertTriangle size={16} /><span>{shadowError}</span>
              </div>
            )}

            {shadowCoder && !shadowLoading && (
              <div className="space-y-5 animate-fadeIn">
                {/* Headline narrative */}
                <div className="p-4 rounded-xl bg-black/60 border border-[#00ff9d]/20">
                  <p className="text-sm font-bold text-[#00b8ff] uppercase tracking-widest mb-1">Twin Observation</p>
                  <p className="text-gray-100 font-medium leading-relaxed">{shadowCoder.narrative}</p>
                  <p className="mt-2 text-xs text-gray-500">Code Personality: <span className="text-[#00ff9d] font-bold">{shadowCoder.codePersonality}</span></p>
                </div>

                {/* Patterns */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs font-black text-red-400 uppercase tracking-widest mb-2">⚠ Weak Patterns</p>
                    <div className="flex flex-wrap gap-2">
                      {shadowCoder.weakPatterns?.map((p, i) => (
                        <span key={i} className="px-3 py-1 bg-red-500/10 border border-red-500/20 rounded-full text-xs text-red-400 font-bold">{p}</span>
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="text-xs font-black text-emerald-400 uppercase tracking-widest mb-2">✓ Strong Patterns</p>
                    <div className="flex flex-wrap gap-2">
                      {shadowCoder.strongPatterns?.map((p, i) => (
                        <span key={i} className="px-3 py-1 bg-emerald-500/10 border border-emerald-500/20 rounded-full text-xs text-emerald-400 font-bold">{p}</span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Suggested topics + apply */}
                <div className="p-4 rounded-xl bg-white/5 border border-white/10">
                  <p className="text-xs font-black text-purple-400 uppercase tracking-widest mb-3">Suggested Quiz Focus Topics</p>
                  <div className="flex flex-wrap gap-2 mb-4">
                    {shadowCoder.suggestedWeakTopics?.map((t, i) => (
                      <span key={i} className="px-3 py-1 bg-purple-500/10 border border-purple-500/20 rounded-full text-xs text-purple-400 font-bold">{t}</span>
                    ))}
                  </div>
                  {shadowCoder.applied ? (
                    <span className="flex items-center text-[#00ff9d] text-sm font-bold">
                      <ShieldCheck size={16} className="mr-2" /> Applied to Quiz Profile!
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={applyShadowTopics}
                      className="px-5 py-2.5 rounded-xl bg-purple-500/20 border border-purple-500/30 text-purple-300 font-bold text-sm hover:bg-purple-500/30 transition-all"
                    >
                      Apply Topics to My Profile
                    </button>
                  )}
                </div>

                <button type="button" onClick={runShadowCoder} className="text-xs text-gray-500 hover:text-gray-300 underline transition-colors">
                  Re-scan
                </button>
              </div>
            )}
          </div>

          {/* All Platform Integrations */}
          <div className="relative z-10 w-full bg-white/5 border border-white/10 p-6 rounded-2xl">
            <h3 className="text-xl font-bold text-white mb-6 flex items-center">
              <Code className="text-[#00b8ff] mr-2" /> Coding Platform Accounts
            </h3>
            <p className="text-gray-500 text-sm mb-6">Save your usernames and your live stats will automatically appear on your Dashboard!</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {PLATFORMS.map(platform => (
                <div key={platform.field}>
                  <label className="block text-sm font-bold mb-2 flex items-center" style={{ color: platform.color }}>
                    <span className="w-2 h-2 rounded-full mr-2 inline-block" style={{ backgroundColor: platform.color }}></span>
                    {platform.label} Username
                  </label>
                  <input
                    type="text"
                    placeholder={platform.placeholder}
                    className="w-full bg-black/80 border border-white/20 rounded-xl px-4 py-3.5 text-white focus:outline-none transition-colors text-base font-medium"
                    style={{ '--tw-ring-color': platform.color }}
                    value={formData[platform.field]}
                    onChange={(e) => setFormData({...formData, [platform.field]: e.target.value})}
                    onFocus={e => e.target.style.borderColor = platform.color}
                    onBlur={e => e.target.style.borderColor = 'rgba(255,255,255,0.2)'}
                  />
                </div>
              ))}
            </div>
          </div>

          {/* AI Persona Selection */}
          <div className="relative z-10 w-full">
            <label className="block text-base font-bold text-[#00b8ff] mb-4">Choose your AI Coach's Personality</label>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {['Ruthless Analyst', 'Supportive Mentor'].map((persona) => (
                 <button
                   key={persona}
                   type="button"
                   onClick={() => setFormData({...formData, aiPersona: persona})}
                   className={`p-6 rounded-2xl text-left border-2 transition-all ${
                     formData.aiPersona === persona 
                       ? 'bg-[#00b8ff]/10 border-[#00b8ff] shadow-[0_0_20px_rgba(0,184,255,0.2)]' 
                       : 'bg-black/50 border-white/10 hover:border-white/30 text-gray-400'
                   }`}
                 >
                   <h3 className={`text-xl font-bold mb-2 ${formData.aiPersona === persona ? 'text-white' : ''}`}>{persona}</h3>
                   <p className={`text-sm ${formData.aiPersona === persona ? 'text-gray-300' : 'text-gray-500'}`}>
                     {persona === 'Ruthless Analyst' ? 'Extremely direct and pushes you hard every day.' : 'Kind, encouraging, and focused on sustainable growth.'}
                   </p>
                 </button>
              ))}
            </div>
          </div>

          {/* Context */}
          <div className="relative z-10 w-full border-t border-white/10 pt-10">
            <label className="block text-base font-bold text-white mb-4">What kind of week are you having right now?</label>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {['Normal Day', 'Exam Week', 'Weekend Reset', 'Hackathon'].map((ctx) => (
                 <button
                   key={ctx}
                   type="button"
                   onClick={() => setFormData({...formData, context: ctx})}
                   className={`py-4 px-3 rounded-xl text-sm font-bold transition-all ${
                     formData.context === ctx 
                       ? 'bg-[#00ff9d] text-black shadow-[0_0_15px_rgba(0,255,157,0.4)] scale-105' 
                       : 'bg-white/5 text-gray-300 hover:bg-white/10 border border-white/10'
                   }`}
                 >
                   {ctx}
                 </button>
              ))}
            </div>
          </div>

          {/* Personal Info */}
          <div className="space-y-6 relative z-10 border-t border-white/10 pt-10">
            <div>
              <label className="block text-sm font-bold text-gray-300 mb-2">Your Full Name</label>
              <input 
                type="text" 
                placeholder="e.g. John Doe"
                className="w-full max-w-lg bg-black/80 border border-white/20 rounded-xl px-5 py-4 text-white focus:outline-none focus:border-[#00ff9d] transition-colors text-lg font-medium [color-scheme:dark]"
                value={formData.name}
                onChange={(e) => setFormData({...formData, name: e.target.value})}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-3xl">
              <div>
                <label className="block text-sm font-bold text-gray-300 mb-2">Typical Work/Study Schedule</label>
                <input 
                  type="text" 
                  placeholder="e.g. 9 AM to 5 PM"
                  className="w-full bg-black/80 border border-white/20 rounded-xl px-5 py-4 text-white focus:outline-none focus:border-[#00ff9d] transition-colors text-lg font-medium"
                  value={formData.studyHabits}
                  onChange={(e) => setFormData({...formData, studyHabits: e.target.value})}
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-gray-300 mb-2">Sleep Goal</label>
                <input 
                  type="text" 
                  placeholder="e.g. 8 Hours"
                  className="w-full bg-black/80 border border-white/20 rounded-xl px-5 py-4 text-white focus:outline-none focus:border-[#00ff9d] transition-colors text-lg font-medium"
                  value={formData.sleepPattern}
                  onChange={(e) => setFormData({...formData, sleepPattern: e.target.value})}
                />
              </div>
            </div>
          </div>

          {/* Submit */}
          <div className="pt-6 relative z-10 flex items-center space-x-6 w-full max-w-md">
            <button 
              type="submit" 
              disabled={loading}
              className="flex-1 flex items-center justify-center space-x-2 bg-gradient-to-r from-[#00ff9d] to-[#00b8ff] hover:brightness-110 transition-all duration-300 rounded-xl py-5 font-black text-black text-lg shadow-[0_10px_30px_rgba(0,255,157,0.3)] disabled:opacity-50"
            >
              {loading ? <Loader2 className="animate-spin" size={24} /> : <Save size={24} />}
              <span>{loading ? 'Saving...' : 'Save Profile'}</span>
            </button>
            {success && (
              <span className="text-[#00ff9d] font-bold flex items-center">
                <CheckCircle className="mr-2" size={20}/> Saved!
              </span>
            )}
          </div>
        </form>
        
        {/* Gamification Stats Sidebar */}
        <div className="lg:col-span-4 flex flex-col space-y-6">
          {userProfile && (
            <div className="bg-black/60 border border-yellow-500/20 rounded-3xl p-8 backdrop-blur-xl flex flex-col items-center justify-center text-center shadow-2xl relative overflow-hidden h-64">
              <div className="absolute bottom-0 right-0 w-32 h-32 bg-yellow-500/10 rounded-full blur-[60px]"></div>
              <h4 className="text-gray-400 font-bold uppercase tracking-widest mb-4">Total Points Earned</h4>
              <p className="text-6xl font-black text-yellow-500 flex items-center justify-center drop-shadow-[0_0_15px_rgba(234,179,8,0.5)]">
                <Award size={48} className="mr-3"/> {userProfile.points}
              </p>
            </div>
          )}
          {userProfile && (
            <div className="bg-black/60 border border-orange-500/20 rounded-3xl p-8 backdrop-blur-xl flex flex-col items-center justify-center text-center shadow-2xl relative overflow-hidden h-64">
              <div className="absolute top-0 left-0 w-32 h-32 bg-orange-500/10 rounded-full blur-[60px]"></div>
              <h4 className="text-gray-400 font-bold uppercase tracking-widest mb-4">Highest Streak</h4>
              <p className="text-6xl font-black text-orange-500 flex items-center justify-center drop-shadow-[0_0_15px_rgba(249,115,22,0.5)]">
                <Zap size={48} className="mr-3"/> {userProfile.highestStreak}
              </p>
            </div>
          )}
          <div className="bg-black/60 border border-white/10 rounded-3xl p-6 backdrop-blur-xl">
            <h4 className="text-gray-300 font-bold text-sm mb-4 uppercase tracking-wider">Connected Platforms</h4>
            <div className="space-y-2">
              {PLATFORMS.map(p => {
                const isLinked = !!userProfile?.[p.field];
                return (
                  <div key={p.field} className="flex items-center justify-between py-2 border-b border-white/5 last:border-0">
                    <span className="text-sm font-bold" style={{ color: p.color }}>{p.label}</span>
                    <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${isLinked ? 'bg-emerald-500/20 text-emerald-400' : 'bg-white/5 text-gray-600'}`}>
                      {isLinked ? '● Linked' : '○ Not Set'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
