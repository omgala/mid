// API Service with per-user data isolation and backend connectivity
import { COUNSELORS, INITIAL_APPOINTMENTS } from '../data/mockCounselors';
import { RESOURCES } from '../data/mockResources';
import { ASSESSMENTS } from '../data/mockAssessments';
import { MOCK_ADMIN_METRICS } from '../data/mockAdminData';

const delay = (ms = 100) => new Promise(resolve => setTimeout(resolve, ms));

const getCurrentUserId = () => {
  try {
    const userStr = localStorage.getItem('mindgrid_user');
    if (userStr) {
      const u = JSON.parse(userStr);
      return u?.id || u?.email || 'default';
    }
  } catch (e) {}
  return 'default';
};

const getStorageKey = (keyPrefix) => {
  const uid = getCurrentUserId();
  return `mindgrid_${uid}_${keyPrefix}`;
};

// Initial Seed Data for Demo Student
const generateInitialMoodLogs = () => {
  const logs = [];
  const today = new Date();
  
  const moodScale = ['Overwhelmed', 'Tender', 'Balanced', 'Serene', 'Radiant'];
  const factors = ['Academics', 'Sleep', 'Social', 'Physical', 'Finances', 'Career'];

  for (let i = 29; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    
    const dayOfWeek = d.getDay();
    let moodScore = 3;
    let sleepHours = 7.2;
    let stressLevel = 4;

    if (dayOfWeek === 0 || dayOfWeek === 6) {
      moodScore = 4;
      sleepHours = 8.2;
      stressLevel = 3;
    } else if (dayOfWeek === 2 || dayOfWeek === 4) {
      moodScore = 3;
      sleepHours = 6.5;
      stressLevel = 6;
    }

    const jitter = (Math.random() - 0.5) * 1.5;
    moodScore = Math.max(1, Math.min(5, Math.round(moodScore + jitter)));
    sleepHours = Math.max(4.5, Math.min(10, Number((sleepHours + (Math.random() - 0.5) * 1.8).toFixed(1))));
    stressLevel = Math.max(1, Math.min(10, Math.round(stressLevel + (Math.random() - 0.5) * 2.5)));

    logs.push({
      id: `log-${i}`,
      date: d.toISOString().split('T')[0],
      displayDate: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      moodScore,
      moodLabel: moodScale[moodScore - 1],
      sleepHours,
      stressLevel,
      energyLevel: Math.max(1, Math.min(5, Math.round(moodScore * 0.9 + (sleepHours > 7 ? 1 : -0.5)))),
      factors: [factors[i % factors.length], factors[(i + 2) % factors.length]],
      note: i === 0 ? 'Felt much lighter after afternoon walk around campus pond.' : (i === 3 ? 'Midterm exam prep was stressful but study group helped.' : '')
    });
  }

  return logs;
};

