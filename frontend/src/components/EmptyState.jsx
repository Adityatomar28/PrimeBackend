import React from 'react';
import { ClipboardList, Plus } from 'lucide-react';

const EmptyState = ({ onCreateClick }) => {
  return (
    <div className="glass-card py-16 px-6 rounded-2xl flex flex-col justify-center items-center text-center max-w-lg mx-auto border border-white/5 shadow-2xl hover-scale">
      <div className="w-20 h-20 rounded-full bg-purple-500/10 border border-purple-500/20 flex justify-center items-center mb-6 text-purple-400 glow-animation">
        <ClipboardList className="w-10 h-10" />
      </div>
      
      <h3 className="font-outfit text-2xl font-semibold mb-2 bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent">
        No Tasks Found
      </h3>
      
      <p className="text-gray-400 text-sm max-w-sm mb-8 leading-relaxed">
        No tasks yet. Create your first task to get started. Organize, prioritize, and track your progress in real-time.
      </p>
      
      {onCreateClick && (
        <button
          onClick={onCreateClick}
          className="px-5 py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-medium rounded-xl flex items-center gap-2 shadow-lg shadow-purple-500/25 transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 active:scale-95"
        >
          <Plus className="w-4 h-4" />
          <span>Create First Task</span>
        </button>
      )}
    </div>
  );
};

export default EmptyState;
export { EmptyState };
