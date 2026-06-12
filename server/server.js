const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const mongoose = require('mongoose');

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

app.get('/health', (req, res) => res.json({ status: 'ok', service: 'Backend' }));

const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/aitwin';

mongoose.connect(MONGO_URI)
  .then(() => console.log('✅ Connected to MongoDB Backend Database'))
  .catch(err => console.error('❌ MongoDB Connection Error:', err));

const Activity = require('./models/Activity');
const User = require('./models/User');
const Schedule = require('./models/Schedule');
const QuizAttempt = require('./models/QuizAttempt');
const bcrypt = require('bcryptjs');

// ===================
// EMAIL AUTH ROUTES (No auth middleware needed — these create/verify users)
// ===================

// Sign Up with email + password
app.post('/api/auth/signup', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email and password are required.' });
    }
    // Check if user email already exists
    const existing = await User.findOne({ userId: email });
    if (existing && existing.passwordHash) {
      return res.status(409).json({ error: 'An account with this email already exists. Please log in.' });
    }
    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.findOneAndUpdate(
      { userId: email },
      { name, passwordHash, userId: email },
      { returnDocument: 'after', upsert: true }
    );
    res.json({ id: user.userId, name: user.name, email });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Log In with email + password
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }
    const user = await User.findOne({ userId: email });
    if (!user || !user.passwordHash) {
      return res.status(401).json({ error: 'No account found. Please sign up first.' });
    }
    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({ error: 'Incorrect password. Please try again.' });
    }
    res.json({ id: user.userId, name: user.name, email });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ===================
// PLATFORM STATS PROXY (Server-Side to avoid CORS)
// ===================

// LeetCode - using official GraphQL API
app.get('/api/stats/leetcode/:username', async (req, res) => {
  const username = req.params.username.trim();
  try {
    const response = await fetch('https://leetcode.com/graphql', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'Mozilla/5.0',
        'Referer': 'https://leetcode.com'
      },
      body: JSON.stringify({
        query: `
          query getUserProfile($username: String!) {
            matchedUser(username: $username) {
              username
              submitStats: submitStatsGlobal {
                acSubmissionNum {
                  difficulty
                  count
                }
              }
              profile {
                ranking
                reputation
              }
            }
          }
        `,
        variables: { username }
      })
    });

    const data = await response.json();
    if (data.errors || !data.data || !data.data.matchedUser) {
      return res.json({ username, profileUrl: `https://leetcode.com/${username}`, fallback: true });
    }

    const user = data.data.matchedUser;
    const stats = user.submitStats.acSubmissionNum;
    res.json({
      username: user.username,
      totalSolved: stats.find(s => s.difficulty === 'All')?.count || 0,
      easySolved: stats.find(s => s.difficulty === 'Easy')?.count || 0,
      mediumSolved: stats.find(s => s.difficulty === 'Medium')?.count || 0,
      hardSolved: stats.find(s => s.difficulty === 'Hard')?.count || 0,
      ranking: user.profile.ranking
    });
  } catch (err) {
    res.json({ username, profileUrl: `https://leetcode.com/${username}`, fallback: true });
  }
});

