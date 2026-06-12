import React, { useState } from 'react';
import axios from 'axios';
import { BrainCircuit, Sparkles, Loader2 } from 'lucide-react';
import ReactMarkdown from 'react-markdown';

export default function AIEngine({ activities }) {
  const [analysis, setAnalysis] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const runAnalysis = async () => {
    if (activities.length === 0) {
      setError('Please log some activities first to give the AI context.');
      return;
    }
    
    setLoading(true);
    setError('');
    
    try {
      const res = await axios.post('http://localhost:5001/api/analyze-behavior', {
        activitiesContext: activities.slice(-7) // Send last 7 days max for analysis
      });
      setAnalysis(res.data.analysis);
    } catch (err) {
      const errorMsg = err.response?.data?.error || err.message;
      setError(`Failed to reach the AI Engine matrix. Reason: ${errorMsg}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto w-full pb-16">
      <header className="mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-white flex items-center space-x-3">
            <BrainCircuit className="text-purple-500" size={32} />
            <span>AI WHY Engine</span>
          </h2>
          <p className="text-gray-400 mt-2">Analyze your deep habit patterns to find root causes of failure.</p>
        </div>
        
        <button 
          onClick={runAnalysis}
          disabled={loading}
          className="flex items-center justify-center space-x-2 bg-purple-600/20 text-purple-400 border border-purple-500/30 hover:bg-purple-600/30 transition-all rounded-xl px-5 py-3 font-semibold shadow-[0_0_15px_rgba(168,85,247,0.2)] disabled:opacity-50"
        >
          {loading ? <Loader2 className="animate-spin" size={20} /> : <Sparkles size={20} />}
          <span>{loading ? 'Analyzing Neural Patterns...' : 'Run Deep Analysis'}</span>
        </button>
      </header>

      {error && (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 mb-6 font-medium">
          {error}
        </div>
      )}

      {analysis ? (
        <div className="p-8 rounded-3xl bg-[#111] border border-white/10 shadow-2xl prose prose-invert prose-p:leading-relaxed prose-blue max-w-none">
          <ReactMarkdown>{analysis}</ReactMarkdown>
        </div>
      ) : (
        <div className="h-64 flex flex-col justify-center items-center border border-dashed border-white/10 rounded-3xl bg-white/[0.01]">
          <BrainCircuit className="text-gray-600 mb-4" size={48} />
          <p className="text-gray-500 text-center px-4">Awaiting your command to dissect your productivity patterns.</p>
        </div>
      )}
    </div>
  );
}
