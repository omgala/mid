import React, { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext();

const API_BASE_URL = 'http://localhost:5000/api';

const DEFAULT_DEMO_STUDENT = {
  id: 'usr-student-maya',
  name: 'Maya Lin',
  email: 'maya.lin@university.edu',
  studentId: 'U-2024-8849',
  anonymousId: 'MG-8849B2',
  major: 'Cognitive Science & Design',
  department: 'Cognitive Science & Design',
  yearOfStudy: 3,
  role: 'student',
  avatarSeed: 'maya-lin-snoo',
  avatarStyle: 'bottts',
  avatarBgColor: '#0d9488',
  consentGiven: true,
  shareAnonymizedData: true,
  dailyReminder: '08:30 PM',
  emergencyContact: {
    name: 'Sarah Lin (Sister)',
    phone: '(555) 392-1084',
    relationship: 'Family'
  }
};

const DEFAULT_DEMO_ADMIN = {
  id: 'usr-admin-vance',
  name: 'Dr. Arthur Vance',
  email: 'admin@university.edu',
  role: 'admin',
  title: 'Dean of Student Mental Health Consortium',
  avatarSeed: 'admin-vance',
  avatarStyle: 'bottts',
  avatarBgColor: '#4f46e5'
};

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(() => localStorage.getItem('mindgrid_token') || null);

  const [user, setUser] = useState(() => {
    try {
      const savedUser = localStorage.getItem('mindgrid_user');
      return savedUser ? JSON.parse(savedUser) : DEFAULT_DEMO_STUDENT;
    } catch (e) {
      return DEFAULT_DEMO_STUDENT;
    }
  });

  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    return !!localStorage.getItem('mindgrid_auth');
  });

  // Sliding sidebar state (persisted)
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(() => {
    return localStorage.getItem('mindgrid_sidebar_collapsed') === 'true';
  });

  const toggleSidebar = () => setIsSidebarOpen(prev => !prev);
  const toggleSidebarCollapse = () => {
    setIsSidebarCollapsed(prev => {
      const next = !prev;
      localStorage.setItem('mindgrid_sidebar_collapsed', String(next));
      return next;
    });
  };

  // Helper to clear user-specific cached states so no previous user data is leaked
  const purgePreviousUserCache = () => {
    const keysToRemove = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && (key.startsWith('mindgrid_mood_') || key.startsWith('mindgrid_apt_') || key.startsWith('mindgrid_assess_') || key.startsWith('mindgrid_chat_'))) {
        keysToRemove.push(key);
      }
    }
    keysToRemove.forEach(k => localStorage.removeItem(k));
  };

  useEffect(() => {
    if (user && isAuthenticated) {
      localStorage.setItem('mindgrid_user', JSON.stringify(user));
      localStorage.setItem('mindgrid_auth', 'true');
      if (token) localStorage.setItem('mindgrid_token', token);
    } else {
      localStorage.removeItem('mindgrid_user');
      localStorage.removeItem('mindgrid_auth');
      localStorage.removeItem('mindgrid_token');
    }
  }, [user, isAuthenticated, token]);

  // Authenticate user against Backend API
  const login = async ({ email, password, expectedRole }) => {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, expectedRole })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Login failed');
      }

      // Purge stale caches to guarantee fresh data for this user
      purgePreviousUserCache();

      setToken(data.token);
      setUser(data.user);
      setIsAuthenticated(true);
      return data.user;
    } catch (error) {
      // Fallback for offline demo mode if server is not reachable
      if (error.message.includes('Failed to fetch') || error.message.includes('NetworkError')) {
        console.warn('Backend API offline, falling back to local session');
        purgePreviousUserCache();
        const demoUser = (expectedRole === 'admin' || email.includes('admin')) ? DEFAULT_DEMO_ADMIN : DEFAULT_DEMO_STUDENT;
        setUser(demoUser);
        setIsAuthenticated(true);
        return demoUser;
      }
      throw error;
    }
  };

  // Register new student with Reddit avatar
  const register = async (formData) => {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Registration failed');
      }

      purgePreviousUserCache();
      setToken(data.token);
      setUser(data.user);
      setIsAuthenticated(true);
      return data.user;
    } catch (error) {
      if (error.message.includes('Failed to fetch')) {
        purgePreviousUserCache();
        const localNewUser = {
          id: `usr-${Date.now()}`,
          name: formData.fullName || 'Anonymous Student',
          email: formData.email,
          role: 'student',
          major: formData.department || formData.major || 'Undergraduate',
          department: formData.department || formData.major,
          yearOfStudy: formData.yearOfStudy || 1,
          anonymousId: `MG-${Math.floor(1000 + Math.random() * 9000)}`,
          avatarSeed: formData.avatarSeed || 'mindgrid-anonymous',
          avatarStyle: formData.avatarStyle || 'bottts',
          avatarBgColor: formData.avatarBgColor || '#0d9488',
          dailyReminder: formData.dailyReminder || '08:30 PM',
          shareAnonymizedData: formData.shareAnonymizedData ?? true,
          emergencyContact: formData.emergencyContact
        };
        setUser(localNewUser);
        setIsAuthenticated(true);
        return localNewUser;
      }
      throw error;
    }
  };

  // Forgot password request
  const forgotPassword = async (email) => {
    const response = await fetch(`${API_BASE_URL}/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'Recovery request failed');
    return data;
  };

  // Reset password verification
  const resetPassword = async (email, resetCode, newPassword) => {
    const response = await fetch(`${API_BASE_URL}/auth/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, resetCode, newPassword })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'Password reset failed');
    return data;
  };

  const logout = () => {
    purgePreviousUserCache();
    setUser(null);
    setToken(null);
    setIsAuthenticated(false);
    localStorage.removeItem('mindgrid_user');
    localStorage.removeItem('mindgrid_token');
    localStorage.removeItem('mindgrid_auth');
  };

  const updateProfile = async (updates) => {
    setUser(prev => ({ ...prev, ...updates }));

    if (token) {
      try {
        await fetch(`${API_BASE_URL}/auth/profile`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify(updates)
        });
      } catch (e) {
        console.error('Failed to sync profile update to server:', e);
      }
    }
  };

  const completeOnboarding = async (onboardingData) => {
    const fullData = {
      ...user,
      ...onboardingData,
      consentGiven: true
    };
    setUser(fullData);
    setIsAuthenticated(true);

    if (token) {
      try {
        await fetch(`${API_BASE_URL}/auth/profile`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify(fullData)
        });
      } catch (e) {}
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated,
        isAdmin: user?.role === 'admin',
        isStudent: user?.role === 'student',
        login,
        register,
        forgotPassword,
        resetPassword,
        logout,
        updateProfile,
        completeOnboarding,
        // Sliding Sidebar controls
        isSidebarOpen,
        setIsSidebarOpen,
        toggleSidebar,
        isSidebarCollapsed,
        toggleSidebarCollapse
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};
