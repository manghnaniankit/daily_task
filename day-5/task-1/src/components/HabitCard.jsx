import StreakBadge from './StreakBadge.jsx';

export default function HabitCard({ habit, index, privacyMode, onMarkDone }) {
  const displayName = privacyMode ? `Habit ${index + 1}` : habit.name;

  return (
    <div className="habit-card">
      <div className="habit-info">
        <span className="habit-name">{displayName}</span>
        <StreakBadge streak={habit.streak} />
      </div>

      <button
        type="button"
        className="done-btn"
        disabled={habit.doneToday}
        onClick={() => onMarkDone(habit.id)}
      >
        {habit.doneToday ? 'Done today' : 'Mark done today'}
      </button>
    </div>
  );
}