export const api = {
  // --- Mood & Wellness (Partitioned Per User) ---
  getMoodLogs: async (userId) => {
    await delay();
    const key = userId ? `mindgrid_${userId}_mood_logs` : getStorageKey('mood_logs');
    const stored = localStorage.getItem(key);
    if (stored) {
      return JSON.parse(stored);
    }
    // If it's the demo student, seed initial history; otherwise fresh empty state for new user
    const currentUid = userId || getCurrentUserId();
    if (currentUid.includes('maya') || currentUid.includes('student')) {
      const initial = generateInitialMoodLogs();
      localStorage.setItem(key, JSON.stringify(initial));
      return initial;
    }
    return [];
  },

  saveMoodLog: async (entry, userId) => {
    await delay();
    const key = userId ? `mindgrid_${userId}_mood_logs` : getStorageKey('mood_logs');
    const stored = localStorage.getItem(key);
    const logs = stored ? JSON.parse(stored) : [];
    
    const existingIdx = logs.findIndex(l => l.date === entry.date);
    if (existingIdx >= 0) {
      logs[existingIdx] = { ...logs[existingIdx], ...entry };
    } else {
      logs.push(entry);
    }
    logs.sort((a, b) => new Date(a.date) - new Date(b.date));
    localStorage.setItem(key, JSON.stringify(logs));
    return entry;
  },

  // --- Counselors & Appointments ---
  getCounselors: async () => {
    await delay();
    return COUNSELORS;
  },

  getAppointments: async (userId) => {
    await delay();
    const key = userId ? `mindgrid_${userId}_appointments` : getStorageKey('appointments');
    const stored = localStorage.getItem(key);
    if (stored) return JSON.parse(stored);
    
    const currentUid = userId || getCurrentUserId();
    if (currentUid.includes('maya') || currentUid.includes('student')) {
      localStorage.setItem(key, JSON.stringify(INITIAL_APPOINTMENTS));
      return INITIAL_APPOINTMENTS;
    }
    return [];
  },

  bookAppointment: async (appointment, userId) => {
    await delay();
    const key = userId ? `mindgrid_${userId}_appointments` : getStorageKey('appointments');
    const stored = localStorage.getItem(key);
    const list = stored ? JSON.parse(stored) : [];
    const newApt = {
      id: `apt-${Date.now()}`,
      status: 'Upcoming',
      ...appointment
    };
    list.unshift(newApt);
    localStorage.setItem(key, JSON.stringify(list));
    return newApt;
  },

  cancelAppointment: async (id, userId) => {
    await delay();
    const key = userId ? `mindgrid_${userId}_appointments` : getStorageKey('appointments');
    const stored = localStorage.getItem(key);
    if (!stored) return false;
    const list = JSON.parse(stored);
    const updated = list.map(a => a.id === id ? { ...a, status: 'Cancelled' } : a);
    localStorage.setItem(key, JSON.stringify(updated));
    return true;
  },

  // --- Assessments ---
  getAssessments: async () => {
    await delay();
    return ASSESSMENTS;
  },

  getAssessmentResults: async (userId) => {
    await delay();
    const key = userId ? `mindgrid_${userId}_assessment_results` : getStorageKey('assessment_results');
    const stored = localStorage.getItem(key);
    if (stored) return JSON.parse(stored);
    
    const currentUid = userId || getCurrentUserId();
    if (currentUid.includes('maya') || currentUid.includes('student')) {
      const initial = [
        {
          id: 'res-seed-1',
          assessmentId: 'gad-7',
          assessmentTitle: 'GAD-7: Anxiety & Worry Scale',
          completedAt: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000).toISOString(),
          score: 6,
          maxScore: 21,
          level: 'Mild Nervous Tension',
          color: 'teal',
          summary: 'Your anxiety levels show mild situational tension, common during midterm deadlines.'
        }
      ];
      localStorage.setItem(key, JSON.stringify(initial));
      return initial;
    }
    return [];
  },

  saveAssessmentResult: async (result, userId) => {
    await delay();
    const key = userId ? `mindgrid_${userId}_assessment_results` : getStorageKey('assessment_results');
    const stored = localStorage.getItem(key);
    const results = stored ? JSON.parse(stored) : [];
    const newResult = {
      id: `res-${Date.now()}`,
      completedAt: new Date().toISOString(),
      ...result
    };
    results.unshift(newResult);
    localStorage.setItem(key, JSON.stringify(results));
    return newResult;
  },

  // --- Resources ---
  getResources: async () => {
    await delay();
    return RESOURCES;
  },

  getBookmarks: async (userId) => {
    await delay();
    const key = userId ? `mindgrid_${userId}_bookmarks` : getStorageKey('bookmarks');
    const stored = localStorage.getItem(key);
    return stored ? JSON.parse(stored) : ['res-1', 'res-4'];
  },

  toggleBookmark: async (resourceId, userId) => {
    await delay();
    const key = userId ? `mindgrid_${userId}_bookmarks` : getStorageKey('bookmarks');
    const stored = localStorage.getItem(key);
    let bookmarks = stored ? JSON.parse(stored) : ['res-1', 'res-4'];
    if (bookmarks.includes(resourceId)) {
      bookmarks = bookmarks.filter(id => id !== resourceId);
    } else {
      bookmarks.push(resourceId);
    }
    localStorage.setItem(key, JSON.stringify(bookmarks));
    return bookmarks;
  },

  // --- Admin Analytics ---
  getAdminMetrics: async () => {
    await delay();
    try {
      const token = localStorage.getItem('mindgrid_token');
      if (token) {
        const res = await fetch('http://localhost:5000/api/admin/metrics', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          const json = await res.json();
          if (json.metrics) return json.metrics;
        }
      }
    } catch (e) {}
    return MOCK_ADMIN_METRICS;
  }
};
