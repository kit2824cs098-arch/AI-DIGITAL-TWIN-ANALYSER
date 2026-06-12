import React, { useState, useRef, useEffect } from 'react';
import axios from 'axios';
import { Send, Bot, User, Loader2, Mic, Volume2, Info, VolumeX, AlertTriangle, Zap } from 'lucide-react';
import ReactMarkdown from 'react-markdown';

export default function ChatCoach({ activities, userProfile, isDistracted }) {
  const [messages, setMessages] = useState([
    { role: 'assistant', content: `Hi there! I am your personal **${userProfile?.aiPersona || 'AI Coach'}**. How can I help you optimize your day?` }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const lastDistractionRef = useRef(false);
  const bottomRef = useRef(null);

  // Distraction Interrupt Logic
  useEffect(() => {
    if (isDistracted && !lastDistractionRef.current) {
      const persona = userProfile?.aiPersona || 'Supportive Mentor';
      const msg = persona === 'Ruthless Analyst' 
        ? "🚨 **SYSTEM OVERRIDE**: I see you're on YouTube again. Get back to work NOW or your streak is toast."
        : "💡 **Gentle Reminder**: Your twin noticed you've drifted off to YouTube. Let's refocus on your goals!";
      
      setMessages(prev => [...prev, { role: 'assistant', content: msg, isInterrupt: true }]);
      speakText(msg);
    }
    lastDistractionRef.current = isDistracted;
  }, [isDistracted]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Voice Speech-to-Text Setup
  let recognition;
  if ('webkitSpeechRecognition' in window) {
    recognition = new window.webkitSpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    
    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setInput(transcript);
      handleVoiceSend(transcript);
    };

    recognition.onerror = (event) => {
       console.error("Speech recognition error", event.error);
       setIsListening(false);
    };
    
    recognition.onend = () => {
       setIsListening(false);
    };
  }

  const toggleListen = () => {
    if (isListening) {
      recognition?.stop();
      setIsListening(false);
    } else {
      recognition?.start();
      setIsListening(true);
    }
  };

  const speakText = (text) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text.replace(/[#*`]/g, ''));
      const persona = userProfile?.aiPersona || 'Supportive Mentor';
      
      // Set persona-based voice properties
      utterance.rate = persona === 'Ruthless Analyst' ? 1.2 : 0.95;
      utterance.pitch = persona === 'Ruthless Analyst' ? 0.7 : 1.2;
      
      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);
      
      window.speechSynthesis.speak(utterance);
    }
  };

  const stopSpeaking = () => {
    window.speechSynthesis.cancel();
    setIsSpeaking(false);
  };

  const handleVoiceSend = async (voiceInput) => {
    await sendToAI(voiceInput, true);
  };

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!input.trim() || loading) return;
    const userMessage = input.trim();
    setInput('');
    await sendToAI(userMessage, false);
  };

  const sendToAI = async (messageText, isVoiceMode) => {
    setMessages(prev => [...prev, { role: 'user', content: messageText }]);
    setLoading(true);

    try {
      const res = await axios.post('http://localhost:5001/api/chat', {
        message: messageText,
        activitiesContext: activities.slice(-7),
        isVoice: isVoiceMode,
        aiPersona: userProfile?.aiPersona || 'Supportive Mentor'
      });
      const aiReply = res.data.reply;
      setMessages(prev => [...prev, { role: 'assistant', content: aiReply }]);
      
      if (isVoiceMode) {
         speakText(aiReply);
      }
    } catch (err) {
      const errorMsg = err.response?.data?.error || err.message;
      setMessages(prev => [...prev, { role: 'assistant', content: `I'm sorry, I cannot connect to the network right now. Error: ${errorMsg}` }]);
    } finally {
      setLoading(false);
    }
  };

  const themeColor = userProfile?.aiPersona === 'Ruthless Analyst' ? 'text-[#ff003c]' : 'text-[#00b8ff]';
  const themeBorder = userProfile?.aiPersona === 'Ruthless Analyst' ? 'border-[#ff003c]' : 'border-[#00b8ff]';
  const themeBg = userProfile?.aiPersona === 'Ruthless Analyst' ? 'bg-[#ff003c]' : 'bg-[#00b8ff]';

  return (
    <div className="w-full flex flex-col" style={{ height: 'calc(100vh - 100px)' }}>
      <header className="mb-6 flex-shrink-0 flex flex-col items-start justify-end">
        <h2 className={`text-4xl font-extrabold tracking-tight ${themeColor} flex items-center space-x-3 mb-2`}>
          <Volume2 size={40} />
          <span>Intelligent AI Coach</span>
        </h2>
        <p className="text-gray-400 font-medium text-base md:text-lg flex items-center">
          <Info className="mr-2 text-blue-400" size={18} />
          Chat or talk with your AI Coach. It already knows everything you've logged in the Dashboard!
        </p>
      </header>

      <div className="flex-1 overflow-hidden flex flex-col bg-black/60 backdrop-blur-2xl border border-white/10 rounded-3xl shadow-2xl relative">
        <div className={`absolute top-0 left-0 w-full h-1 ${themeBg}`}></div>
        
        <div className="flex-1 overflow-y-auto p-6 md:p-8 space-y-8 scrollbar-hide">
          {messages.map((msg, index) => (
            <div key={index} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} ${msg.isInterrupt ? 'animate-bounce' : ''}`}>
              <div className={`flex max-w-[85%] md:max-w-[75%] space-x-4 ${msg.role === 'user' ? 'flex-row-reverse space-x-reverse' : ''}`}>
                <div className={`flex-shrink-0 w-12 h-12 rounded-full flex items-center justify-center border-2 ${
                  msg.role === 'user' 
                    ? 'bg-white/10 text-white border-white/20' 
                    : msg.isInterrupt 
                      ? 'bg-red-500/20 text-red-500 border-red-500' 
                      : `bg-black/80 ${themeColor} ${themeBorder}/50 shadow-lg`
                }`}>
                  {msg.role === 'user' ? <User size={20} /> : msg.isInterrupt ? <AlertTriangle size={24} /> : <Bot size={24} />}
                </div>
                <div className={`relative p-5 rounded-2xl text-base font-medium leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-[#00b8ff]/20 text-white border border-[#00b8ff]/30 rounded-tr-md'
                    : msg.isInterrupt
                      ? 'bg-red-900/20 border border-red-500 text-red-200 rounded-tl-md'
                      : `bg-black/50 border border-white/10 text-gray-200 rounded-tl-md prose prose-invert`
                }`}>
                  {msg.role === 'user' ? (
                    <p className="whitespace-pre-wrap">{msg.content}</p>
                  ) : (
                    <ReactMarkdown>{msg.content}</ReactMarkdown>
                  )}
                  
                  {msg.role === 'assistant' && (
                    <button 
                      onClick={() => speakText(msg.content)}
                      className="absolute -right-12 top-2 p-2 rounded-full bg-white/5 text-gray-500 hover:text-white hover:bg-white/10 transition-all"
                      title="Read aloud"
                    >
                      <Volume2 size={16} />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex justify-start">
               <div className="flex max-w-[85%] space-x-4">
                 <div className={`w-12 h-12 rounded-full bg-black/80 ${themeColor} ${themeBorder}/50 flex items-center justify-center animate-pulse`}>
                    <Bot size={24} />
                 </div>
                 <div className="p-5 rounded-2xl bg-black/50 border border-white/10 text-gray-400 rounded-tl-md flex items-center space-x-3">
                    <Loader2 className="animate-spin" size={18} />
                    <span className="font-bold text-sm">Drafting response...</span>
                 </div>
               </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        <form onSubmit={sendMessage} className="p-4 md:p-6 border-t border-white/10 bg-[#050505] flex space-x-3 items-center">
          <button 
            type="button" 
            onClick={toggleListen}
            className={`p-4 rounded-xl transition-all ${isListening ? 'bg-red-500 text-white border border-red-500 animate-pulse' : 'bg-white/5 text-gray-300 hover:bg-white/10 border border-white/10'}`}
            title="Talk to AI"
          >
            <Mic size={24} />
          </button>
          <input 
            type="text" 
            placeholder="Type your message here..." 
            className={`flex-1 bg-black/60 border border-white/20 rounded-xl px-6 py-4 text-white focus:outline-none focus:border-[#00b8ff] text-base font-medium transition-colors`}
            value={input}
            onChange={e => setInput(e.target.value)}
          />
          <button 
            type="submit" 
            disabled={loading || !input.trim()}
            className={`bg-[#00b8ff] hover:bg-[#00b8ff]/80 text-black rounded-xl px-8 py-4 font-black transition-all disabled:opacity-50 flex items-center shadow-lg`}
          >
            <span>Send</span>
          </button>
        </form>
      </div>
    </div>
  );
}
