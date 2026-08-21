import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  HeartHandshake, 
  ShieldCheck, 
  Mail, 
  Lock, 
  User, 
  Building, 
  AlertCircle, 
  Sparkles, 
  ArrowRight,
  ShieldAlert
} from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { useAuth } from '../../context/AuthContext';

export const Login = () => {
  const [activeTab, setActiveTab] = useState('student'); // 'student' | 'admin'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleTabSwitch = (tab) => {
    setActiveTab(tab);
    setError('');
    if (tab === 'student') {
      setEmail('');
      setPassword('');
    } else {
      setEmail('');
      setPassword('');
    }
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const loggedUser = await login({
        email,
        password,
        expectedRole: activeTab
      });

      if (loggedUser.role === 'admin') {
        navigate('/admin');
      } else {
        navigate('/dashboard');
      }
    } catch (err) {
      setError(err.message || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemoStudent = async () => {
    setActiveTab('student');
    setEmail('');
    setPassword('');
    setError('');
    setLoading(true);
    try {
      await login({
        email: 'maya.lin@university.edu',
        password: 'Student@123',
        expectedRole: 'student'
      });
      navigate('/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemoAdmin = async () => {
    setActiveTab('admin');
    setEmail('admin@university.edu');
    setPassword('Admin@123');
    setError('');
    setLoading(true);
    try {
      await login({
        email: 'admin@university.edu',
        password: 'Admin@123',
        expectedRole: 'admin'
      });
      navigate('/admin');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 antialiased">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <Link to="/welcome" className="inline-flex items-center gap-2.5 mb-4 group">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-calm-600 to-teal-500 flex items-center justify-center text-white shadow-soft group-hover:scale-105 transition-transform">
            <HeartHandshake className="w-5 h-5" />
          </div>
          <span className="font-bold text-2xl text-slate-800 tracking-tight">MindGrid</span>
        </Link>
        <h2 className="text-2xl font-bold text-slate-800 tracking-tight">
          {activeTab === 'student' ? 'Student Wellness Space' : 'Campus Institutional Portal'}
        </h2>
        <p className="mt-1 text-xs sm:text-sm text-slate-500">
          {activeTab === 'student'
            ? 'Sign in to access your confidential mood tracker, AI guide, and counseling.'
            : 'Authorized administrators only. Access aggregated campus wellness intelligence.'}
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <Card className="p-6 sm:p-8 bg-white shadow-soft-lg">
          {/* Strict Role Isolation Tabs */}
          <div className="flex rounded-xl bg-slate-100 p-1 mb-6 border border-slate-200/80">
            <button
              type="button"
              onClick={() => handleTabSwitch('student')}
              className={`flex-1 flex items-center justify-center gap-2 py-2 text-xs font-bold rounded-lg transition-all ${
                activeTab === 'student'
                  ? 'bg-white text-teal-800 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <User className="w-3.5 h-3.5" />
              <span>Student Portal</span>
            </button>
            <button
              type="button"
              onClick={() => handleTabSwitch('admin')}
              className={`flex-1 flex items-center justify-center gap-2 py-2 text-xs font-bold rounded-lg transition-all ${
                activeTab === 'admin'
                  ? 'bg-white text-indigo-800 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Building className="w-3.5 h-3.5" />
              <span>Admin Portal</span>
            </button>
          </div>

          {/* Error Banner with Role Mismatch Explanation */}
          {error && (
            <div className="mb-4 p-3.5 bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl text-xs font-semibold flex items-start gap-2.5 animate-in fade-in-50">
              <ShieldAlert className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
              <span className="leading-relaxed">{error}</span>
            </div>
          )}

          <form onSubmit={handleFormSubmit} className="space-y-4">
            <Input
              label={activeTab === 'student' ? 'University Email' : 'Admin Official Email'}
              type="email"
              icon={Mail}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={activeTab === 'student' ? 'student@university.edu' : 'admin@university.edu'}
              required
            />

            <Input
              label="Password"
              type="password"
              icon={Lock}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              required
            />

            <div className="flex items-center justify-between text-xs pt-1">
              <label className="flex items-center gap-2 text-slate-600 cursor-pointer">
                <input type="checkbox" defaultChecked className="rounded text-calm-600 focus:ring-calm-500" />
                <span>Remember this device</span>
              </label>
              <Link to="/forgot-password" className="text-calm-700 hover:text-calm-900 font-semibold">
                Forgot password?
              </Link>
            </div>

            <Button
              type="submit"
              variant={activeTab === 'student' ? 'primary' : 'secondary'}
              className="w-full mt-2"
              size="lg"
              disabled={loading}
              icon={ArrowRight}
              iconPosition="right"
            >
              {loading
                ? 'Authenticating...'
                : activeTab === 'student'
                ? 'Sign In to Student Space'
                : 'Sign In to Campus Admin'}
            </Button>
          </form>

          {/* Quick Demo Profile Actions */}
          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-200" />
            </div>
            <div className="relative flex justify-center text-[10px] uppercase">
              <span className="bg-white px-2.5 text-slate-400 font-bold tracking-wider">Instant Test Logins</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <Button
              type="button"
              onClick={handleQuickDemoStudent}
              variant="soft"
              size="sm"
              icon={User}
            >
              Demo Student
            </Button>
            <Button
              type="button"
              onClick={handleQuickDemoAdmin}
              variant="secondary"
              size="sm"
              icon={Building}
            >
              Demo Admin
            </Button>
          </div>

          {activeTab === 'student' && (
            <div className="mt-6 pt-4 border-t border-slate-100 text-center">
              <p className="text-xs text-slate-500">
                New to MindGrid?{' '}
                <Link to="/onboarding" className="text-calm-700 font-bold hover:underline">
                  Create confidential profile
                </Link>
              </p>
            </div>
          )}
        </Card>

        <div className="flex items-center justify-center gap-2 mt-6 text-xs text-slate-400">
          <ShieldCheck className="w-4 h-4 text-emerald-500" />
          <span>Encrypted with university SSO & FERPA privacy standards</span>
        </div>
      </div>
    </div>
  );
};
