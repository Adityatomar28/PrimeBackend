import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const ProtectedRoute = ({ children }) => {
  const { token, loading } = useAuth();

  if (loading) {
    return (
      <div class="fixed inset-0 bg-[#0b0816]/90 backdrop-blur-md flex flex-col justify-center items-center z-50">
        <div class="w-12 h-12 border-4 border-purple-500 border-t-transparent rounded-full animate-spin"></div>
        <p class="mt-4 text-purple-300 font-outfit text-lg tracking-wider animate-pulse">Initializing PRIME...</p>
      </div>
    );
  }

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  return children;
};

export default ProtectedRoute;
export { ProtectedRoute };
