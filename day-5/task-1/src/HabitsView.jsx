import { useEffect, useState } from 'react';
import { fetchHabits } from './mockApi.js';
import HabitCard from './components/HabitCard.jsx';
import ToggleSwitch from './components/ToggleSwitch.jsx';
import StatusMessage from './components/StatusMessage.jsx';

export default function HabitsView() {
  const [habits, setHabits] = useState([]);
  const [status, setStatus] = useState('loading');
  const [preferences, setPreferences] = useState({
    remindersOn: true,
    privacyMode: false,
    reminderTime: '09:00'
  });

  function loadHabits() {
    setStatus('loading');
    fetchHabits()
      .then((data) => {
        setHabits(data);
        setStatus('ready');
      })
      .catch(() => {
        setStatus('error');
      });
  }

  useEffect(() => {
    loadHabits();
  }, []);

  function handleMarkDone(id) {
    setHabits((prev) =>
      prev.map((habit) => {
        if (habit.id !== id || habit.doneToday) return habit;
        return {
          ...habit,
          streak: habit.streak + 1,
          doneToday: true
        };
      })
    );
  }

  function updatePreference(key, value) {
    setPreferences((prev) => ({
      ...prev,
      [key]: value
    }));
  }

  return (
    <main className="page">
      <header className="header">
        <h1>Daily Habit Reminders</h1>
        <p className="subtitle">Keep up with your health routine. Everything stays in memory.</p>
      </header>

      <section className="panel">
        <h2>Preferences</h2>
        <div className="pref-list">
          <ToggleSwitch
            label="Enable reminders"
            checked={preferences.remindersOn}
            onChange={(val) => updatePreference('remindersOn', val)}
          />

          <div className="pref-row">
            <label htmlFor="reminder-time">Reminder time</label>
            <input
              id="reminder-time"
              type="time"
              value={preferences.reminderTime}
              disabled={!preferences.remindersOn}
              onChange={(e) => updatePreference('reminderTime', e.target.value)}
            />
          </div>

          <ToggleSwitch
            label="Privacy mode"
            checked={preferences.privacyMode}
            onChange={(val) => updatePreference('privacyMode', val)}
          />
        </div>
      </section>

      <section className="habits-section">
        <h2>Today&apos;s Habits</h2>

        {status === 'loading' && (
          <StatusMessage type="loading" message="Loading your habits..." />
        )}

        {status === 'error' && (
          <StatusMessage
            type="error"
            message="Could not load your habits."
            onRetry={loadHabits}
          />
        )}

        {status === 'ready' && habits.length === 0 && (
          <StatusMessage
            type="empty"
            message="No habits found for today."
          />
        )}

        {status === 'ready' && habits.length > 0 && (
          <div className="habit-list">
            {habits.map((habit, index) => (
              <HabitCard
                key={habit.id}
                habit={habit}
                index={index}
                privacyMode={preferences.privacyMode}
                onMarkDone={handleMarkDone}
              />
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
