import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Editor from './editor/Editor.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import Dashboard from './pages/dashboard.jsx';
import SharedViewer from './pages/SharedViewer.jsx';
import { ThemeProvider } from './context/ThemeContext.jsx';
import { ToastProvider } from './components/Toast.jsx';
import { API_URL } from './config.js';
import './index.css';

function AppContent() {
  const [user, setUser] = useState(null);
  const [page, setPage] = useState('login');
  const [selectedDesignId, setSelectedDesignId] = useState(null);
  const [initialTemplate, setInitialTemplate] = useState(null);
  const [serverWaking, setServerWaking] = useState(false);
  const [sharedDesignId, setSharedDesignId] = useState(() => {
    try {
      return new URLSearchParams(window.location.search).get('view');
    } catch {
      return null;
    }
  });

  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser));
        setPage('dashboard');
      } catch {
        localStorage.removeItem('user');
      }
    }
  }, []);

  // Silent warm-up ping on initial load so Render starts waking up while typing credentials
  useEffect(() => {
    fetch(`${API_URL}/health`, { method: 'GET' }).catch(() => {});
  }, []);

  // Global Axios interceptor: auth 401 handling + 4s slow-server wake-up banner
  useEffect(() => {
    let activeRequests = 0;
    let slowTimer = null;

    const clearIfDone = () => {
      activeRequests = Math.max(0, activeRequests - 1);
      if (activeRequests === 0) {
        if (slowTimer) {
          clearTimeout(slowTimer);
          slowTimer = null;
        }
        setServerWaking(false);
      }
    };

    const reqId = axios.interceptors.request.use((config) => {
      activeRequests += 1;
      if (!slowTimer) {
        slowTimer = setTimeout(() => {
          setServerWaking(true);
        }, 4000);
      }
      return config;
    });

    const resId = axios.interceptors.response.use(
      (response) => {
        clearIfDone();
        return response;
      },
      (error) => {
        clearIfDone();
        if (error.response?.status === 401) handleLogout();
        return Promise.reject(error);
      }
    );

    return () => {
      axios.interceptors.request.eject(reqId);
      axios.interceptors.response.eject(resId);
      if (slowTimer) clearTimeout(slowTimer);
    };
  }, []);

  const handleLogin = (userData) => {
    localStorage.setItem('user', JSON.stringify(userData));
    setUser(userData);
    setPage('dashboard');
  };

  const handleLogout = () => {
    localStorage.removeItem('user');
    setUser(null);
    setSelectedDesignId(null);
    setInitialTemplate(null);
    setPage('login');
  };

  const handleBackToEditor = () => {
    setSelectedDesignId(null);
    setInitialTemplate(null);
    setPage('editor');
  };

  const handleSelectDesign = (designId) => {
    setInitialTemplate(null);
    setSelectedDesignId(designId);
    setPage('editor');
  };

  const handleSelectTemplate = (template) => {
    setSelectedDesignId(null);
    setInitialTemplate(template);
    setPage('editor');
  };

  const renderPage = () => {
    if (sharedDesignId) {
      return (
        <SharedViewer
          designId={sharedDesignId}
          onExit={() => {
            window.history.replaceState({}, '', window.location.pathname);
            setSharedDesignId(null);
          }}
        />
      );
    }

    if (!user) {
      return page === 'register' ? (
        <Register setPage={setPage} />
      ) : (
        <Login setPage={setPage} onLogin={handleLogin} />
      );
    }

    switch (page) {
      case 'dashboard':
        return (
          <Dashboard
            user={user}
            onSelectDesign={handleSelectDesign}
            onBackToEditor={handleBackToEditor}
            onSelectTemplate={handleSelectTemplate}
            onLogout={handleLogout}
          />
        );
      case 'editor':
        return (
          <Editor
            user={user}
            onLogout={handleLogout}
            setPage={setPage}
            designId={selectedDesignId}
            initialTemplate={initialTemplate}
          />
        );
      default:
        return (
          <Dashboard
            user={user}
            onSelectDesign={handleSelectDesign}
            onBackToEditor={handleBackToEditor}
            onSelectTemplate={handleSelectTemplate}
            onLogout={handleLogout}
          />
        );
    }
  };

  return (
    <div className="app-container">
      {serverWaking && (
        <div className="wakeup-banner" role="status" aria-live="polite">
          <span className="wakeup-pulse" />
          <div className="wakeup-text">
            <strong>Waking up server…</strong>
            <span>First request after sleep can take ~30–60s</span>
          </div>
          <div className="wakeup-shimmer" />
        </div>
      )}
      {renderPage()}
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AppContent />
      </ToastProvider>
    </ThemeProvider>
  );
}
