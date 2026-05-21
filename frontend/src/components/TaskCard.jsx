import React from 'react';
import { Calendar, Edit, Trash2, CheckCircle2, Circle, AlertCircle } from 'lucide-react';

const TaskCard = ({ task, onToggleStatus, onEdit, onDelete, isToggling }) => {
  const formattedDate = new Date(task.createdAt).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });

  const isCompleted = task.status === 'completed';

  return (
    <div className="glass-card p-6 rounded-2xl flex flex-col justify-between gap-4 border border-white/5 bg-white/[0.01] hover-scale relative overflow-hidden group">
      {/* Decorative top stripe */}
      <div 
        className={`absolute top-0 left-0 w-full h-[3px] transition-all duration-300 ${
          isCompleted 
            ? 'bg-gradient-to-r from-emerald-500/80 to-teal-500/80' 
            : 'bg-gradient-to-r from-amber-500/80 to-purple-500/80'
        }`}
      ></div>

      <div className="flex flex-col gap-3">
        {/* Title and Badges */}
        <div className="flex justify-between items-start gap-4">
          <h4 className={`font-outfit text-lg font-semibold tracking-wide transition-all duration-200 ${
            isCompleted ? 'text-gray-500 line-through' : 'text-gray-100'
          }`}>
            {task.title}
          </h4>
          
          <span className={`text-[11px] font-semibold tracking-wider uppercase px-2.5 py-0.5 rounded-full border ${
            isCompleted 
              ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' 
              : 'bg-amber-500/10 text-amber-400 border-amber-500/20'
          }`}>
            {task.status}
          </span>
        </div>

        {/* Task description */}
        <p className={`text-sm leading-relaxed min-h-[44px] transition-all duration-200 ${
          isCompleted ? 'text-gray-600' : 'text-gray-400'
        }`}>
          {task.description || <span className="italic text-gray-600">No description provided</span>}
        </p>
      </div>

      {/* Divider */}
      <div className="border-t border-white/5 my-1"></div>

      {/* Task Footer containing date and actions */}
      <div className="flex justify-between items-center text-xs">
        {/* Created date */}
        <div className="flex items-center gap-1.5 text-gray-500">
          <Calendar className="w-3.5 h-3.5" />
          <span>{formattedDate}</span>
        </div>

        {/* Action Toolbar */}
        <div className="flex items-center gap-2">
          {/* Toggle status action */}
          <button
            onClick={() => onToggleStatus(task)}
            disabled={isToggling}
            className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all duration-200 ${
              isCompleted 
                ? 'bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20' 
                : 'bg-white/5 text-gray-400 hover:bg-purple-500/10 hover:text-purple-400'
            }`}
            title={isCompleted ? "Mark as Pending" : "Mark as Completed"}
          >
            {isCompleted ? <CheckCircle2 className="w-4 h-4" /> : <Circle className="w-4 h-4" />}
          </button>

          {/* Edit button */}
          <button
            onClick={() => onEdit(task)}
            className="w-8 h-8 rounded-lg bg-white/5 text-gray-400 hover:bg-blue-500/10 hover:text-blue-400 flex items-center justify-center transition-all duration-200"
            title="Edit Task"
          >
            <Edit className="w-4 h-4" />
          </button>

          {/* Delete button */}
          <button
            onClick={() => onDelete(task)}
            className="w-8 h-8 rounded-lg bg-white/5 text-gray-400 hover:bg-rose-500/10 hover:text-rose-400 flex items-center justify-center transition-all duration-200"
            title="Delete Task"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default TaskCard;
export { TaskCard };
