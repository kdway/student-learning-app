import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { 
  authAPI, 
  checkAuthStatus,  // Renamed from isAuthenticated to avoid conflict
  getCurrentUserFromStorage,
  clearAuthData 
} from './services/api';
import './App.css';
import AuthPage from './pages/AuthPage';
import DashboardRouter from './pages/DashboardRouter';
import Homepage from './pages/Homepage';

// Loading component for better UX
const LoadingScreen = () => {
  return (
    <div className="loading-screen">
      <div className="loading-content">
        <div className="loading-spinner-large"></div>
        <p>Loading your learning experience...</p>
      </div>
    </div>
  );
};

const App = () => {
  const [authStatus, setIsAuthenticated] = useState(false); // Renamed state
  const [user, setUser] = useState(null);
  const [language, setLanguage] = useState('en');
  const [isRTL, setIsRTL] = useState(false);
  const [loading, setLoading] = useState(true);

  // Check if user is logged in on app load
  useEffect(() => {
    const checkAuth = async () => {
      try {
        // Check if user has a valid token using the renamed function
        const hasValidToken = checkAuthStatus();
        
        if (hasValidToken) {
          try {
            // Verify token is still valid with backend
            const result = await authAPI.getCurrentUser();
            
            if (result.success) {
              setIsAuthenticated(true);
              setUser(result.user);
              
              // Update stored user data
              localStorage.setItem('user', JSON.stringify(result.user));
            } else {
              // Token is invalid, clear it
              clearAuthData();
              setIsAuthenticated(false);
              setUser(null);
            }
          } catch (error) {
            console.error('Auth check failed:', error);
            clearAuthData();
            setIsAuthenticated(false);
            setUser(null);
          }
        } else {
          // Try to get user from storage (for development/testing)
          const storedUser = getCurrentUserFromStorage();
          if (storedUser) {
            setIsAuthenticated(true);
            setUser(storedUser);
          }
        }
      } catch (error) {
        console.error('Error in authentication check:', error);
        setIsAuthenticated(false);
        setUser(null);
      } finally {
        // Load saved language preference
        const savedLang = localStorage.getItem('preferredLanguage');
        if (savedLang && ['en', 'ar', 'fr'].includes(savedLang)) {
          setLanguage(savedLang);
          setIsRTL(savedLang === 'ar');
        }
        
        setLoading(false);
      }
    };

    checkAuth();
  }, []);

  // Handle user login
  const handleLogin = (userData, token) => {
    setIsAuthenticated(true);
    setUser(userData);
    // Token and user are already stored by authAPI.login
  };

  // Handle user logout
  const handleLogout = async () => {
    try {
      // Call logout API
      await authAPI.logout();
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      // Clear all auth data
      setIsAuthenticated(false);
      setUser(null);
      clearAuthData();
    }
  };

  // Handle language change
  const handleLanguageChange = (lang) => {
    setLanguage(lang);
    setIsRTL(lang === 'ar');
    localStorage.setItem('preferredLanguage', lang);
    
    // Update user preference if logged in
    if (authStatus && user) {
      // Update user in state
      const updatedUser = { ...user, preferences: { ...user.preferences, language: lang } };
      setUser(updatedUser);
      
      // Update in localStorage
      localStorage.setItem('user', JSON.stringify(updatedUser));
    }
  };

  // Show loading screen while checking authentication
  if (loading) {
    return <LoadingScreen />;
  }

  return (
    <Router>
      <div className={`app ${isRTL ? 'rtl' : ''}`}>
        <Routes>
          {/* Public routes */}
          <Route 
            path="/" 
            element={
              <Homepage 
                language={language}
                onLanguageChange={handleLanguageChange}
                isAuthenticated={authStatus}
                user={user}
                onLogout={handleLogout}
              />
            } 
          />
          
          {/* Authentication route - redirect to dashboard if already authenticated */}
          <Route 
            path="/auth" 
            element={
              authStatus ? 
              <Navigate to="/dashboard" replace /> : 
              <AuthPage 
                onLogin={handleLogin}
                language={language}
                onLanguageChange={handleLanguageChange}
              />
            } 
          />
          
          {/* Protected dashboard routes */}
          <Route 
            path="/dashboard/*" 
            element={
              authStatus ? 
              <DashboardRouter 
                user={user}
                onLogout={handleLogout}
                language={language}
                onLanguageChange={handleLanguageChange}
              /> : 
              <Navigate to="/auth" replace />
            } 
          />
          
          {/* Catch-all route - redirect to home */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
    </Router>
  );
};

export default App;