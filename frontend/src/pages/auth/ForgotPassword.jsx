import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  HeartHandshake, 
  KeyRound, 
  Mail, 
  Lock, 
  ArrowRight, 
  ArrowLeft, 
  CheckCircle2, 
  AlertCircle, 
  ShieldCheck,
  Sparkles
} from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { useAuth } from '../../context/AuthContext';

export const ForgotPassword = () => {
  const [step, setStep] = useState(1); // 1: enter email, 2: enter code & new pass, 3: success
  const [email, setEmail] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [demoCode, setDemoCode] = useState(null);
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const { forgotPassword, resetPassword } = useAuth();
  const navigate = useNavigate();

  const handleRequestCode = async (e) => {
    e.preventDefault();
    if (!email) {
      setError('Please enter your university email address.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const res = await forgotPassword(email);
      if (res.demoResetCode) {
        setDemoCode(res.demoResetCode);
      }
      setSuccessMsg(res.message || 'Recovery code generated.');
      setStep(2);
    } catch (err) {
      setError(err.message || 'Failed to send recovery code. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();

    if (!resetCode) {
      setError('Please enter the 6-digit recovery code.');
      return;
    }

    if (newPassword.length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      await resetPassword(email, resetCode, newPassword);
      setStep(3);
    } catch (err) {
      setError(err.message || 'Failed to update password. Please check your recovery code.');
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
          {step === 1 && 'Recover Your Password'}
          {step === 2 && 'Enter Verification Code'}
          {step === 3 && 'Password Reset Complete!'}
        </h2>
        <p className="mt-1 text-xs sm:text-sm text-slate-500">
          {step === 1 && 'Enter your registered email to receive a secure recovery code.'}
          {step === 2 && 'Enter the 6-digit code and choose a strong new password.'}
          {step === 3 && 'Your password has been updated securely. You can now sign in.'}
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <Card className="p-6 sm:p-8 bg-white shadow-soft-lg">
          {error && (
            <div className="mb-4 p-3.5 bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl text-xs font-semibold flex items-center gap-2 animate-in fade-in-50">
              <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* STEP 1: Enter Email */}
          {step === 1 && (
            <form onSubmit={handleRequestCode} className="space-y-4">
              <Input
                label="Registered University Email"
                type="email"
                icon={Mail}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="student@university.edu"
                required
              />

              <Button
                type="submit"
                variant="primary"
                size="lg"
                className="w-full mt-2"
                disabled={loading}
                icon={KeyRound}
              >
                {loading ? 'Sending Code...' : 'Send Recovery Code'}
              </Button>
            </form>
          )}

          {/* STEP 2: Enter Reset Code & New Password */}
          {step === 2 && (
            <form onSubmit={handleResetPassword} className="space-y-4">
              {demoCode && (
                <div className="p-3 bg-teal-50 border border-teal-200 rounded-xl text-xs text-teal-900 flex items-center justify-between">
                  <div>
                    <span className="font-bold block">Demo Recovery Code:</span>
                    <span className="font-mono text-sm tracking-widest font-extrabold text-teal-700">{demoCode}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setResetCode(demoCode)}
                    className="text-[11px] font-bold underline text-teal-800 hover:text-teal-950"
                  >
                    Auto-Fill
                  </button>
                </div>
              )}

              <Input
                label="6-Digit Recovery Code"
                type="text"
                maxLength={6}
                value={resetCode}
                onChange={(e) => setResetCode(e.target.value.trim())}
                placeholder="e.g. 123456"
                required
              />

              <Input
                label="New Password"
                type="password"
                icon={Lock}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                required
              />

              <Input
                label="Confirm New Password"
                type="password"
                icon={Lock}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
                required
              />

              <Button
                type="submit"
                variant="primary"
                size="lg"
                className="w-full mt-2"
                disabled={loading}
                icon={CheckCircle2}
              >
                {loading ? 'Updating Password...' : 'Save New Password'}
              </Button>

              <button
                type="button"
                onClick={() => setStep(1)}
                className="w-full text-xs text-slate-500 hover:text-slate-800 py-1 text-center"
              >
                ← Back to enter different email
              </button>
            </form>
          )}

          {/* STEP 3: Success Confirmation */}
          {step === 3 && (
            <div className="text-center py-4 space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h3 className="text-base font-bold text-slate-800">
                Password Successfully Changed!
              </h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                You can now log in with your updated credentials from any of your devices.
              </p>
              <Button
                onClick={() => navigate('/login')}
                variant="primary"
                size="lg"
                className="w-full"
                icon={ArrowRight}
                iconPosition="right"
              >
                Proceed to Sign In
              </Button>
            </div>
          )}

          <div className="mt-6 pt-4 border-t border-slate-100 text-center">
            <Link to="/login" className="text-xs font-semibold text-calm-700 hover:underline inline-flex items-center gap-1">
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Sign In</span>
            </Link>
          </div>
        </Card>

        <div className="flex items-center justify-center gap-2 mt-6 text-xs text-slate-400">
          <ShieldCheck className="w-4 h-4 text-emerald-500" />
          <span>Encrypted with SHA-256 and FERPA privacy standards</span>
        </div>
      </div>
    </div>
  );
};