// AtCoder - Scrapes rating directly from profile page
app.get('/api/stats/atcoder/:username', async (req, res) => {
  const username = req.params.username.trim();
  try {
    const response = await fetch(`https://atcoder.jp/users/${username}`, {
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36' },
      signal: AbortSignal.timeout(8000)
    });
    
    if (response.ok) {
      const html = await response.text();
      // Regex to find rating (it's inside a span with user-color classes)
      const ratingMatch = html.match(/Rating<\/th><td><span class=["']user-[a-z]+["']>(\d+)<\/span>/);
      const rating = ratingMatch ? ratingMatch[1] : '—';
      
      // Highest Rating
      const highestMatch = html.match(/Highest Rating<\/th><td><span class=["']user-[a-z]+["']>(\d+)<\/span>/);
      const highestRating = highestMatch ? highestMatch[1] : '—';

      // Rank
      const rankMatch = html.match(/Rank<\/th><td>(\d+)[\w\s]*<\/td>/);
      const rank = rankMatch ? rankMatch[1] : '—';

      return res.json({ username, rating, highestRating, rank });
    }
  } catch (err) {
    console.error('AtCoder Scrape Error:', err.message);
  }
  res.json({ username, profileUrl: `https://atcoder.jp/users/${username}`, fallback: true });
});

// HackerRank - Scrapes profile link or badge info if available
app.get('/api/stats/hackerrank/:username', async (req, res) => {
  const username = req.params.username.trim();
  // Using the verified handle if the provided one looks like the previous broken one
  const handle = (username === 'kit28_24cse095') ? 'kit28_24cs095' : username;
  
  try {
    const response = await fetch(`https://www.hackerrank.com/profile/${handle}`, {
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36' },
      signal: AbortSignal.timeout(8000)
    });
    
    if (response.ok) {
      const html = await response.text();
      // HackerRank is JS-heavy, so we look for name or basic markers
      const nameMatch = html.match(/title\>(.*?)\s*\|/);
      const name = nameMatch ? nameMatch[1] : handle;
      
      // Look for badges (e.g. C++ 2 stars)
      // They are often in a JSON-like object at the bottom or meta tags
      const badgesMatch = html.match(/badge-icon-[\w\-]+/g);
      const badgeCount = badgesMatch ? badgesMatch.length : 0;

      return res.json({ 
        username: handle, 
        name, 
        score: badgeCount > 0 ? `${badgeCount} Badges` : 'Profile Active',
        level: 'Member'
      });
    }
  } catch (err) {}
  
  res.json({ username: handle, profileUrl: `https://www.hackerrank.com/profile/${handle}`, fallback: true });
});

// CodeChef - Scrapes rating and solved count directly
app.get('/api/stats/codechef/:username', async (req, res) => {
  const username = req.params.username.trim();
  try {
    const response = await fetch(`https://www.codechef.com/users/${username}`, {
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36' },
      signal: AbortSignal.timeout(10000)
    });
    
    if (response.ok) {
      const html = await response.text();
      
      // Rating: <div class="rating-number">1398</div>
      const ratingMatch = html.match(/class=["']rating-number["']>(\d+)<\/div>/);
      const currentRating = ratingMatch ? ratingMatch[1] : '—';
      
      // Stars: 1★ or similar in rating-star class
      const starMatch = html.match(/class=["']rating-star["']>([\d★]+)<\/div>/);
      const stars = starMatch ? starMatch[1] : '—';
      
      // Global Rank
      const gRankMatch = html.match(/Global Rank:<\/strong>\s*(\d+)/);
      const globalRank = gRankMatch ? gRankMatch[1] : '—';

      // Solved Problems: Looking for the count in the "Fully Solved" section
      // Usually looks like: <h5>Fully Solved (1680)</h5>
      const solvedMatch = html.match(/Fully Solved \((\d+)\)/);
      const totalSolved = solvedMatch ? solvedMatch[1] : '—';

      return res.json({ 
        username, 
        currentRating, 
        stars, 
        globalRank, 
        totalSolved,
        name: username
      });
    }
  } catch (err) {
    console.error('CodeChef Scrape Error:', err.message);
  }
  res.json({ username, profileUrl: `https://www.codechef.com/users/${username}`, fallback: true });
});

// Middleware to extract userId from headers (Sent by Frontend upon Google Login)
const requireAuth = (req, res, next) => {
  const userId = req.headers['x-user-id'];
  if (!userId) {
    return res.status(401).json({ error: 'Unauthorized: Missing User ID' });
  }
  req.userId = userId;
  next();
};

app.post('/api/auth', requireAuth, async (req, res) => {
  try {
    const user = await User.findOneAndUpdate(
       { userId: req.userId }, 
       { name: req.body.name }, 
       { returnDocument: 'after', upsert: true }
    );
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ===================
// ACTIVITIES API
// ===================

app.get('/api/activities', requireAuth, async (req, res) => {
  try {
    const activities = await Activity.find({ userId: req.userId }).sort({ date: 1 });
    res.json(activities);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/activities', requireAuth, async (req, res) => {
  try {
    const newActivity = new Activity({ ...req.body, userId: req.userId });
    await newActivity.save();

    let user = await User.findOne({ userId: req.userId });
    if (!user) {
      user = new User({ userId: req.userId });
    }

    const incomingDate = new Date(req.body.date);
    incomingDate.setHours(0, 0, 0, 0);
    const todayDateStr = incomingDate.toDateString();
    
    // Streak gamification logic
    if (user.lastLoggedDate) {
      const lastDate = new Date(user.lastLoggedDate);
      lastDate.setHours(0, 0, 0, 0);
      
      const diffTime = incomingDate - lastDate;
      const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24)); 
      
      if (diffDays === 1) {
        user.currentStreak += 1;
        if (user.currentStreak > user.highestStreak) {
          user.highestStreak = user.currentStreak;
        }
      } else if (diffDays > 1) {
        user.currentStreak = 1;
      }
      // If diffDays is 0, it's the same day, so streak remains unchanged.
    } else {
      user.currentStreak = 1;
      user.highestStreak = 1;
    }
    user.lastLoggedDate = todayDateStr;

    // Advanced Gamification Scoring
    const planned = req.body.plannedHours;
    const actual = req.body.actualHours;
    let basePoints = 10;
    
    if (req.body.completedTasks) {
       basePoints += (req.body.completedTasks * 2);
    }
    
    // Penalize dropping off targets
    if (actual < planned - 2) {
       basePoints -= 5;
    }
    
    // Streak multiplier
    if (user.currentStreak >= 7) basePoints = Math.round(basePoints * 2.0);
    else if (user.currentStreak >= 3) basePoints = Math.round(basePoints * 1.5);
    
    user.points += Math.max(0, basePoints); // Never negative total points gain per day
    await user.save();

    res.status(201).json(newActivity);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ===================
// USER PROFILE API
// ===================

app.get('/api/profile', requireAuth, async (req, res) => {
  try {
    let user = await User.findOne({ userId: req.userId });
    if (!user) {
       user = await new User({ userId: req.userId }).save();
    }
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/profile', requireAuth, async (req, res) => {
  try {
    // Prevent manual overwrite of sensitive fields if necessary
    const { points, userId, _id, ...updateData } = req.body;
    const user = await User.findOneAndUpdate(
       { userId: req.userId }, 
       { ...updateData }, 
       { returnDocument: 'after', upsert: true }
    );
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ===================
// GLOBAL LEADERBOARD API
// ===================

app.get('/api/leaderboard', requireAuth, async (req, res) => {
  try {
    const users = await User.find({}, 'name userId points currentStreak highestStreak totalSolved aiPersona');
    
    // Calculate elite score for each user
    const leaderboard = users.map(user => {
      const eliteScore = (user.points || 0) + 
                         ((user.totalSolved || 0) * 5) + 
                         ((user.highestStreak || 0) * 10);
      return {
        name: user.name || 'Anonymous',
        userId: user.userId,
        points: user.points || 0,
        streak: user.currentStreak || 0,
        highestStreak: user.highestStreak || 0,
        totalSolved: user.totalSolved || 0,
        aiPersona: user.aiPersona || 'Supportive Mentor',
        eliteScore: Math.round(eliteScore)
      };
    });

    // Sort by Elite Score
    leaderboard.sort((a, b) => b.eliteScore - a.eliteScore);

    res.json(leaderboard);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ===================
// SCHEDULES & MISSIONS API
// ===================

app.get('/api/schedules', requireAuth, async (req, res) => {
  try {
    const schedules = await Schedule.find({ userId: req.userId }).sort({ time: 1 });
    res.json(schedules);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/schedules', requireAuth, async (req, res) => {
  try {
    const newSchedule = new Schedule({ ...req.body, userId: req.userId });
    await newSchedule.save();
    res.status(201).json(newSchedule);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/schedules/:id', requireAuth, async (req, res) => {
  try {
    const schedule = await Schedule.findOneAndUpdate(
       { _id: req.params.id, userId: req.userId },
       { isCompleted: req.body.isCompleted },
       { returnDocument: 'after' }
    );
    if (!schedule) return res.status(404).json({ error: "Schedule not found" });

    if (req.body.isCompleted) {
       let user = await User.findOne({ userId: req.userId });
       if (user) {
         user.points += schedule.isChallenge ? 10 : 5;
         await user.save();
       }
    }
    res.json(schedule);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/schedules/:id', requireAuth, async (req, res) => {
  try {
    await Schedule.findOneAndDelete({ _id: req.params.id, userId: req.userId });
    res.json({ message: 'Deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ===================
// QUIZ API
// ===================

app.post('/api/quiz-complete', requireAuth, async (req, res) => {
  try {
    const { xpEarned, isFullQuiz, quizType, score, totalQuestions, weakness, improvementPlan } = req.body;
    
    let user = await User.findOne({ userId: req.userId });
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    // Save attempt history
    if (quizType && score !== undefined && totalQuestions) {
      const attempt = new QuizAttempt({
        userId: req.userId,
        quizType,
        score,
        totalQuestions,
        weakness: weakness || 'None identified.',
        improvementPlan: improvementPlan || 'Keep practicing!'
      });
      await attempt.save();
    }

    // Award XP/Points
    let totalPoints = xpEarned || 0;
    if (isFullQuiz) {
      totalPoints += 30; // bonus for full quiz
    }
    
    // Streak logic - same as activities
    const incomingDate = new Date();
    incomingDate.setHours(0, 0, 0, 0);
    const todayDateStr = incomingDate.toDateString();
    
    if (user.lastLoggedDate) {
      const lastDate = new Date(user.lastLoggedDate);
      lastDate.setHours(0, 0, 0, 0);
      
      const diffTime = incomingDate - lastDate;
      const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24)); 
      
      if (diffDays === 1) {
        user.currentStreak += 1;
        if (user.currentStreak > user.highestStreak) {
          user.highestStreak = user.currentStreak;
        }
      } else if (diffDays > 1) {
        user.currentStreak = 1;
      }
    } else {
      user.currentStreak = 1;
      user.highestStreak = 1;
    }
    user.lastLoggedDate = todayDateStr;

    // Streak multiplier for Quiz XP too
    if (user.currentStreak >= 7) {
      totalPoints = Math.round(totalPoints * 2.0);
    } else if (user.currentStreak >= 3) {
      totalPoints = Math.round(totalPoints * 1.5);
    }

    user.points += Math.max(0, totalPoints);
    await user.save();

    res.json({ message: 'Quiz complete tracked', pointsEarned: totalPoints, currentStreak: user.currentStreak, totalPoints: user.points });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/quiz-history', requireAuth, async (req, res) => {
  try {
    const history = await QuizAttempt.find({ userId: req.userId })
                            .sort({ createdAt: -1 })
                            .limit(10);
    res.json(history);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});
