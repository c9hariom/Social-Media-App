import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { HelmetProvider } from 'react-helmet-async';
import { QueryClient, QueryClientProvider } from 'react-query';
import { useAuthStore } from './store/auth';
import AuthProvider from './components/auth/AuthProvider';
import LoginForm from './components/auth/LoginForm';
import RegisterForm from './components/auth/RegisterForm';
import Dashboard from './components/dashboard/Dashboard';
import PublicProfile from './components/profile/PublicProfile';
import './index.css';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

const PrivateRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated } = useAuthStore();
  return isAuthenticated ? <>{children}</> : <Navigate to="/login" replace />;
};

const PublicRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated } = useAuthStore();
  return !isAuthenticated ? <>{children}</> : <Navigate to="/" replace />;
};

const App: React.FC = () => {
  return (
    <HelmetProvider>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <Router>
            <div className="App">
              <Routes>
                {/* Home route - Dashboard with home feed */}
                <Route
                  path="/"
                  element={
                    <PrivateRoute>
                      <Dashboard activeTab="home" />
                    </PrivateRoute>
                  }
                />
                
                {/* Profile route - Dashboard with profile tab */}
                <Route
                  path="/profile"
                  element={
                    <PrivateRoute>
                      <Dashboard activeTab="profile" />
                    </PrivateRoute>
                  }
                />
                
                {/* Search route - Dashboard with search tab */}
                <Route
                  path="/search"
                  element={
                    <PrivateRoute>
                      <Dashboard activeTab="search" />
                    </PrivateRoute>
                  }
                />
                
                {/* Suggestions route - Dashboard with suggestions tab */}
                <Route
                  path="/suggestions"
                  element={
                    <PrivateRoute>
                      <Dashboard activeTab="suggestions" />
                    </PrivateRoute>
                  }
                />
                
                {/* Chat route - Dashboard with chat tab */}
                <Route
                  path="/chat"
                  element={
                    <PrivateRoute>
                      <Dashboard activeTab="chat" />
                    </PrivateRoute>
                  }
                />
                <Route
                  path="/chat/:username"
                  element={
                    <PrivateRoute>
                      <Dashboard activeTab="chat" />
                    </PrivateRoute>
                  }
                />
                
                {/* Individual post view */}
                <Route
                  path="/post/:postId"
                  element={
                    <PrivateRoute>
                      <Dashboard activeTab="post" />
                    </PrivateRoute>
                  }
                />
                
                {/* Public user profiles */}
                <Route
                  path="/user/:username"
                  element={<PublicProfile />}
                />
                
                {/* Auth routes */}
                <Route
                  path="/login"
                  element={
                    <PublicRoute>
                      <LoginForm />
                    </PublicRoute>
                  }
                />
                <Route
                  path="/register"
                  element={
                    <PublicRoute>
                      <RegisterForm />
                    </PublicRoute>
                  }
                />
                
                {/* Legacy dashboard route - redirect to home */}
                <Route path="/dashboard" element={<Navigate to="/" replace />} />
                
                {/* Catch all - redirect to home */}
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
              
              <Toaster
                position="top-right"
                toastOptions={{
                  duration: 4000,
                  style: {
                    background: '#363636',
                    color: '#fff',
                  },
                  success: {
                    duration: 3000,
                    iconTheme: {
                      primary: '#10B981',
                      secondary: '#fff',
                    },
                  },
                  error: {
                    duration: 4000,
                    iconTheme: {
                      primary: '#EF4444',
                      secondary: '#fff',
                    },
                  },
                }}
              />
            </div>
          </Router>
        </AuthProvider>
      </QueryClientProvider>
    </HelmetProvider>
  );
};

export default App;
