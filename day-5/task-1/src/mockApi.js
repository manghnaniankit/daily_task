const SAMPLE_HABITS = [
  { id: 1, name: 'Drink water (8 glasses)', streak: 5, doneToday: false },
  { id: 2, name: 'Take vitamins', streak: 12, doneToday: false },
  { id: 3, name: 'Evening walk (20 min)', streak: 3, doneToday: false }
];

// Reads ?mock=empty or ?mock=error from URL to test loading/empty/error states
export function fetchHabits() {
  const params = new URLSearchParams(window.location.search);
  const scenario = params.get('mock');

  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (scenario === 'error') {
        reject(new Error('Could not load habits. Please try again.'));
        return;
      }

      if (scenario === 'empty') {
        resolve([]);
        return;
      }

      resolve(SAMPLE_HABITS.map((item) => ({ ...item })));
    }, 1000);
  });
}
