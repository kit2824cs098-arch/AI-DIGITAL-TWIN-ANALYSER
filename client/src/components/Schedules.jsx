import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { ShieldCheck, Clock, CheckSquare, Square, Plus, Trash2, Cpu, Info } from 'lucide-react';

export default function Schedules() {
  const [schedules, setSchedules] = useState([]);
  const [title, setTitle] = useState('');
  const [time, setTime] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchSchedules();
  }, []);

  const fetchSchedules = async () => {
    try {
      const res = await axios.get('http://localhost:5000/api/schedules');
      setSchedules(res.data);
    } catch (e) {
      console.error(e);
    }
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!title || !time) return;
    setLoading(true);
    try {
      await axios.post('http://localhost:5000/api/schedules', { title, time, isChallenge: (title.toLowerCase().includes('ai')) });
      setTitle('');
      setTime('');
      fetchSchedules();
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const toggleComplete = async (id, currentStatus) => {
    try {
      await axios.put(`http://localhost:5000/api/schedules/${id}`, { isCompleted: !currentStatus });
      fetchSchedules();
    } catch (e) {
      console.error(e);
    }
  };

  const handleDelete = async (id) => {
    try {
      await axios.delete(`http://localhost:5000/api/schedules/${id}`);
      fetchSchedules();
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="w-full pb-16 font-sans">
      <header className="mb-8 flex flex-col items-start">
        <h2 className="text-4xl font-extrabold tracking-tight text-white mb-2">My Tasks & Schedules</h2>
        <p className="text-gray-400 font-medium text-base md:text-lg flex items-center">
          <Info className="mr-2 text-blue-400" size={18} />
          Plan your day here. Checking off tasks gives you an automatic 5-point Bonus to your profile!
        </p>
      </header>

      <form onSubmit={handleAdd} className="flex flex-col md:flex-row space-y-4 md:space-y-0 md:space-x-4 mb-8 bg-black/60 p-3 rounded-2xl border border-white/10 backdrop-blur-xl shadow-lg">
        <input 
          type="text" 
          placeholder="What do you need to do?" 
          className="flex-1 bg-transparent border-none px-4 py-3 text-white focus:outline-none text-lg font-bold placeholder-gray-500"
          value={title}
          onChange={e => setTitle(e.target.value)}
        />
        <div className="h-8 w-[1px] bg-white/20 hidden md:block self-center"></div>
        <input 
          type="time" 
          className="bg-transparent border-none px-4 py-3 text-[#00b8ff] focus:outline-none font-black text-xl [color-scheme:dark]"
          value={time}
          onChange={e => setTime(e.target.value)}
        />
        <button 
          type="submit" 
          disabled={loading}
          className="bg-emerald-500 hover:bg-emerald-400 text-black rounded-xl px-8 py-3 transition-all flex items-center justify-center font-black text-base disabled:opacity-50"
        >
          <Plus size={20} className="mr-2 border-black"/> Add Task
        </button>
      </form>

      <div className="space-y-4">
        {schedules.map(schedule => (
          <div key={schedule._id} className={`p-5 rounded-2xl flex items-center justify-between border-2 transition-all backdrop-blur-md ${schedule.isCompleted ? 'bg-black/80 border-white/5 opacity-50 grayscale' : schedule.isChallenge ? 'bg-[#7000ff]/10 border-[#7000ff]/30 shadow-lg' : 'bg-black/60 border-white/10 hover:border-gray-500'}`}>
            <div className="flex items-center space-x-6">
              <button onClick={() => toggleComplete(schedule._id, schedule.isCompleted)} className="text-gray-400 hover:text-emerald-400 transition-colors transform hover:scale-110">
                {schedule.isCompleted ? <CheckSquare className="text-emerald-400" size={28} /> : <Square size={28} />}
              </button>
              <div>
                <h4 className={`text-xl font-bold tracking-wide ${schedule.isCompleted ? 'line-through text-gray-500' : 'text-gray-100'}`}>
                  {schedule.title}
                  {schedule.isChallenge && <span className="ml-3 text-xs bg-[#7000ff]/20 text-[#cb96ff] px-2 py-1 rounded font-bold inline-flex items-center"><Cpu size={14} className="mr-1"/> AI Challenge (+5 PTS)</span>}
                </h4>
                <div className="flex items-center text-sm font-bold text-[#00b8ff] mt-2 space-x-2">
                  <Clock size={14} />
                  <span>Due by {schedule.time}</span>
                </div>
              </div>
            </div>
            <button onClick={() => handleDelete(schedule._id)} className="text-gray-600 hover:text-red-500 p-3 bg-black/50 rounded-xl transition-colors hover:bg-red-500/10">
              <Trash2 size={20} />
            </button>
          </div>
        ))}

        {schedules.length === 0 && (
          <div className="text-center p-16 text-gray-400 font-bold text-lg border-2 border-white/10 border-dashed rounded-3xl bg-black/40 shadow-inner">
            You have no tasks scheduled. Add one above to start planning your day.
          </div>
        )}
      </div>
    </div>
  );
}
