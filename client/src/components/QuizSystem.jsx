import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Brain, Code, TerminalSquare, Layers, Award, Flame, Star, ArrowLeft, CheckCircle2, XCircle, Trophy, History, Target, Lightbulb, Play, Terminal, Loader2 as RunLoader } from 'lucide-react';

const API_BASE = 'http://localhost:5000/api';
const AI_ENGINE_URL = 'http://localhost:5001/api/generate-quiz';

const QuizSystem = ({ userProfile, activities }) => {
  const [activeQuizType, setActiveQuizType] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState({});
  const [loading, setLoading] = useState(false);
  const [quizFinished, setQuizFinished] = useState(false);
  const [score, setScore] = useState({ correct: 0, xpEarned: 0 });
  const [quizHistory, setQuizHistory] = useState([]);
  const [analyzing, setAnalyzing] = useState(false);
  // Code execution state
  const [editableCode, setEditableCode] = useState('');
  const [runOutput, setRunOutput] = useState(null); // { stdout, stderr, error }
  const [running, setRunning] = useState(false);

  useEffect(() => {
    fetchHistory();
  }, []);

  const fetchHistory = async () => {
    try {
      const res = await axios.get(`${API_BASE}/quiz-history`);
      setQuizHistory(res.data);
    } catch (e) { console.error("Could not fetch quiz history", e); }
  };

  const quizTypes = [
    {
      id: 'Daily',
      title: 'Daily Coding Quiz',
      icon: TerminalSquare,
      color: 'from-blue-500 to-cyan-500',
      description: '3 daily questions (Easy → Medium). Keeps you consistent.'
    },
    {
      id: 'Concept',
      title: 'Concept Quiz',
      icon: Layers,
      color: 'from-purple-500 to-pink-500',
      description: 'Test deep knowledge in DBMS, OS, Networks, & OOP.'
    },
    {
      id: 'Debugging',
      title: 'Debugging Quiz',
      icon: Code,
      color: 'from-orange-500 to-red-500',
      description: 'Spot the subtle bug in these code snippets.'
    },
    {
      id: 'Mix',
      title: 'MCQ + Mini Problem Mix',
      icon: Brain,
      color: 'from-emerald-500 to-teal-500',
      description: '2 MCQs and 1 small output trace to keep you sharp.'
    }
  ];

  const startQuiz = async (type) => {
    setActiveQuizType(type);
    setLoading(true);
    setQuizFinished(false);
    setSelectedAnswers({});
    setCurrentQuestionIndex(0);
    setScore({ correct: 0, xpEarned: 0 });
    setEditableCode('');
    setRunOutput(null);

    try {
      const response = await axios.post(AI_ENGINE_URL, {
        userLevel: userProfile?.quizLevel || 'Beginner',
        weakTopics: userProfile?.weakTopics || [],
        codeforcesRating: userProfile?.codeforcesUsername ? 'Not Synced' : 'N/A', // Simple mock for now
        totalSolved: userProfile?.totalSolved || 0,
        quizType: type,
        githubUsername: userProfile?.githubUsername || ''
      });
      
      setQuestions(response.data.questions);
    } catch (error) {
      console.error("Failed to generate quiz", error);
      alert("Error generating quiz. Please make sure the AI Engine is running.");
      setActiveQuizType(null);
    } finally {
      setLoading(false);
    }
  };

  const handleAnswerSelect = (optionIndex) => {
    // Only allow selecting if not already answered
    if (selectedAnswers[currentQuestionIndex] !== undefined) return;

    const currentQ = questions[currentQuestionIndex];
    const isCorrect = optionIndex === currentQ.correctOption;
    
    setSelectedAnswers({
      ...selectedAnswers,
      [currentQuestionIndex]: {
        selected: optionIndex,
        isCorrect
      }
    });

    if (isCorrect) {
      setScore(prev => ({ correct: prev.correct + 1, xpEarned: prev.xpEarned + 10 }));
    }
  };

  const nextQuestion = () => {
    setEditableCode('');
    setRunOutput(null);
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
    } else {
      finishQuiz();
    }
  };

  // Detect programming language from code snippet
  const detectLanguage = (code) => {
    if (!code) return null;
    if (/^\s*#include|cout\s*<<|int\s+main\s*\(/.test(code)) return { lang: 'cpp', version: '10.2.0', file: 'main.cpp' };
    if (/^\s*import\s+java|public\s+class|System\.out/.test(code)) return { lang: 'java', version: '15.0.2', file: 'Main.java' };
    if (/def\s+\w+|print\s*\(|import\s+\w/.test(code)) return { lang: 'python', version: '3.10.0', file: 'main.py' };
    if (/function\s+\w+|const\s+\w+|let\s+\w+|console\.log/.test(code)) return { lang: 'javascript', version: '18.15.0', file: 'main.js' };
    return { lang: 'python', version: '3.10.0', file: 'main.py' }; // default
  };

  const runCode = async (codeToRun) => {
    const langInfo = detectLanguage(codeToRun);
    if (!langInfo) return;
    setRunning(true);
    setRunOutput(null);
    try {
      const res = await fetch('https://emkc.org/api/v2/piston/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          language: langInfo.lang,
          version: langInfo.version,
          files: [{ name: langInfo.file, content: codeToRun }],
          stdin: '',
          args: [],
          run_timeout: 5000
        })
      });
      const data = await res.json();
      setRunOutput({
        stdout: data.run?.stdout || '',
        stderr: data.run?.stderr || data.compile?.stderr || '',
        code: data.run?.code ?? 0
      });
    } catch (err) {
      setRunOutput({ stdout: '', stderr: 'Network error: Could not reach Piston API.', code: 1 });
    } finally {
      setRunning(false);
    }
  };

  const finishQuiz = async () => {
    setLoading(true);
    setAnalyzing(true);
    try {
      // 1. Calculate failed questions
      const failedQuestions = [];
      questions.forEach((q, idx) => {
        const attempt = selectedAnswers[idx];
        if (!attempt || !attempt.isCorrect) {
          failedQuestions.push({
             question: q.questionText,
             explanation: q.explanation
          });
        }
      });

      // 2. Call AI Engine for Weakness Analysis
      let weakness = "None! Flawless execution.";
      let improvementPlan = "Keep maintaining your current pace and tackle harder problems.";
      
      if (failedQuestions.length > 0) {
        try {
          const analysisRes = await axios.post('http://localhost:5001/api/analyze-quiz', { failedQuestions });
          if (analysisRes.data.weakness) weakness = analysisRes.data.weakness;
          if (analysisRes.data.improvementPlan) improvementPlan = analysisRes.data.improvementPlan;
        } catch (aiErr) {
          console.error("AI Analysis failed", aiErr);
          weakness = "Unable to analyze.";
          improvementPlan = "Keep practicing related topics.";
        }
      }

      // 3. Save to Backend with all details
      const isFullQuiz = failedQuestions.length === 0;
      await axios.post(`${API_BASE}/quiz-complete`, {
        xpEarned: score.xpEarned,
        isFullQuiz,
        quizType: activeQuizType,
        score: Object.values(selectedAnswers).filter(a => a.isCorrect).length,
        totalQuestions: questions.length,
        weakness,
        improvementPlan
      });
      
      // Refresh history silently
      fetchHistory();
      
      setQuizFinished(true);
    } catch (e) {
      console.error("Failed to save quiz results", e);
    } finally {
      setLoading(false);
      setAnalyzing(false);
    }
  };

  const renderDashboard = () => (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center p-6 bg-white/5 border border-white/10 rounded-2xl backdrop-blur-xl shrink-0 glass-panel">
        <div>
          <h2 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-emerald-400 to-cyan-400 flex items-center gap-3">
            <Brain size={32} className="text-emerald-400" /> AI Adaptive Tech Quiz
          </h2>
          <p className="text-gray-400 mt-2">Personalized challenges based on your Codeforces and LeetCode stats.</p>
        </div>
        <div className="flex gap-4 mt-6 md:mt-0">
          <div className="flex items-center gap-2 bg-gradient-to-r from-orange-500/20 to-red-500/20 px-4 py-2 rounded-xl border border-orange-500/20">
            <Flame className="text-orange-400" size={20} />
            <span className="font-bold text-orange-400">{userProfile?.currentStreak || 0} Streak</span>
          </div>
          <div className="flex items-center gap-2 bg-gradient-to-r from-emerald-500/20 to-teal-500/20 px-4 py-2 rounded-xl border border-emerald-500/20">
            <Star className="text-emerald-400" size={20} />
            <span className="font-bold text-emerald-400">Level: {userProfile?.quizLevel || 'Beginner'}</span>
          </div>
          <div className="flex items-center gap-2 bg-gradient-to-r from-blue-500/20 to-cyan-500/20 px-4 py-2 rounded-xl border border-blue-500/20">
             <Award className="text-blue-400" size={20} />
             <span className="font-bold text-blue-400">{userProfile?.points || 0} XP</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {quizTypes.map((quiz) => (
          <div 
            key={quiz.id}
            onClick={() => startQuiz(quiz.id)}
            className="group cursor-pointer relative overflow-hidden bg-white/5 border border-white/10 rounded-2xl p-6 hover:bg-white/10 transition-all duration-300 hover:scale-105 hover:shadow-[0_0_30px_rgba(0,255,157,0.1)] flex flex-col items-start"
          >
            <div className={`absolute top-0 right-0 w-32 h-32 bg-gradient-to-br ${quiz.color} opacity-10 rounded-full blur-3xl group-hover:opacity-30 transition-opacity`}></div>
            <div className={`p-4 rounded-xl mb-4 bg-gradient-to-br ${quiz.color} text-white shadow-lg`}>
              <quiz.icon size={28} />
            </div>
            <h3 className="text-xl font-bold text-white mb-2">{quiz.title}</h3>
            <p className="text-sm text-gray-400 leading-relaxed">{quiz.description}</p>
          </div>
        ))}
      </div>

      {quizHistory.length > 0 && (
        <div className="mt-12 bg-white/5 border border-white/10 rounded-2xl p-6 backdrop-blur-xl">
          <h3 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
            <History className="text-emerald-400" /> Performance Insights & History
          </h3>
          <div className="space-y-4">
            {quizHistory.map((attempt) => (
              <div key={attempt._id} className="bg-black/40 border border-white/5 rounded-xl p-5 hover:border-white/10 transition-colors">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-4">
                  <div>
                    <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider bg-emerald-500/10 px-2 py-1 rounded-md">{attempt.quizType} Quiz</span>
                    <span className="text-gray-500 text-xs ml-3">{new Date(attempt.createdAt).toLocaleDateString()} at {new Date(attempt.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                  </div>
                  <div className="mt-2 md:mt-0 bg-white/5 px-3 py-1 rounded-lg border border-white/10">
                    <span className="text-gray-300 font-bold text-sm">Score: <span className={attempt.score === attempt.totalQuestions ? "text-emerald-400" : (attempt.score > 0 ? "text-yellow-400" : "text-red-400")}>{attempt.score} / {attempt.totalQuestions}</span></span>
                  </div>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-2">
                  <div className="flex items-start gap-3 bg-red-500/5 p-3 rounded-lg border border-red-500/10">
                    <Target size={18} className="text-red-400 shrink-0 mt-0.5" />
                    <div>
                      <h5 className="text-xs text-red-400/80 font-bold uppercase tracking-wide mb-1">Identified Weakness</h5>
                      <p className="text-sm text-gray-300">{attempt.weakness}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3 bg-emerald-500/5 p-3 rounded-lg border border-emerald-500/10">
                    <Lightbulb size={18} className="text-emerald-400 shrink-0 mt-0.5" />
                    <div>
                      <h5 className="text-xs text-emerald-400/80 font-bold uppercase tracking-wide mb-1">AI Improvement Plan</h5>
                      <p className="text-sm text-gray-300">{attempt.improvementPlan}</p>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  const renderActiveQuiz = () => {
    if (loading) {
      return (
        <div className="flex flex-col items-center justify-center h-96">
          <div className="w-16 h-16 border-4 border-emerald-500/30 border-t-emerald-500 rounded-full animate-spin mb-4"></div>
          <h3 className="text-2xl font-bold text-white animate-pulse">
            {analyzing ? 'AI Analyzing Your Performance...' : `Generating your ${activeQuizType} AI Quiz...`}
          </h3>
          <p className="text-gray-400 mt-2">
            {analyzing ? 'Identifying weaknesses and creating a personalized improvement plan.' : 'Analyzing your weak topics and calibrating difficulty.'}
          </p>
        </div>
      );
    }

    if (quizFinished) {
      return (
        <div className="max-w-2xl mx-auto text-center space-y-6 bg-white/5 border border-white/10 rounded-2xl p-10 mt-10 shadow-[0_0_50px_rgba(0,255,157,0.1)]">
          <div className="inline-flex justify-center flex-col items-center">
             <Trophy size={64} className="text-yellow-400 mb-4 drop-shadow-[0_0_15px_rgba(250,204,21,0.5)]" />
             <h2 className="text-4xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 to-orange-500">
                Quiz Completed!
             </h2>
          </div>
          <p className="text-xl text-gray-300">You scored <span className="text-emerald-400 font-bold">{score.correct} / {questions.length}</span></p>
          <div className="bg-black/40 p-6 rounded-xl border border-white/5 inline-block">
             <p className="text-gray-400 text-sm mb-1">XP Earned</p>
             <p className="text-3xl font-bold text-emerald-400">+{score.xpEarned} XP</p>
             {score.correct === questions.length && (
               <p className="text-xs text-yellow-400 font-bold mt-2 animate-pulse">🔥 FLAWLESS BONUS +30 XP</p>
             )}
          </div>
          <div className="pt-6">
            <button 
              onClick={() => setActiveQuizType(null)}
              className="px-8 py-3 bg-white/10 hover:bg-white/20 text-white font-bold rounded-xl transition-all"
            >
              Back to Dashboard
            </button>
          </div>
        </div>
      );
    }

    if (!questions || questions.length === 0) return null;

    const currentQ = questions[currentQuestionIndex];
    const isAnswered = selectedAnswers[currentQuestionIndex] !== undefined;
    const answeredData = selectedAnswers[currentQuestionIndex];

    return (
      <div className="max-w-4xl mx-auto">
        <button 
          onClick={() => setActiveQuizType(null)}
          className="flex items-center text-gray-400 hover:text-white mb-6 transition-colors"
        >
          <ArrowLeft size={20} className="mr-2" /> Exit Quiz
        </button>

        <div className="bg-white/5 border border-white/10 rounded-2xl p-8 backdrop-blur-xl">
          <div className="flex justify-between items-center mb-6">
            <span className="px-3 py-1 bg-white/10 rounded-lg text-xs font-bold text-emerald-400 uppercase tracking-wide">
              {currentQ.type || 'MCQ'}
            </span>
            <span className="text-gray-400 font-medium">Question {currentQuestionIndex + 1} of {questions.length}</span>
          </div>

          <h3 className="text-2xl font-semibold text-white mb-6 leading-relaxed">
            {currentQ.questionText}
          </h3>

          {currentQ.codeSnippet && (
            <div className="mb-6">
              {/* Code Execution Panel */}
              <div className="rounded-2xl overflow-hidden border border-white/10 shadow-[0_0_30px_rgba(0,0,0,0.5)]">
                {/* Terminal header bar */}
                <div className="flex items-center justify-between px-4 py-2.5 bg-[#1a1a2e] border-b border-white/10">
                  <div className="flex items-center space-x-2">
                    <div className="w-3 h-3 rounded-full bg-red-500/70" />
                    <div className="w-3 h-3 rounded-full bg-yellow-500/70" />
                    <div className="w-3 h-3 rounded-full bg-green-500/70" />
                    <span className="ml-3 text-[11px] text-gray-500 font-mono font-bold uppercase tracking-widest">
                      {detectLanguage(editableCode || currentQ.codeSnippet)?.file || 'code'}
                    </span>
                  </div>
                  <button
                    onClick={() => {
                      const code = editableCode || currentQ.codeSnippet;
                      runCode(code);
                    }}
                    disabled={running}
                    className="flex items-center space-x-2 px-4 py-1.5 bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/30 text-emerald-400 rounded-lg text-xs font-bold transition-all disabled:opacity-50"
                  >
                    {running ? <RunLoader size={14} className="animate-spin" /> : <Play size={14} />}
                    <span>{running ? 'Running...' : 'Run Code'}</span>
                  </button>
                </div>

                {/* Editable code area */}
                <textarea
                  className="w-full bg-[#0d0d1a] text-gray-200 font-mono text-sm p-4 resize-none focus:outline-none leading-relaxed min-h-[140px]"
                  value={editableCode || currentQ.codeSnippet}
                  onChange={(e) => setEditableCode(e.target.value)}
                  spellCheck={false}
                  style={{ tabSize: 2 }}
                  onKeyDown={(e) => {
                    if (e.key === 'Tab') {
                      e.preventDefault();
                      const s = e.target.selectionStart;
                      const v = e.target.value;
                      setEditableCode(v.substring(0, s) + '  ' + v.substring(e.target.selectionEnd));
                      setTimeout(() => e.target.setSelectionRange(s + 2, s + 2), 0);
                    }
                  }}
                />

                {/* Output terminal */}
                {(running || runOutput) && (
                  <div className="border-t border-white/10">
                    <div className="flex items-center space-x-2 px-4 py-2 bg-[#111122]">
                      <Terminal size={12} className="text-gray-500" />
                      <span className="text-[10px] text-gray-500 font-mono font-black uppercase tracking-widest">Output</span>
                    </div>
                    <div className="bg-[#080810] px-4 py-3 font-mono text-sm min-h-[60px] max-h-[120px] overflow-y-auto">
                      {running ? (
                        <span className="text-gray-500 animate-pulse">Executing...</span>
                      ) : (
                        <>
                          {runOutput?.stdout && (
                            <pre className="text-emerald-400 whitespace-pre-wrap">{runOutput.stdout}</pre>
                          )}
                          {runOutput?.stderr && (
                            <pre className="text-red-400 whitespace-pre-wrap">{runOutput.stderr}</pre>
                          )}
                          {!runOutput?.stdout && !runOutput?.stderr && (
                            <span className="text-gray-600 italic">No output.</span>
                          )}
                          <span className="text-gray-600 text-[10px]"> Exit code: {runOutput?.code}</span>
                        </>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="space-y-4">
            {currentQ.options && currentQ.options.map((opt, i) => {
              let btnClass = "w-full text-left p-4 rounded-xl border transition-all duration-300 ";
              
              if (!isAnswered) {
                btnClass += "border-white/10 bg-white/5 hover:bg-white/10 text-gray-300 hover:text-white cursor-pointer";
              } else {
                if (i === currentQ.correctOption) {
                  btnClass += "border-emerald-500/50 bg-emerald-500/20 text-emerald-400 shadow-[0_0_20px_rgba(16,185,129,0.15)]";
                } else if (i === answeredData.selected) {
                  btnClass += "border-red-500/50 bg-red-500/20 text-red-400";
                } else {
                  btnClass += "border-white/5 bg-transparent text-gray-600 opacity-50";
                }
              }

              return (
                <button 
                  key={i} 
                  disabled={isAnswered}
                  onClick={() => handleAnswerSelect(i)}
                  className={btnClass}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-medium">{opt}</span>
                    {isAnswered && i === currentQ.correctOption && <CheckCircle2 className="text-emerald-400" size={20} />}
                    {isAnswered && i === answeredData.selected && !answeredData.isCorrect && <XCircle className="text-red-400" size={20} />}
                  </div>
                </button>
              );
            })}
          </div>

          {isAnswered && (
            <div className={`mt-8 p-6 rounded-xl border animate-in fade-in slide-in-from-top-4 ${answeredData.isCorrect ? 'bg-emerald-500/10 border-emerald-500/20' : 'bg-red-500/10 border-red-500/20'}`}>
              <div className="flex items-start gap-4">
                <div className="mt-1">
                  {answeredData.isCorrect ? 
                    <Flame className="text-emerald-400" size={24} /> : 
                    <Brain className="text-red-400" size={24} />
                  }
                </div>
                <div>
                  <h4 className={`text-lg font-bold mb-2 ${answeredData.isCorrect ? 'text-emerald-400' : 'text-red-400'}`}>
                    {answeredData.isCorrect ? 'Excellent! Concept Mastered.' : 'Not quite right. Let\'s learn.'}
                  </h4>
                  <p className="text-gray-300 leading-relaxed">{currentQ.explanation}</p>
                </div>
              </div>
            </div>
          )}

          {isAnswered && (
            <div className="mt-8 flex justify-end">
              <button 
                onClick={nextQuestion}
                className="px-6 py-3 bg-emerald-500 hover:bg-emerald-400 text-black font-bold rounded-xl transition-all shadow-[0_0_20px_rgba(16,185,129,0.3)] hover:shadow-[0_0_30px_rgba(16,185,129,0.5)] flex items-center gap-2"
              >
                {currentQuestionIndex < questions.length - 1 ? 'Next Question' : 'Finish Quiz'}
              </button>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="h-full w-full">
      {!activeQuizType ? renderDashboard() : renderActiveQuiz()}
    </div>
  );
};

export default QuizSystem;
