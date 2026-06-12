import { useState, useEffect } from 'react';
import axios from 'axios';
import { GoogleOAuthProvider } from '@react-oauth/google';
import { LayoutDashboard, Brain, MessageSquare, PlusCircle, CalendarCheck, Settings, Sparkles, AlertTriangle, Info, LogOut, Trophy, Sword } from 'lucide-react';

import Dashboard from './components/Dashboard';
import InputForm from './components/InputForm';
import ChatCoach from './components/ChatCoach';
import DigitalTwinProfile from './components/DigitalTwinProfile';
import Schedules from './components/Schedules';
import Simulator from './components/Simulator';
import Leaderboard from './components/Leaderboard';
import Login from './components/Login';
import QuizSystem from './components/QuizSystem';
import TwinAvatar from './components/TwinAvatar';
import SpectatorMode from './components/SpectatorMode';

const API_BASE = 'http://localhost:5000/api';

// IMPORTANT: Replace this with your actual Google Client ID
const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '917624345998-ngq5vpifp0e2odi6p4uuod79nkuc91l8.apps.googleusercontent.com';

function App() {
  const [currentUser, setCurrentUser] = useState(null);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [activities, setActivities] = useState([]);
  const [userProfile, setUserProfile] = useState(null);
  const [isDistracted, setIsDistracted] = useState(false);
  const [microCoachToast, setMicroCoachToast] = useState(null);

  // Check local storage for persistent login
  useEffect(() => {
    const savedUser = localStorage.getItem('digitalTwinUser');
    if (savedUser) {
      handleLogin(JSON.parse(savedUser));
    }
  }, []);

  const handleLogin = async (userData) => {
    setCurrentUser(userData);
    localStorage.setItem('digitalTwinUser', JSON.stringify(userData));
    // Globally append the user ID to all Axios requests for Multi-Tenancy!
    axios.defaults.headers.common['x-user-id'] = userData.id;
    
    // Sync Google Profile to Database instantly
    try {
      await axios.post(`${API_BASE}/auth`, { name: userData.name });
    } catch(e) { console.error('Error syncing auth', e); }

    fetchData();
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setUserProfile(null);
    setActivities([]);
    localStorage.removeItem('digitalTwinUser');
    delete axios.defaults.headers.common['x-user-id'];
  };

  useEffect(() => {
    if (userProfile && activities.length > 0) {
      const interval = setInterval(() => {
        triggerMicroCoach();
      }, 45000); 
      return () => clearInterval(interval);
    }
  }, [userProfile, activities]);

  const fetchData = async () => {
    try {
      const [actRes, profRes] = await Promise.all([
        axios.get(`${API_BASE}/activities`),
        axios.get(`${API_BASE}/profile`)
      ]);
      setActivities(actRes.data);
      setUserProfile(profRes.data);
    } catch (err) {
      console.error('Failed to fetch data', err);
    }
  };

  const speakText = (text, persona) => {
     if ('speechSynthesis' in window) {
       window.speechSynthesis.cancel();
       const utterance = new SpeechSynthesisUtterance(text);
       utterance.rate = 1.05;
       utterance.pitch = persona === 'Ruthless Analyst' ? 0.8 : 1.2; 
       window.speechSynthesis.speak(utterance);
     }
  };

  const triggerMicroCoach = async () => {
    if (Math.random() > 0.4) return; // 40% chance
    try {
      const persona = userProfile?.aiPersona || 'Supportive Mentor';
      const res = await axios.post('http://localhost:5001/api/micro-coach', {
        currentContext: userProfile?.context || 'Normal',
        aiPersona: persona,
        recentActivity: activities[activities.length - 1]
      });
      setMicroCoachToast(res.data.message);
      speakText(res.data.message, persona);
      setTimeout(() => setMicroCoachToast(null), 8000); 
    } catch (e) {
      console.error(e);
    }
  };

  // If not logged in, show purely the Login Screen
  if (!currentUser) {
    return (
      <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
        <Login onLoginSuccess={handleLogin} />
      </GoogleOAuthProvider>
    );
  }

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#030303] text-gray-100 font-sans relative">
      
      {/* Background Glows - Fixed */}
      <div className="fixed top-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-600/20 rounded-full blur-[120px] pointer-events-none z-0"></div>
      <div className="fixed bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-purple-600/20 rounded-full blur-[120px] pointer-events-none z-0"></div>
      
      {/* Micro-Coaching Toast */}
      {microCoachToast && (
        <div className="fixed top-6 right-6 max-w-sm bg-black/80 backdrop-blur-xl border border-white/10 text-white p-5 rounded-2xl shadow-[0_0_30px_rgba(0,255,157,0.2)] z-50 animate-bounce cursor-pointer flex items-start space-x-4">
          <div className="p-2 bg-emerald-500/20 rounded-full shrink-0 mt-1">
             <Info className="text-emerald-400" size={20} />
          </div>
          <div>
            <h4 className="font-bold text-sm text-gray-400 mb-1 flex items-center">AI Coaching Tip</h4>
            <p className="text-md font-medium text-white">{microCoachToast}</p>
          </div>
        </div>
      )}

      {/* Sidebar */}
      <aside className="w-72 border-r border-white/5 bg-white/[0.02] backdrop-blur-3xl flex flex-col p-6 space-y-8 z-10 hidden md:flex sticky top-0 h-screen overflow-y-auto shrink-0">
        <div className="flex items-center space-x-3">
          <div className="relative">
            <TwinAvatar 
              userProfile={userProfile} 
              activities={activities} 
              size={52} 
              forceState={isDistracted ? 'glitchy' : null} 
            />
            {userProfile?.currentStreak >= 3 && (
              <span className="absolute -top-1 -right-1 text-[10px] bg-orange-500 text-white rounded-full w-5 h-5 flex items-center justify-center font-black shadow-lg">{userProfile.currentStreak}</span>
            )}
          </div>
          <div className="flex flex-col truncate">
            <h1 className="text-lg font-bold tracking-tight text-white truncate">{currentUser.name}</h1>
            <span className="text-xs text-[#00b8ff] font-bold tracking-wider truncate">{userProfile?.aiPersona || 'Authenticating...'}</span>
          </div>
        </div>
        
        <nav className="flex-1 space-y-2 mt-4">
          {[
            { id: 'dashboard', icon: LayoutDashboard, label: 'Dashboard' },
            { id: 'log', icon: PlusCircle, label: 'Log Productivity' },
            { id: 'schedules', icon: CalendarCheck, label: 'Tasks & Schedules' },
            { id: 'quiz', icon: Brain, label: 'Technical Quiz' },
            { id: 'simulator', icon: Sparkles, label: 'Predict Future' },
            { id: 'chat', icon: MessageSquare, label: 'AI Voice Coach' },
            { id: 'leaderboard', icon: Trophy, label: 'Global Ranking' },
            { id: 'spectator', icon: Sword, label: 'AI Arena' },
            { id: 'profile', icon: Settings, label: 'Profile Details' },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-xl transition-all duration-300 ${
                activeTab === tab.id 
                  ? 'bg-white/10 text-[#00ff9d] border-l-4 border-[#00ff9d] shadow-[inset_0_0_20px_rgba(0,255,157,0.05)]' 
                  : 'text-gray-400 hover:text-white hover:bg-white/5 border-l-4 border-transparent'
              }`}
            >
              <div className="flex items-center space-x-3">
                <tab.icon size={20} />
                <span className="font-bold text-[15px]">{tab.label}</span>
              </div>
            </button>
          ))}
        </nav>

        <button onClick={handleLogout} className="mt-auto flex items-center justify-center p-3 rounded-xl border border-red-500/30 text-red-500 hover:bg-red-500/10 font-bold transition-all">
          <LogOut size={18} className="mr-2" /> Disconnect
        </button>
      </aside>

      {/* Main Content Area - Scrollable, full remaining width */}
      <main className="flex-1 min-w-0 overflow-y-auto h-screen z-10 p-6 md:p-8 lg:p-10 bg-transparent">
        <div className="w-full pb-24">
          {activeTab === 'dashboard' && (
            <Dashboard 
              activities={activities} 
              userProfile={userProfile} 
              isDistracted={isDistracted} 
              onToggleDistraction={() => setIsDistracted(!isDistracted)} 
            />
          )}
          {activeTab === 'schedules' && <Schedules />}
          {activeTab === 'log' && <InputForm onActivityAdded={fetchData} onSuccess={() => setActiveTab('dashboard')} userProfile={userProfile} />}
          {activeTab === 'simulator' && <Simulator activities={activities} userProfile={userProfile} />}
          {activeTab === 'chat' && (
            <ChatCoach 
              activities={activities} 
              userProfile={userProfile} 
              isDistracted={isDistracted} 
            />
          )}
          {activeTab === 'leaderboard' && <Leaderboard userProfile={userProfile} />}
          {activeTab === 'quiz' && <QuizSystem userProfile={userProfile} activities={activities} />}
          {activeTab === 'profile' && <DigitalTwinProfile userProfile={userProfile} onProfileUpdated={fetchData} />}
          {activeTab === 'spectator' && <SpectatorMode userProfile={userProfile} activities={activities} />}
        </div>
      </main>
      
      {/* Mobile nav */}
      <div className="md:hidden fixed bottom-0 w-full flex justify-around bg-black/80 backdrop-blur-xl border-t border-white/5 px-4 py-3 z-50">
         {['dashboard', 'log', 'schedules', 'quiz', 'spectator', 'leaderboard'].map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`p-3 rounded-full transition-all ${activeTab === tab ? 'text-[#00ff9d] bg-[#00ff9d]/10' : 'text-gray-500'}`}
            >
              {tab === 'dashboard' ? <LayoutDashboard size={24} /> : 
               tab === 'log' ? <PlusCircle size={24} /> : 
               tab === 'schedules' ? <CalendarCheck size={24} /> : 
               tab === 'quiz' ? <Brain size={24} /> :
               tab === 'spectator' ? <Sword size={24} /> :
               tab === 'leaderboard' ? <Trophy size={24} /> : <Sparkles size={24} /> }
            </button>
          ))}
      </div>
    </div>
  );
}

export default App;
