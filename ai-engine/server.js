const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const { OpenAI } = require('openai');

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

app.get('/health', (req, res) => res.json({ status: 'ok', service: 'AI Engine' }));

const PORT = process.env.PORT || 5001;

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY || 'empty_key',
  baseURL: process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1',
});

const callAI = async (messages, responseFormat = 'text') => {
  try {
    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages,
      response_format: responseFormat === 'json' ? { type: 'json_object' } : undefined
    });
    return completion.choices[0].message.content;
  } catch (error) {
    console.error('--- OpenAI Error ---');
    console.error('Message:', error.message);
    console.error('Code:', error.code);
    console.error('Type:', error.type);
    console.error('--------------------');
    throw new Error(error.message || 'AI processing failed.');
  }
};

// 1. Explainable AI & Smart Action Engine
app.post('/api/analyze-behavior', async (req, res) => {
  const { activitiesContext, aiPersona } = req.body;
  if (!activitiesContext || activitiesContext.length === 0) return res.status(400).json({ error: 'No user data.' });

  const personaPrompt = aiPersona === 'Ruthless Analyst' 
    ? 'You are an ultra-ruthless, highly analytical AI. Do not sugarcoat anything. Break down failures brutally.'
    : 'You are an elite, highly intelligent, supportive AI coach. Provide deep data-driven psychological insights.';

  const prompt = `${personaPrompt}
Analyze this reality data: ${JSON.stringify(activitiesContext)}
Identify ROOT CAUSES for performance gaps with extreme precision. 
Identify LONG-TERM FAILURE PATTERNS. 

Generate "Smart Actions" to solve identified problems. 
Return strictly JSON formatting:
{
  "analysis": "<Markdown formatted detailed analysis>",
  "suggestedActions": {
    "tasks": ["Specific task 1", "Specific task 2"],
    "schedules": [
      {"title": "Focus Block", "time": "09:00"},
      {"title": "No Social Media", "time": "13:00"}
    ],
    "reminders": ["Reminder 1", "Reminder 2"]
  }
}`;

  try {
    const aiResponse = await callAI([{ role: 'system', content: prompt }], 'json');
    res.json(JSON.parse(aiResponse));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 2. Behavior Score + AI Memory System
app.post('/api/daily-score', async (req, res) => {
  const { todayActivity, pastActivities, aiPersona } = req.body;

  const strictness = aiPersona === 'Ruthless Analyst' ? 'Be extremely harsh with scoring.' : 'Be balanced in scoring.';

  const prompt = `Based on today's reality data: ${JSON.stringify(todayActivity)} and past trends: ${JSON.stringify(pastActivities)}. ${strictness}
Calculate a comprehensive behavior score. 
Compare today's data with the most recent past activity to generate a "Memory Insight".

Return strictly JSON formatting:
{
  "score": <number 0-100>,
  "focusScore": <number 0-100>,
  "consistencyScore": <number 0-100>,
  "distractionScore": <number 0-100 (high is bad)>,
  "label": "<Choose one: Elite Operator, Average Joe, Danger Zone>",
  "trend": "<Choose one: Improving, Declining, Stable>",
  "memoryInsight": "<A sharp sentence comparing today with yesterday/past, e.g., 'Compared to yesterday, your distraction increased by 30%'>",
  "brief": "<1 sharp, witty sentence explaining the score>"
}`;

  try {
    const aiResponse = await callAI([{ role: 'system', content: prompt }], 'json');
    res.json(JSON.parse(aiResponse));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 3. Advanced What-If Simulation
app.post('/api/simulate', async (req, res) => {
  const { scenario, userProfile, activitiesContext } = req.body;
  const prompt = `User asks a "What-If" scenario: "${scenario}". 
Profile: ${JSON.stringify(userProfile)}. 
Historical Data: ${JSON.stringify(activitiesContext)}

Predict the outcome of this scenario with high precision. Analyze the butterfly effect of changes like "no social media" or "better sleep".
Generate a JSON output providing 'before' and 'after' metrics for a 7-day projection.

Return strictly JSON:
{
  "explanation": "<2-3 highly analytical sentences explaining the impact of this change>",
  "improvementPercentage": <number, e.g. 25>,
  "chartData": [
     { "day": "Day 1", "before": <num>, "after": <num> },
     { "day": "Day 2", "before": <num>, "after": <num> },
     { "day": "Day 3", "before": <num>, "after": <num> },
     { "day": "Day 4", "before": <num>, "after": <num> },
     { "day": "Day 5", "before": <num>, "after": <num> },
     { "day": "Day 6", "before": <num>, "after": <num> },
     { "day": "Day 7", "before": <num>, "after": <num> }
  ]
}`;
  try {
    const aiResponse = await callAI([{ role: 'system', content: prompt }], 'json');
    res.json(JSON.parse(aiResponse));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 4. Micro-Coaching Notifications (Ultra-fast, Context Aware)
app.post('/api/micro-coach', async (req, res) => {
  const { currentContext, aiPersona, recentActivity } = req.body;
  const prompt = `You are an elite, proactive AI Coach pushing a real-time micro-notification.
Persona: ${aiPersona}
Context constraint: ${currentContext}
Recent data: ${JSON.stringify(recentActivity)}
Generate ONE sharp, highly actionable, punchy toast notification (max 12 words). Do not use quotes.`;
  try {
    const message = await callAI([{ role: 'system', content: prompt }]);
    res.json({ message: message.replace(/"/g, '') });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 5. Voice AI Coach & Standard Chat
app.post('/api/chat', async (req, res) => {
  const { message, activitiesContext, isVoice, aiPersona } = req.body;
  if (!message) return res.status(400).json({ error: 'Message is required.' });

  const personaDesc = aiPersona === 'Ruthless Analyst' 
    ? 'You are a ruthless, elite military-grade AI productivity coach. No excuses. Keep responses extremely blunt and actionable.' 
    : 'You are an intelligent, supportive, and data-driven AI coach. Highly empathetic but demanding excellence.';

  const systemPrompt = isVoice 
    ? `${personaDesc} Keep responses EXTREMELY conversational, brief, and sound exactly like a real person talking. NO Markdown. User Context: ${JSON.stringify(activitiesContext)}`
    : `${personaDesc} Use beautiful Markdown for readability. User Context: ${JSON.stringify(activitiesContext)}`;

  try {
    const reply = await callAI([
      { role: 'system', content: systemPrompt },
      { role: 'user', content: message }
    ]);
    res.json({ reply });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 6. AI Adaptive Technical Quiz System
app.post('/api/generate-quiz', async (req, res) => {
  const { userLevel, weakTopics = [], codeforcesRating, totalSolved, quizType, githubUsername } = req.body;
  
  if (!quizType) return res.status(400).json({ error: 'quizType is required.' });

  let githubContext = '';
  if (githubUsername) {
    try {
       const ghRes = await fetch(`https://api.github.com/users/${githubUsername}/events/public`, {
         headers: { 'User-Agent': 'AITwin-App' }
       });
       if (ghRes.ok) {
         const events = await ghRes.json();
         const pushEvents = events.filter(e => e.type === 'PushEvent').slice(0, 3);
         const commits = pushEvents.flatMap(e => e.payload.commits.map(c => c.message));
         if (commits.length > 0) {
           githubContext = `\nRecent GitHub Commits: ${commits.join(' | ')}. Subtly tailor at least one question around the technologies or concepts mentioned in these commits if possible.`;
         }
       }
    } catch (e) {
      console.error('Failed to fetch github data', e.message);
    }
  }

  let typeSpecificPrompt = '';
  if (quizType === 'Daily') {
    typeSpecificPrompt = 'Generate a 3-question Daily Coding Quiz. Difficulty should progress from Easy to Medium. Questions can be theoretical or small code output traces.';
  } else if (quizType === 'Concept') {
    typeSpecificPrompt = 'Generate a 3-question Concept Quiz covering core CS fundamentals deeply (DBMS, OS, Computer Networks, OOP). Make it highly relevant for software engineering placements.';
  } else if (quizType === 'Debugging') {
    typeSpecificPrompt = 'Generate a 2-question Debugging Quiz. For each question, provide a short C++, Java, or Python code snippet containing a subtle logical or syntax bug. Ask the user what is wrong.';
  } else if (quizType === 'Mix') {
    typeSpecificPrompt = 'Generate a 3-question Mix Quiz containing 2 Multiple Choice Questions (theory/logic) and 1 small coding problem output/trace.';
  } else {
    typeSpecificPrompt = 'Generate a standard 3-question technical quiz.';
  }

  const prompt = `You are an elite technical interviewer and coding coach.
Generate technical quiz questions based on the following profile.
User level: ${userLevel || 'Beginner'}
Weak topics: ${weakTopics.length > 0 ? weakTopics.join(', ') : 'General Programming'}
Platform stats: Codeforces Rating ${codeforcesRating || 'N/A'}, LeetCode Solved ${totalSolved || 'N/A'}${githubContext}

${typeSpecificPrompt}
Make questions simple but useful for learning. 
If providing code snippets, keep them under 15 lines.
Do NOT just provide arbitrary questions; tailor the difficulty and domain based on their weak topics and rating.
CRITICAL: EVERY single question MUST have exactly 4 multiple-choice options in the "options" array. Even for debugging or coding problems, present 4 possible answers.

You MUST return strictly valid JSON matching this exact structure:
{
  "questions": [
    {
      "id": 1,
      "questionText": "The question...?",
      "type": "MCQ", 
      "codeSnippet": "Optional code snippet here, otherwise null",
      "options": ["Option A", "Option B", "Option C", "Option D"], 
      "correctOption": 2, // CRITICAL: This MUST be the 0-based index of the correct answer in the options array. 0 = 1st, 1 = 2nd, 2 = 3rd, 3 = 4th.
      "explanation": "Why this is correct."
    }
  ]
}
Return purely the JSON, no markdown wrappers like \`\`\`json.`;

  try {
    const aiResponse = await callAI([{ role: 'system', content: prompt }], 'json');
    let parsed = JSON.parse(aiResponse);
    
    let questions = [];
    if (parsed.questions && Array.isArray(parsed.questions)) {
      questions = parsed.questions;
    } else if (parsed.quiz && Array.isArray(parsed.quiz)) {
      questions = parsed.quiz;
    } else if (Array.isArray(parsed)) {
      // If the AI bypassed the object and just returned the array directly
      if (parsed.length === 1 && parsed[0].questions) {
         questions = parsed[0].questions;
      } else {
         questions = parsed;
      }
    } else {
      questions = [parsed]; // Fallback
    }

    res.json({ questions });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 7. Quiz Weakness Analyzer
app.post('/api/analyze-quiz', async (req, res) => {
  const { failedQuestions } = req.body;
  
  if (!failedQuestions || failedQuestions.length === 0) {
    return res.json({ 
      weakness: "None! Flawless execution.", 
      improvementPlan: "Keep maintaining your current pace and tackle harder problems." 
    });
  }

  const prompt = `You are an elite technical coding coach.
The user just failed these specific questions in a quiz:
${JSON.stringify(failedQuestions)}

Based ONLY on these failed questions, identify their core technical weakness in exactly 1 short sentence.
Then, provide a 1-sentence highly actionable improvement plan to fix it.

You MUST return strictly valid JSON matching this exact structure:
{
  "weakness": "Your core technical weakness...",
  "improvementPlan": "Your actionable plan..."
}
Return purely the JSON, no markdown wrappers like \`\`\`json.`;

  try {
    const aiResponse = await callAI([{ role: 'system', content: prompt }], 'json');
    let parsed = JSON.parse(aiResponse);
    res.json(parsed);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 8. Shadow Coder — GitHub Deep Analysis
app.post('/api/github-analyze', async (req, res) => {
  const { githubUsername } = req.body;
  if (!githubUsername) return res.status(400).json({ error: 'githubUsername is required.' });

  const headers = { 'User-Agent': 'AITwin-App' };
  if (process.env.GITHUB_TOKEN) {
    headers['Authorization'] = `token ${process.env.GITHUB_TOKEN}`;
  }

  try {
    // Step 1: Get top 3 non-fork repos sorted by last pushed
    const reposRes = await fetch(
      `https://api.github.com/users/${githubUsername}/repos?sort=pushed&per_page=5&type=public`,
      { headers }
    );
    if (!reposRes.ok) return res.status(404).json({ error: `GitHub user '${githubUsername}' not found.` });
    const repos = await reposRes.json();
    const topRepos = repos.filter(r => !r.fork).slice(0, 3);

    if (topRepos.length === 0) {
      return res.json({
        narrative: 'No public repositories found to analyze.',
        codePersonality: 'Unknown',
        weakPatterns: [],
        strongPatterns: [],
        suggestedWeakTopics: []
      });
    }

    // Step 2: For each repo, grab a code sample
    const codeExtensions = ['.js', '.ts', '.py', '.cpp', '.java', '.c', '.go', '.rs'];
    let codeSamples = [];

    for (const repo of topRepos) {
      try {
        const treeRes = await fetch(
          `https://api.github.com/repos/${githubUsername}/${repo.name}/git/trees/HEAD?recursive=1`,
          { headers, signal: AbortSignal.timeout(5000) }
        );
        if (!treeRes.ok) continue;
        const tree = await treeRes.json();
        const files = (tree.tree || [])
          .filter(f => f.type === 'blob' && codeExtensions.some(ext => f.path.endsWith(ext)))
          .slice(0, 2);

        for (const file of files) {
          try {
            const rawUrl = `https://raw.githubusercontent.com/${githubUsername}/${repo.name}/HEAD/${file.path}`;
            const rawRes = await fetch(rawUrl, { signal: AbortSignal.timeout(5000) });
            if (!rawRes.ok) continue;
            const code = await rawRes.text();
            const lines = code.split('\n').slice(0, 80).join('\n');
            codeSamples.push(`// Repo: ${repo.name} | File: ${file.path}\n${lines}`);
          } catch (_) { /* skip */ }
        }
      } catch (_) { /* skip this repo */ }
    }

    if (codeSamples.length === 0) {
      codeSamples = [`No readable code files found in: ${topRepos.map(r => r.name).join(', ')}`];
    }

    const prompt = `You are an elite AI that reads code and builds a "Digital Twin" personality for a developer.
Analyze the following code snippets from the user's GitHub repositories:

${codeSamples.join('\n\n---\n\n')}

Based ONLY on the actual code:
1. Identify 2-3 specific weak patterns (e.g., "No error handling", "Callback hell instead of async/await", "Poor variable naming")
2. Identify 1-2 strong patterns (e.g., "Clean modular structure", "Good use of closures")
3. Suggest 2-3 weak technical topics to study (must be from: Arrays, Strings, Dynamic Programming, Graphs, Trees, OOP, Async/Await, Database, OS, Networks, Recursion, Sorting, Pointers, SQL)
4. Write ONE sharp, personalized "Your twin noticed..." narrative sentence (max 30 words)
5. Give a 1-word Code Personality (e.g., "Scrappy", "Methodical", "Experimental", "Precise")

Return strictly valid JSON:
{
  "narrative": "Your twin noticed...",
  "codePersonality": "Scrappy",
  "weakPatterns": ["Pattern 1", "Pattern 2"],
  "strongPatterns": ["Pattern A"],
  "suggestedWeakTopics": ["Async/Await", "Dynamic Programming"]
}`;

    const aiResponse = await callAI([{ role: 'system', content: prompt }], 'json');
    res.json(JSON.parse(aiResponse));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 9. Predictive Burnout Heatmap
app.post('/api/predict-burnout', async (req, res) => {
  const { activities } = req.body;
  if (!activities || activities.length < 2) {
    return res.json({
      riskDays: [],
      crashDay: null,
      narrative: 'Log at least 3 days of activity to unlock your burnout forecast.',
      protectiveTip: 'Start logging daily to build your predictive model.'
    });
  }

  const prompt = `You are an AI that specializes in developer mental health and burnout prediction.
Analyze this activity history (most recent last): ${JSON.stringify(activities)}

For each of the NEXT 7 days starting from today (${new Date().toDateString()}), predict a burnout risk score 0-100.
- Low: 0-39 (Green, Safe)
- Medium: 40-69 (Yellow, Warning)  
- High: 70-100 (Red, Danger)

Base predictions on: declining actual vs planned hours ratio, increasing distractions, low completed tasks, missing streak days.

Return strictly valid JSON:
{
  "riskDays": [
    { "day": "Mon Mar 30", "risk": 25, "label": "Safe" },
    { "day": "Tue Mar 31", "risk": 55, "label": "Warning" },
    { "day": "Wed Apr 01", "risk": 80, "label": "Danger" },
    { "day": "Thu Apr 02", "risk": 60, "label": "Warning" },
    { "day": "Fri Apr 03", "risk": 35, "label": "Safe" },
    { "day": "Sat Apr 04", "risk": 20, "label": "Safe" },
    { "day": "Sun Apr 05", "risk": 15, "label": "Safe" }
  ],
  "crashDay": "Wednesday",
  "narrative": "2 sharp sentences explaining why and when the crash is predicted, referencing actual data",
  "protectiveTip": "1 specific, actionable tip to prevent the crash"
}`;

  try {
    const aiResponse = await callAI([{ role: 'system', content: prompt }], 'json');
    res.json(JSON.parse(aiResponse));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 10. Ghost Match — Leaderboard Catch-Up Simulator
app.post('/api/ghost-match', async (req, res) => {
  const { currentUser, targetUser } = req.body;
  if (!currentUser || !targetUser) return res.status(400).json({ error: 'currentUser and targetUser are required.' });

  const prompt = `You are an elite AI productivity strategist.
A developer wants to beat their rival on a leaderboard.

Current User: ${JSON.stringify(currentUser)}
Target (Ghost) User: ${JSON.stringify(targetUser)}

Elite Score Formula: points + (totalSolved × 5) + (highestStreak × 10)

Calculate the exact score gap. Then generate a realistic, specific 7-day daily action plan to close the gap.
Each day's action must reference real activities (LeetCode problems, streak maintenance, quiz completions, logging days).

Return strictly valid JSON:
{
  "currentScore": 150,
  "targetScore": 490,
  "scoreDiff": 340,
  "daysToClose": 14,
  "plan": [
    { "day": "Day 1", "action": "Solve 3 LeetCode Easy problems (+15 pts)", "pointsGained": 15 },
    { "day": "Day 2", "action": "Complete daily quiz + log activity (+20 pts)", "pointsGained": 20 }
  ],
  "narrative": "2 sharp motivational sentences referencing the exact score gap and the user's current stats"
}`;

  try {
    const aiResponse = await callAI([{ role: 'system', content: prompt }], 'json');
    res.json(JSON.parse(aiResponse));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`AI Engine Microservice is running on port ${PORT}`);
});
