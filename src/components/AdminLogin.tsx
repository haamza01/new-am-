import { useState } from 'react';
import { motion } from 'framer-motion';
import { api } from '../services/api';

interface AdminLoginProps { onSuccess: () => void; }

export default function AdminLogin({ onSuccess }: AdminLoginProps) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (loading) return;
    setLoading(true);
    setError('');
    try {
      await api.login(pin);
      onSuccess();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Sign in failed.');
      setPin('');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="admin-login">
      <motion.div className="admin-login-card" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
        <div className="admin-login-title">Admin Access</div>
        <div className="admin-login-sub">Enter the admin PIN to continue</div>
        <form onSubmit={handleSubmit}>
          <input type="password" maxLength={32} className={`admin-pin-input ${error ? 'error' : ''}`} value={pin} onChange={event => setPin(event.target.value)} placeholder="••••" autoFocus disabled={loading} />
          {error && <div className="admin-login-error">{error}</div>}
          <button type="submit" className="admin-submit-btn" disabled={loading || pin.length < 4}>{loading ? 'Signing in…' : 'Sign In'}</button>
        </form>
      </motion.div>
    </div>
  );
}
