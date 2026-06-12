async function testStreak() {
  const userId = 'test-streak-user-' + Math.random().toString(36).substring(7);
  const baseURL = 'http://localhost:5000/api';
  const headers = { 'x-user-id': userId, 'Content-Type': 'application/json' };

  console.log(`Starting streak test for user: ${userId}`);

  try {
    // 1. Initial log (Day 1)
    console.log('Logging for 2026-03-21...');
    let res = await fetch(`${baseURL}/activities`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        date: '2026-03-21',
        plannedHours: 5,
        actualHours: 4,
        completedTasks: 3
      })
    });
    if (!res.ok) throw new Error(`Day 1 log failed: ${await res.text()}`);

    res = await fetch(`${baseURL}/profile`, { headers });
    let profile = await res.json();
    console.log(`Streak after Day 1: ${profile.currentStreak}`);
    if (profile.currentStreak !== 1) throw new Error('Streak should be 1');

    // 2. Consecutive log (Day 2)
    console.log('Logging for 2026-03-22...');
    res = await fetch(`${baseURL}/activities`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        date: '2026-03-22',
        plannedHours: 5,
        actualHours: 5,
        completedTasks: 5
      })
    });
    if (!res.ok) throw new Error(`Day 2 log failed: ${await res.text()}`);

    res = await fetch(`${baseURL}/profile`, { headers });
    profile = await res.json();
    console.log(`Streak after Day 2: ${profile.currentStreak}`);
    if (profile.currentStreak !== 2) throw new Error('Streak should be 2');

    // 3. Same day log (Day 2 again)
    console.log('Logging again for 2026-03-22...');
    res = await fetch(`${baseURL}/activities`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        date: '2026-03-22',
        plannedHours: 5,
        actualHours: 1,
        completedTasks: 1
      })
    });
    if (!res.ok) throw new Error(`Same day log failed: ${await res.text()}`);

    res = await fetch(`${baseURL}/profile`, { headers });
    profile = await res.json();
    console.log(`Streak after same day log: ${profile.currentStreak}`);
    if (profile.currentStreak !== 2) throw new Error('Streak should still be 2');

    // 4. Missed day log (Day 4)
    console.log('Logging for 2026-03-24 (missed 23rd)...');
    res = await fetch(`${baseURL}/activities`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        date: '2026-03-24',
        plannedHours: 5,
        actualHours: 4,
        completedTasks: 2
      })
    });
    if (!res.ok) throw new Error(`Missed day log failed: ${await res.text()}`);

    res = await fetch(`${baseURL}/profile`, { headers });
    profile = await res.json();
    console.log(`Streak after missed day: ${profile.currentStreak}`);
    if (profile.currentStreak !== 1) throw new Error('Streak should reset to 1');

    console.log('✅ Streak test passed successfully!');
  } catch (err) {
    console.error('❌ Streak test failed:');
    console.error(err.message);
    process.exit(1);
  }
}

testStreak();
