import React, { useState } from 'react';
import { GoogleLogin } from '@react-oauth/google';
import {jwtDecode} from 'jwt-decode';
import { Brain, ShieldCheck, Eye, EyeOff, Loader2, UserPlus, LogIn, Mail, Lock, User } from 'lucide-react';
import axios from 'axios';

const API_BASE = 'http://localhost:5000/api';

export default function Login({ onLoginSuccess }) {
  const [mode, setMode] = useState('login'); // 'login' or 'signup'
  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleGoogleSuccess = (credentialResponse) => {
    const decodedToken = jwtDecode(credentialResponse.credential);
    onLoginSuccess({
      id: decodedToken.sub,
      email: decodedToken.email,
      name: decodedToken.name,
      picture: decodedToken.picture
    });
  };

  const handleGoogleError = () => {
    setError("Google Sign-In failed. Please check your internet connection and try again.");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    
    if (mode === 'signup' && form.password !== form.confirmPassword) {
      setError("Passwords do not match! Please re-enter.");
      return;
    }
    if (form.password.length < 6) {
      setError("Password must be at least 6 characters long.");
      return;
    }
    
    setLoading(true);
    try {
      const endpoint = mode === 'signup' ? '/auth/signup' : '/auth/login';
      const payload = mode === 'signup' 
        ? { name: form.name, email: form.email, password: form.password }
        : { email: form.email, password: form.password };
      
      const res = await axios.post(`${API_BASE}${endpoint}`, payload);
      onLoginSuccess(res.data); // { id, name, email }
    } catch (err) {
      setError(err.response?.data?.error || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-[#030303] flex items-center justify-center overflow-y-auto font-sans p-4 z-50">
      
      {/* Background Glows */}
      <div className="absolute top-1/3 left-1/4 w-[500px] h-[500px] bg-[#00ff9d]/10 rounded-full blur-[150px] pointer-events-none"></div>
      <div className="absolute bottom-1/3 right-1/4 w-[400px] h-[400px] bg-[#7000ff]/10 rounded-full blur-[150px] pointer-events-none"></div>

      <div className="bg-black/80 border border-white/10 p-10 rounded-3xl backdrop-blur-3xl shadow-2xl flex flex-col items-center w-full max-w-md z-10">
        
        {/* Logo + Branding */}
        <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-[#00ff9d] to-[#00b8ff] flex items-center justify-center shadow-[0_0_40px_rgba(0,255,157,0.4)] mb-6">
          <Brain size={42} className="text-black" />
        </div>
        <h1 className="text-3xl font-black text-white tracking-tight mb-1">Digital Twin</h1>
        <p className="text-gray-500 text-sm font-medium mb-8">AI Productivity Coach</p>

        {/* Tab Switcher */}
        <div className="flex w-full bg-white/5 rounded-xl p-1 mb-8 border border-white/10">
          <button 
            onClick={() => { setMode('login'); setError(''); }}
            className={`flex-1 py-2.5 rounded-lg font-bold text-sm transition-all flex items-center justify-center space-x-2 ${mode === 'login' ? 'bg-white text-black shadow' : 'text-gray-400'}`}
          >
            <LogIn size={16} /> <span>Log In</span>
          </button>
          <button 
            onClick={() => { setMode('signup'); setError(''); }}
            className={`flex-1 py-2.5 rounded-lg font-bold text-sm transition-all flex items-center justify-center space-x-2 ${mode === 'signup' ? 'bg-white text-black shadow' : 'text-gray-400'}`}
          >
            <UserPlus size={16} /> <span>Create Account</span>
          </button>
        </div>

        {/* Error Banner */}
        {error && (
          <div className="w-full mb-4 p-3 bg-red-500/10 border border-red-500/30 text-red-400 rounded-xl text-sm font-bold text-center">
            {error}
          </div>
        )}
        
        {/* Email / Password Form */}
        <form onSubmit={handleSubmit} className="w-full space-y-4">
          
          {mode === 'signup' && (
            <div className="relative">
              <User className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
              <input
                type="text"
                placeholder="Full Name"
                required
                className="w-full bg-white/5 border border-white/10 rounded-xl pl-11 pr-4 py-3.5 text-white focus:outline-none focus:border-[#00ff9d] transition font-medium"
                value={form.name}
                onChange={e => setForm({...form, name: e.target.value})}
              />
            </div>
          )}

          <div className="relative">
            <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
            <input
              type="email"
              placeholder="Email Address"
              required
              className="w-full bg-white/5 border border-white/10 rounded-xl pl-11 pr-4 py-3.5 text-white focus:outline-none focus:border-[#00b8ff] transition font-medium"
              value={form.email}
              onChange={e => setForm({...form, email: e.target.value})}
            />
          </div>

          <div className="relative">
            <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
            <input
              type={showPassword ? 'text' : 'password'}
              placeholder="Password"
              required
              className="w-full bg-white/5 border border-white/10 rounded-xl pl-11 pr-12 py-3.5 text-white focus:outline-none focus:border-[#7000ff] transition font-medium"
              value={form.password}
              onChange={e => setForm({...form, password: e.target.value})}
            />
            <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white">
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>

          {mode === 'signup' && (
            <div className="relative">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder="Confirm Password"
                required
                className="w-full bg-white/5 border border-white/10 rounded-xl pl-11 pr-4 py-3.5 text-white focus:outline-none focus:border-[#7000ff] transition font-medium"
                value={form.confirmPassword}
                onChange={e => setForm({...form, confirmPassword: e.target.value})}
              />
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-4 bg-gradient-to-r from-[#00ff9d] to-[#00b8ff] text-black font-black rounded-xl text-base shadow-[0_0_20px_rgba(0,255,157,0.3)] hover:brightness-110 transition-all disabled:opacity-50 flex items-center justify-center space-x-2 mt-2"
          >
            {loading ? <Loader2 className="animate-spin" size={20} /> : (mode === 'signup' ? <UserPlus size={20} /> : <LogIn size={20} />)}
            <span>{loading ? 'Please wait...' : (mode === 'signup' ? 'Create Account' : 'Log In')}</span>
          </button>
        </form>

        {/* Divider */}
        <div className="flex items-center w-full my-6">
          <div className="flex-1 h-px bg-white/10"></div>
          <span className="mx-4 text-gray-500 text-sm font-bold">OR</span>
          <div className="flex-1 h-px bg-white/10"></div>
        </div>

        {/* Google Sign-In */}
        <div className="w-full flex justify-center">
          <GoogleLogin
            onSuccess={handleGoogleSuccess}
            onError={handleGoogleError}
            theme="filled_black"
            shape="pill"
            size="large"
            text={mode === 'signup' ? 'signup_with' : 'continue_with'}
          />
        </div>

        <div className="mt-6 flex items-center justify-center text-gray-600 text-xs font-bold">
          <ShieldCheck size={14} className="mr-1.5 text-emerald-600" />
          End-to-End Encrypted · Your data stays private
        </div>
      </div>
    </div>
  );
}
