import React, { useState } from 'react';
import axios from 'axios';
import { FiUser, FiMail, FiLock, FiEye, FiEyeOff, FiArrowRight, FiImage, FiGrid } from 'react-icons/fi';
import { BrandMark, ThemeToggle } from '../components/BrandMark';
import { useToast } from '../components/Toast';
import { API_URL } from '../config';

const Register = ({ setPage }) => {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const toast = useToast();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);
    try {
      await axios.post(`${API_URL}/auth/register`, { username, email, password });
      toast.success('Account created! Please sign in.');
      setPage('login');
    } catch (err) {
      setError(err.response?.data?.error || 'Registration failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="auth-shell">
      <aside className="auth-showcase">
        <div className="auth-showcase-grid" />
        <div className="auth-brand-row">
          <BrandMark size={34} />
          <span className="auth-brand-name">Matty</span>
        </div>

        <div className="auth-artboard-wrap">
          <div style={{ position: 'relative', width: '100%', maxWidth: '440px' }}>
            <div className="auth-artboard">
              <div className="auth-artboard-bar">
                <span className="auth-dot" />
                <span className="auth-dot" />
                <span className="auth-dot" />
              </div>
              <div className="auth-shape-ring" />
              <div className="auth-shape-circle" />
              <div className="auth-selection-box">
                <span className="auth-handle tl" />
                <span className="auth-handle tr" />
                <span className="auth-handle bl" />
                <span className="auth-handle br" />
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '30px', fontWeight: 800, lineHeight: 1.08, letterSpacing: '-0.03em' }}>
                  Start from
                  <br />
                  zero to shipped.
                </div>
              </div>
              <div style={{ marginTop: '18px', maxWidth: '215px', fontSize: '12.5px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                Organize all your social posts, quotes, invites, and deck covers in one gallery.
              </div>
            </div>

            <div className="auth-floating-chip chip-1">
              <FiGrid size={14} style={{ color: 'var(--accent-text)' }} />
              <span>6 Ready Templates</span>
            </div>
            <div className="auth-floating-chip chip-2">
              <FiImage size={14} style={{ color: '#10b981' }} />
              <span>Drag &amp; Drop Uploads</span>
            </div>
          </div>
        </div>

        <div className="auth-copy">
          <h2>Built for quick iterations and clean exports.</h2>
          <p>Create your free workspace in seconds and keep every draft backed up in your personal dashboard.</p>
        </div>
      </aside>

      <main className="auth-form-side">
        <div className="auth-theme-corner">
          <ThemeToggle />
        </div>

        <div className="auth-card">
          <div className="auth-card-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '18px' }}>
              <BrandMark size={28} />
              <span style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '16px', letterSpacing: '-0.02em' }}>Matty Studio</span>
            </div>
            <h1>Create your account</h1>
            <p>Start designing in Matty with your personal gallery.</p>
          </div>

          <form onSubmit={handleSubmit} className="auth-form">
            <div className="field-group">
              <label className="field-label" htmlFor="reg-username">Username</label>
              <div className="input-icon-wrap">
                <span className="input-icon-left"><FiUser size={15} /></span>
                <input
                  id="reg-username"
                  type="text"
                  className="form-input"
                  placeholder="alex_designs"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                  autoComplete="username"
                />
              </div>
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="reg-email">Email</label>
              <div className="input-icon-wrap">
                <span className="input-icon-left"><FiMail size={15} /></span>
                <input
                  id="reg-email"
                  type="email"
                  className="form-input"
                  placeholder="you@studio.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoComplete="email"
                />
              </div>
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="reg-password">Password</label>
              <div className="input-icon-wrap">
                <span className="input-icon-left"><FiLock size={15} /></span>
                <input
                  id="reg-password"
                  type={showPassword ? 'text' : 'password'}
                  className="form-input"
                  style={{ paddingRight: '38px' }}
                  placeholder="Create a strong password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  className="input-icon-right"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <FiEyeOff size={15} /> : <FiEye size={15} />}
                </button>
              </div>
            </div>

            {error && <div className="auth-error">{error}</div>}

            <button type="submit" disabled={isLoading} className="btn-primary auth-submit">
              {isLoading ? 'Creating account...' : 'Create account'}
              {!isLoading && <FiArrowRight size={16} />}
            </button>
          </form>

          <p className="auth-switch">
            Already have an account?{' '}
            <button type="button" onClick={() => setPage('login')}>
              Sign in
            </button>
          </p>
        </div>
      </main>
    </div>
  );
};

export default Register;
