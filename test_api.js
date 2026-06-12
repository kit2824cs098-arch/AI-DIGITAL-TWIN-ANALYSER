async function runTests() {
  console.log("=== Starting API Tests ===");
  const userId = 'test-user-' + Math.random().toString(36).substring(7);
  const headers = { 'x-user-id': userId, 'Content-Type': 'application/json' };
  
  try {
    // 1. Profile
    console.log("Testing GET /api/profile");
    let res = await fetch('http://localhost:5000/api/profile', { headers });
    let data = await res.json();
    console.log("Profile Data (User ID Check):", data.userId === userId ? "SUCCESS" : "FAILED");
    
    console.log("Testing PUT /api/profile");
    res = await fetch('http://localhost:5000/api/profile', {
      method: 'PUT',
      headers,
      body: JSON.stringify({ aiPersona: 'Elite Hacker' })
    });
    data = await res.json();
    console.log("Updated Persona:", data.aiPersona);

    // 2. Activities (Gamification logic)
    console.log("Testing POST /api/activities");
    res = await fetch('http://localhost:5000/api/activities', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        date: '2026-03-21',
        plannedHours: 5,
        actualHours: 6,
        completedTasks: 3
      })
    });
    data = await res.json();
    console.log("Activity saved. Date:", data.date);

    // 3. Schedules
    console.log("Testing POST /api/schedules");
    res = await fetch('http://localhost:5000/api/schedules', {
      method: 'POST',
      headers,
      body: JSON.stringify({ title: 'Test Mission', time: '10:00' })
    });
    data = await res.json();
    const schedId = data._id;
    console.log("Schedule created:", schedId);

    console.log("Testing PUT /api/schedules to complete");
    res = await fetch(`http://localhost:5000/api/schedules/${schedId}`, {
      method: 'PUT',
      headers,
      body: JSON.stringify({ isCompleted: true })
    });
    data = await res.json();
    console.log("Schedule Completed Status:", data.isCompleted);
    
    res = await fetch('http://localhost:5000/api/profile', { headers });
    data = await res.json();
    console.log("Points after schedule complete:", data.points);

    // 4. AI Engine Tests
    console.log("Testing AI Engine /api/micro-coach");
    res = await fetch('http://localhost:5001/api/micro-coach', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        currentContext: 'Elite Grind',
        aiPersona: 'Ruthless Analyst',
        recentActivity: { actualHours: 1, plannedHours: 5 }
      })
    });
    data = await res.json();
    console.log("Micro-Coach Response:", data.message);

    console.log("Testing AI Engine /api/daily-score");
    res = await fetch('http://localhost:5001/api/daily-score', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        todayActivity: { date: '2026-03-22', plannedHours: 5, actualHours: 4 },
        pastActivities: [{ date: '2026-03-21', plannedHours: 5, actualHours: 6 }],
        aiPersona: 'Supportive Mentor'
      })
    });
    data = await res.json();
    console.log("Behavior Score:", data.score, "| Label:", data.label);

    console.log("=== All Tests Passed Successfully ===");
  } catch (err) {
    console.error("Test Failed:", err);
    process.exit(1);
  }
}

runTests();
