import React, { useState } from 'react';
import axios from 'axios';
import { FiMail, FiLock, FiEye, FiEyeOff, FiArrowRight, FiLayers, FiZap } from 'react-icons/fi';
import { BrandMark, ThemeToggle } from '../components/BrandMark';
import { useToast } from '../components/Toast';
import { API_URL } from '../config';

const Login = ({ setPage, onLogin }) => {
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
      const res = await axios.post(`${API_URL}/auth/login`, { email, password });
      toast.success(`Welcome back, ${res.data?.user?.username || 'creator'}!`);
      onLogin(res.data);
    } catch (err) {
      setError(err.response?.data?.error || 'Login failed. Please check your credentials.');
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
                  Create bold
                  <br />
                  graphics fast.
                </div>
              </div>
              <div style={{ marginTop: '18px', maxWidth: '210px', fontSize: '12.5px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                Drag, style, layer, and export crisp PNGs or PDFs directly in your browser.
              </div>
            </div>

            <div className="auth-floating-chip chip-1">
              <FiLayers size={14} style={{ color: 'var(--accent-text)' }} />
              <span>Layers &amp; History</span>
            </div>
            <div className="auth-floating-chip chip-2">
              <FiZap size={14} style={{ color: '#f59e0b' }} />
              <span>3× PNG &amp; PDF Export</span>
            </div>
          </div>
        </div>

        <div className="auth-copy">
          <h2>Your lightweight design studio on the web.</h2>
          <p>Start from a curated template or blank artboard, save every project to the cloud, and export in seconds.</p>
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
            <h1>Welcome back</h1>
            <p>Sign in to open your saved designs and start creating.</p>
          </div>

          <form onSubmit={handleSubmit} className="auth-form">
            <div className="field-group">
              <label className="field-label" htmlFor="login-email">Email</label>
              <div className="input-icon-wrap">
                <span className="input-icon-left"><FiMail size={15} /></span>
                <input
                  id="login-email"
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
              <label className="field-label" htmlFor="login-password">Password</label>
              <div className="input-icon-wrap">
                <span className="input-icon-left"><FiLock size={15} /></span>
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  className="form-input"
                  style={{ paddingRight: '38px' }}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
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
              {isLoading ? 'Signing in...' : 'Sign in'}
              {!isLoading && <FiArrowRight size={16} />}
            </button>
          </form>

          <p className="auth-switch">
            New to Matty?{' '}
            <button type="button" onClick={() => setPage('register')}>
              Create an account
            </button>
          </p>
        </div>
      </main>
    </div>
  );
};

export default Login;
