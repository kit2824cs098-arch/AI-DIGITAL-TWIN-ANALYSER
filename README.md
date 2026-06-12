# 🚀 AI Digital Twin: Your Career Co-Pilot

A high-fidelity, 3-service AI ecosystem that builds a behavioral model of your productivity and technical growth to prevent burnout and accelerate your career.

---

## 📽️ "Level Up" Hackathon Features

### 🤖 AI Digital Twin Mirror
A state-aware animated SVG avatar that reflects your live productivity. It switches between **Ascended**, **Tired**, and **Glitchy** (Distracted) states based on your behavior score.

### 🐙 Shadow Coder (GitHub Integration)
Analyzes your repositories using GPT-4o-mini to identify your technical strengths, weaknesses, and coding personality. Automatically personalizes your learning path.

### 🔥 Predictive Burnout Heatmap
Uses a predictive AI model to forecast your burnout risk for the next 7 days, providing actionable "Protective Tips" based on actual work history.

### ⚔️ AI Arena (Spectator Mode)
Watch your Digital Twin battle against the top ghosts on the leaderboard in a real-time simulation of coding quality, consistency, and problem-solving speed.

### 💻 Live Quiz Execution
Technical quizzes now feature an integrated **Piston API Terminal**, allowing you to debug and run code snippets in real-time.

---

## 🛠️ Technology Stack

- **Brain**: OpenAI GPT-4o-mini, Piston API, GitHub REST API.
- **Frontend**: React (Vite), Tailwind CSS, Lucide Icons, Recharts.
- **Backend**: Node.js (Express), MongoDB.
- **Microservices**: 
    - `Client` (5173): Core UI & Gaming engine.
    - `Server` (5000): Authentication, Profiles, Activity Logs.
    - `AI Engine` (5001): Pattern analysis, Quiz generation, Burnout prediction.

---

## 🚀 Getting Started

1. **Install Dependencies**:
   ```bash
   cd client && npm install
   cd ../server && npm install
   cd ../ai-engine && npm install
   ```
2. **Setup Env**:
   Add `OPENAI_API_KEY` to `ai-engine/.env`.
3. **Run Services**:
   Start all three services using `npm run dev`.
