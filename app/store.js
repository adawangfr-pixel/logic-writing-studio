// Everything a visitor does in the demo lives here, in this browser's localStorage only.
const KEY = 'logic-writing-studio-demo-v1';
const fresh = () => ({ mode: 'student', zh: true, attempts: [], maps: [], current: null, applications: [], reflections: {},
  taskId: 'W001', works: {}, versions: [], feedback: {}, tasks: [] });
let state;
try { state = { ...fresh(), ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { state = fresh(); }
export const store = {
  get s() { return state; },
  save() { try { localStorage.setItem(KEY, JSON.stringify(state)); return true; } catch { return false; } },
  reset() { state = fresh(); try { localStorage.removeItem(KEY); } catch {} },
  recordAttempt(ex, answer, correct) {
    const n = state.attempts.filter(a => a.exercise_id === ex.id).length + 1;
    state.attempts.push({ id: `A${state.attempts.length + 1}`, student_label: 'You (this browser)', exercise_id: ex.id, layer: ex.layer,
      title: ex.title, answer, correctness: correct, attempt_number: n, created_at: new Date().toISOString() });
    this.save();
  },
};
