import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import TaskCard from '../components/TaskCard';
import SkeletonLoader from '../components/SkeletonLoader';
import EmptyState from '../components/EmptyState';
import { toast } from 'react-hot-toast';
import { 
  LogOut, 
  ListTodo, 
  Plus, 
  Search, 
  User, 
  ShieldCheck, 
  Heart, 
  Menu, 
  X, 
  ChevronLeft, 
  ChevronRight, 
  Heading, 
  AlignLeft, 
  CheckCircle2, 
  HelpCircle,
  TrendingUp,
  Clock,
  CheckCircle,
  Loader2,
  Edit,
  Trash
} from 'lucide-react';

export const Dashboard = () => {
  const { user, logout } = useAuth();
  const isAdmin = user?.role === 'admin';

  // Sidebar responsive collapse state
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('tasks'); // 'tasks' or 'analytics'

  // Task list and loading states
  const [tasks, setTasks] = useState([]);
  const [allTasks, setAllTasks] = useState([]);
  const [stats, setStats] = useState({ total: 0, pending: 0, completed: 0 });
  const [isLoading, setIsLoading] = useState(true);
  const [isToggling, setIsToggling] = useState(false);

  // Pagination states
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [limit] = useState(6);

  // Query, search and sorting filter states
  const [searchVal, setSearchVal] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [filterOwnerId, setFilterOwnerId] = useState('');
  const [debouncedOwnerId, setDebouncedOwnerId] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterSort, setFilterSort] = useState('-createdAt');

  // Modal Dialogs state
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [taskForm, setTaskForm] = useState({ id: '', title: '', description: '', status: 'pending' });
  const [taskToDelete, setTaskToDelete] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  // System Health state
  const [isHealthModalOpen, setIsHealthModalOpen] = useState(false);
  const [healthDetails, setHealthDetails] = useState(null);
  const [isFetchingHealth, setIsFetchingHealth] = useState(false);
  const [memoryHistory, setMemoryHistory] = useState([]);

  const handleCheckHealth = async () => {
    setIsFetchingHealth(true);
    try {
      const response = await api.get('/health');
      if (response.data && response.data.success) {
        const stats = response.data.data || { status: 'UP' };
        setHealthDetails(stats);
        if (stats.memoryUsage) {
          const rssMB = stats.memoryUsage.rss / 1024 / 1024;
          const heapMB = stats.memoryUsage.heapUsed / 1024 / 1024;
          setMemoryHistory([{ rss: rssMB, heap: heapMB, time: new Date().toLocaleTimeString() }]);
        }
        setIsHealthModalOpen(true);
      }
    } catch (error) {
      console.error(error);
      toast.error('Failed to retrieve system health metrics.');
    } finally {
      setIsFetchingHealth(false);
    }
  };

  // Poll health stats for live graphs when modal is open
  useEffect(() => {
    if (!isHealthModalOpen) {
      setMemoryHistory([]);
      return;
    }

    const fetchInterval = setInterval(async () => {
      try {
        const response = await api.get('/health');
        if (response.data && response.data.success) {
          const stats = response.data.data;
          if (stats && stats.memoryUsage) {
            const rssMB = stats.memoryUsage.rss / 1024 / 1024;
            const heapMB = stats.memoryUsage.heapUsed / 1024 / 1024;
            setMemoryHistory(prev => {
              const updated = [...prev, { rss: rssMB, heap: heapMB, time: new Date().toLocaleTimeString() }];
              if (updated.length > 10) updated.shift();
              return updated;
            });
            setHealthDetails(stats);
          }
        }
      } catch (err) {
        console.error('Polling health failed', err);
      }
    }, 3000);

    return () => clearInterval(fetchInterval);
  }, [isHealthModalOpen]);

  // Debouncing logic for Search
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchVal);
      setPage(1); // Reset page on query search
    }, 400);

    return () => clearTimeout(handler);
  }, [searchVal]);

  // Debouncing logic for Owner ID (Admin filter)
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedOwnerId(filterOwnerId);
      setPage(1); // Reset page on owner filter
    }, 400);

    return () => clearTimeout(handler);
  }, [filterOwnerId]);

  // Fetch tasks and statistics
  const fetchTasks = useCallback(async () => {
    setIsLoading(true);
    try {
      // Build query string params
      const params = {
        page,
        limit,
        sort: filterSort,
      };

      if (debouncedSearch) params.search = debouncedSearch;
      if (filterStatus) params.status = filterStatus;
      
      // Admin filter support
      if (isAdmin && debouncedOwnerId) {
        params.userId = debouncedOwnerId;
      }

      const response = await api.get('/tasks', { params });
      if (response.data && response.data.success) {
        const { tasks: fetchedTasks, pagination } = response.data.data;
        setTasks(fetchedTasks);
        setTotalPages(pagination.totalPages || 1);
        
        // Calculate statistics locally from paginated payload or run separate statistics aggregator
        // In order to get overall statistics accurately, let's fetch stats
        const statsResponse = await api.get('/tasks', { params: { limit: 1000 } });
        if (statsResponse.data && statsResponse.data.success) {
          const allUserTasks = statsResponse.data.data.tasks;
          setAllTasks(allUserTasks);
          const total = allUserTasks.length;
          const completed = allUserTasks.filter(t => t.status === 'completed').length;
          const pending = total - completed;
          setStats({ total, pending, completed });
        }
      }
    } catch (error) {
      console.error(error);
      toast.error('Could not load tasks from API server.');
    } finally {
      setIsLoading(false);
    }
  }, [page, limit, filterSort, debouncedSearch, filterStatus, debouncedOwnerId, isAdmin]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  // Handle task status quick toggle
  const handleToggleStatus = async (task) => {
    setIsToggling(true);
    const newStatus = task.status === 'completed' ? 'pending' : 'completed';
    try {
      const response = await api.put(`/tasks/${task._id}`, {
        title: task.title,
        description: task.description,
        status: newStatus
      });
      if (response.data && response.data.success) {
        toast.success(`Task marked as ${newStatus}`);
        fetchTasks();
      }
    } catch (error) {
      console.error(error);
      toast.error('Failed to update task status.');
    } finally {
      setIsToggling(false);
    }
  };

  // Open task modal for creation
  const handleOpenCreateModal = () => {
    setTaskForm({ id: '', title: '', description: '', status: 'pending' });
    setIsTaskModalOpen(true);
  };

  // Open task modal for edits
  const handleOpenEditModal = (task) => {
    setTaskForm({
      id: task._id,
      title: task.title,
      description: task.description || '',
      status: task.status
    });
    setIsTaskModalOpen(true);
  };

  // Submit save task (Create or Edit)
  const handleSaveTaskSubmit = async (e) => {
    e.preventDefault();
    if (!taskForm.title.trim()) {
      toast.error('Task title is required.');
      return;
    }

    setIsSaving(true);
    try {
      if (taskForm.id) {
        // Edit flow
        const response = await api.put(`/tasks/${taskForm.id}`, {
          title: taskForm.title,
          description: taskForm.description,
          status: taskForm.status
        });
        if (response.data && response.data.success) {
          toast.success('Task updated successfully');
          setIsTaskModalOpen(false);
          fetchTasks();
        }
      } else {
        // Create flow
        const response = await api.post('/tasks', {
          title: taskForm.title,
          description: taskForm.description,
          status: taskForm.status
        });
        if (response.data && response.data.success) {
          toast.success('Task created successfully');
          setIsTaskModalOpen(false);
          fetchTasks();
        }
      }
    } catch (error) {
      console.error(error);
      toast.error(error.response?.data?.message || 'Failed to save task.');
    } finally {
      setIsSaving(false);
    }
  };

  // Open delete dialog
  const handleOpenDeleteModal = (task) => {
    setTaskToDelete(task);
    setIsDeleteModalOpen(true);
  };

  // Confirm delete operation
  const handleConfirmDelete = async () => {
    if (!taskToDelete) return;
    try {
      const response = await api.delete(`/tasks/${taskToDelete._id}`);
      if (response.data && response.data.success) {
        toast.success('Task deleted successfully');
        setIsDeleteModalOpen(false);
        setTaskToDelete(null);
        fetchTasks();
      }
    } catch (error) {
      console.error(error);
      toast.error('Failed to delete task.');
    }
  };

  const formattedDate = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric'
  });

  return (
    <div className="flex-1 flex flex-col md:flex-row relative min-h-screen">
      
      {/* MOBILE HEADER BAR */}
      <header className="md:hidden w-full px-6 py-4 bg-[#0f0c1b]/80 backdrop-blur-lg border-b border-white/5 flex items-center justify-between z-30 sticky top-0">
        <div className="flex items-center gap-2">
          <ListTodo className="w-6 h-6 text-purple-400" />
          <span className="font-outfit text-xl font-bold tracking-wider text-gray-100">PRIME</span>
        </div>
        <button
          onClick={() => setIsSidebarOpen(!isSidebarOpen)}
          className="w-10 h-10 rounded-xl bg-white/5 hover:bg-white/10 text-gray-100 flex items-center justify-center transition-all"
        >
          {isSidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </header>

      {/* DASHBOARD SIDEBAR (COLLAPSIBLE ON MOBILE) */}
      <aside 
        className={`fixed md:sticky top-0 md:top-auto left-0 h-screen md:h-auto md:min-h-screen w-72 bg-[#0d091a]/95 md:bg-transparent border-r border-white/5 md:border-r-0 px-6 py-8 flex flex-col justify-between gap-6 z-40 transition-transform duration-300 ease-in-out ${
          isSidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
      >
        <div className="flex flex-col gap-8">
          {/* Logo brand */}
          <div className="hidden md:flex items-center gap-3">
            <ListTodo className="w-7 h-7 text-purple-400 glow-animation" />
            <span className="font-outfit text-2xl font-bold tracking-wider bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent">
              PRIME
            </span>
          </div>

          {/* Profile Card */}
          <div className="glass-card p-4 rounded-2xl flex items-center gap-3 border border-white/5">
            <div className="w-11 h-11 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-400 flex items-center justify-center">
              <User className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-outfit text-sm font-semibold truncate text-gray-200">{user?.name || 'Session active'}</h3>
              <div className="flex items-center gap-1 mt-0.5">
                {isAdmin ? (
                  <>
                    <ShieldCheck className="w-3.5 h-3.5 text-purple-400" />
                    <span className="text-[10px] font-bold text-purple-400 uppercase tracking-wider">Admin</span>
                  </>
                ) : (
                  <span className="text-[10px] font-medium text-gray-500 uppercase tracking-wider">User</span>
                )}
              </div>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="flex flex-col gap-2">
            <button 
              onClick={() => { setActiveTab('tasks'); setIsSidebarOpen(false); }}
              className={`w-full px-4 py-2.5 rounded-xl text-sm font-medium flex items-center gap-3 transition-all cursor-pointer text-left ${
                activeTab === 'tasks' 
                  ? 'bg-purple-500/10 border border-purple-500/20 text-purple-300' 
                  : 'hover:bg-white/5 text-gray-400 hover:text-gray-200'
              }`}
            >
              <ListTodo className="w-4 h-4" />
              <span>Tasks</span>
            </button>

            <button 
              onClick={() => { setActiveTab('analytics'); setIsSidebarOpen(false); }}
              className={`w-full px-4 py-2.5 rounded-xl text-sm font-medium flex items-center gap-3 transition-all cursor-pointer text-left ${
                activeTab === 'analytics' 
                  ? 'bg-purple-500/10 border border-purple-500/20 text-purple-300' 
                  : 'hover:bg-white/5 text-gray-400 hover:text-gray-200'
              }`}
            >
              <TrendingUp className="w-4 h-4 text-purple-400" />
              <span>Analytics Overview</span>
            </button>
            
            <button 
              onClick={handleCheckHealth}
              disabled={isFetchingHealth}
              className="w-full px-4 py-2.5 rounded-xl hover:bg-white/5 text-gray-400 hover:text-gray-200 text-sm font-medium flex items-center gap-3 transition-all cursor-pointer disabled:opacity-50 text-left"
            >
              <Heart className="w-4 h-4 text-rose-400" />
              <span>{isFetchingHealth ? 'Checking...' : 'System Health'}</span>
            </button>
          </nav>

          {/* Stats summary */}
          <div className="glass-card p-5 rounded-2xl border border-white/5 flex flex-col gap-4">
            <h4 className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">My Stats</h4>
            <div className="flex flex-col gap-2.5 text-xs text-gray-400">
              <div className="flex justify-between items-center">
                <span className="flex items-center gap-1.5"><TrendingUp className="w-3.5 h-3.5 text-purple-400" /> Total tasks</span>
                <strong className="text-gray-200 font-semibold">{stats.total}</strong>
              </div>
              <div className="flex justify-between items-center">
                <span className="flex items-center gap-1.5"><Clock className="w-3.5 h-3.5 text-amber-400" /> Pending</span>
                <strong className="text-amber-400 font-semibold">{stats.pending}</strong>
              </div>
              <div className="flex justify-between items-center">
                <span className="flex items-center gap-1.5"><CheckCircle className="w-3.5 h-3.5 text-emerald-400" /> Completed</span>
                <strong className="text-emerald-400 font-semibold">{stats.completed}</strong>
              </div>
            </div>
          </div>
        </div>

        {/* Sign out */}
        <button
          onClick={logout}
          className="w-full py-3 bg-red-500/10 hover:bg-red-500/15 border border-red-500/20 hover:border-red-500/30 text-red-400 font-medium rounded-xl flex items-center justify-center gap-2 transition-all duration-200"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
      </aside>

      {/* BACKGROUND DISMISS SIDEBAR OVERLAY */}
      {isSidebarOpen && (
        <div 
          onClick={() => setIsSidebarOpen(false)}
          className="fixed inset-0 bg-[#000]/60 backdrop-blur-sm z-30 md:hidden"
        ></div>
      )}

      {/* DASHBOARD MAIN CONTENT */}
      <main className="flex-1 px-6 md:px-8 py-8 flex flex-col gap-6 max-w-7xl mx-auto w-full">
        {/* Top Header Card */}
        <header className="glass-card p-6 rounded-2xl border border-white/5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 shadow-lg">
          <div>
            <h2 className="font-outfit text-2xl font-bold text-gray-100">
              {activeTab === 'analytics' ? 'Workspace Intelligence' : 'Workspace Dashboard'}
            </h2>
            <p className="text-xs text-gray-500 mt-1">{formattedDate}</p>
          </div>
          {activeTab === 'tasks' && (
            <button
              onClick={handleOpenCreateModal}
              className="px-5 py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-medium rounded-xl flex items-center gap-2 shadow-lg shadow-purple-500/20 transition-all hover:-translate-y-0.5 active:translate-y-0 active:scale-95"
            >
              <Plus className="w-4 h-4" />
              <span>Add New Task</span>
            </button>
          )}
        </header>

        {activeTab === 'analytics' ? (
          <div className="flex flex-col gap-6 animate-fadeIn">
            {/* Overall Activity Grid */}
            {allTasks.length > 0 ? (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* Left: 7-Day Activity Line Chart */}
                <div className="lg:col-span-2 glass-card p-5 rounded-2xl border border-white/5 flex flex-col gap-4 shadow-md">
                  <div className="flex justify-between items-center">
                    <div>
                      <h3 className="font-outfit text-sm font-semibold text-gray-200">Overall Activity Trend</h3>
                      <p className="text-[10px] text-gray-500">Tasks created during the last 7 days</p>
                    </div>
                    <div className="px-2.5 py-1 rounded-lg bg-purple-500/10 text-purple-400 border border-purple-500/20 text-[10px] font-bold uppercase tracking-wider">
                      Weekly Volume
                    </div>
                  </div>

                  {/* Render the weekly activity chart */}
                  {(() => {
                    // Generate last 7 days keys
                    const last7Days = Array.from({ length: 7 }, (_, i) => {
                      const d = new Date();
                      d.setDate(d.getDate() - i);
                      return {
                        dayName: d.toLocaleDateString('en-US', { weekday: 'short' }),
                        dateNum: d.getDate(),
                        rawDateStr: d.toDateString(),
                        count: 0
                      };
                    }).reverse();

                    // Group user tasks by creation date
                    allTasks.forEach(task => {
                      if (!task.createdAt) return;
                      const taskDateStr = new Date(task.createdAt).toDateString();
                      const match = last7Days.find(d => d.rawDateStr === taskDateStr);
                      if (match) match.count += 1;
                    });

                    const counts = last7Days.map(d => d.count);
                    const maxCount = Math.max(...counts, 4); // Min vertical scale is 4 tasks
                    
                    const width = 500;
                    const height = 120;
                    
                    const getX = (index) => (index / 6) * width;
                    const getY = (val) => height - (val / maxCount) * (height - 30) - 15;

                    const pathString = last7Days.map((d, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getY(d.count).toFixed(1)}`).join(' ');
                    const fillAreaString = `${pathString} L ${width} ${height} L 0 ${height} Z`;

                    return (
                      <div className="flex flex-col gap-3">
                        <div className="relative h-28 w-full">
                          <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-full overflow-visible" preserveAspectRatio="none">
                            <defs>
                              <linearGradient id="activityGrad" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#c084fc" stopOpacity="0.15" />
                                <stop offset="100%" stopColor="#c084fc" stopOpacity="0.0" />
                              </linearGradient>
                            </defs>

                            {/* Grid lines */}
                            <line x1="0" y1={height/2} x2={width} y2={height/2} stroke="rgba(255,255,255,0.02)" strokeDasharray="3,3" />
                            <line x1="0" y1={height - 5} x2={width} y2={height - 5} stroke="rgba(255,255,255,0.05)" />

                            {/* Fill Area */}
                            <path d={fillAreaString} fill="url(#activityGrad)" />

                            {/* Line Stroke */}
                            <path d={pathString} fill="none" stroke="#c084fc" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />

                            {/* Data Points */}
                            {last7Days.map((day, i) => (
                              <g key={i} className="group cursor-pointer">
                                <circle 
                                  cx={getX(i)} 
                                  cy={getY(day.count)} 
                                  r="3.5" 
                                  fill="#0d091a" 
                                  stroke="#c084fc" 
                                  strokeWidth="2" 
                                  className="transition-all hover:r-5"
                                />
                                {/* Simple hover indicator showing task counts */}
                                <text 
                                  x={getX(i)} 
                                  y={getY(day.count) - 10} 
                                  textAnchor="middle" 
                                  className="text-[9px] font-mono fill-purple-300 font-bold opacity-70"
                                >
                                  {day.count > 0 ? day.count : ''}
                                </text>
                              </g>
                            ))}
                          </svg>
                        </div>
                        {/* X-axis Labels */}
                        <div className="flex justify-between px-1 text-[9px] text-gray-500 font-medium tracking-wide">
                          {last7Days.map((day, i) => (
                            <div key={i} className="flex flex-col items-center">
                              <span>{day.dayName}</span>
                              <span className="text-[8px] text-gray-600 font-mono mt-0.5">{day.dateNum}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })()}
                </div>

                {/* Right: Task Status Donut Gauge */}
                <div className="glass-card p-5 rounded-2xl border border-white/5 flex flex-col justify-between gap-4 shadow-md">
                  <div>
                    <h3 className="font-outfit text-sm font-semibold text-gray-200">Completion Velocity</h3>
                    <p className="text-[10px] text-gray-500">Percentage of tasks resolved</p>
                  </div>

                  {(() => {
                    const total = stats.total;
                    const completed = stats.completed;
                    const rate = total > 0 ? Math.round((completed / total) * 100) : 0;
                    
                    // Donut geometry calculations
                    const radius = 36;
                    const circumference = 2 * Math.PI * radius; // ~226.19
                    const strokeDashoffset = circumference - (rate / 100) * circumference;

                    return (
                      <div className="flex items-center gap-6 justify-center lg:justify-between py-2">
                        {/* SVG Gauge */}
                        <div className="relative w-24 h-24 flex items-center justify-center">
                          <svg viewBox="0 0 100 100" className="w-full h-full transform -rotate-90">
                            {/* Background track circle */}
                            <circle 
                              cx="50" 
                              cy="50" 
                              r={radius} 
                              fill="transparent" 
                              stroke="rgba(255,255,255,0.03)" 
                              strokeWidth="8" 
                            />
                            {/* Foreground active indicator circle */}
                            <circle 
                              cx="50" 
                              cy="50" 
                              r={radius} 
                              fill="transparent" 
                              stroke="url(#donutGrad)" 
                              strokeWidth="8" 
                              strokeDasharray={circumference}
                              strokeDashoffset={strokeDashoffset}
                              strokeLinecap="round"
                              className="transition-all duration-700 ease-out"
                            />
                            <defs>
                              <linearGradient id="donutGrad" x1="0" y1="0" x2="1" y2="1">
                                <stop offset="0%" stopColor="#818cf8" />
                                <stop offset="100%" stopColor="#c084fc" />
                              </linearGradient>
                            </defs>
                          </svg>
                          {/* Center label */}
                          <div className="absolute inset-0 flex flex-col items-center justify-center">
                            <span className="font-outfit text-xl font-bold text-gray-100">{rate}%</span>
                            <span className="text-[8px] text-gray-500 uppercase tracking-widest">Rate</span>
                          </div>
                        </div>

                        {/* Legend */}
                        <div className="flex flex-col gap-2.5 text-xs text-gray-400">
                          <div className="flex items-center gap-2">
                            <span className="w-2.5 h-2.5 rounded bg-purple-500/20 border border-purple-500/40 inline-block"></span>
                            <span>Completed: <strong className="text-gray-200">{completed}</strong></span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="w-2.5 h-2.5 rounded bg-indigo-500/20 border border-indigo-500/40 inline-block"></span>
                            <span>Pending: <strong className="text-gray-200">{stats.pending}</strong></span>
                          </div>
                          <div className="text-[10px] text-gray-500 italic mt-0.5">
                            Total Tasks: {total}
                          </div>
                        </div>
                      </div>
                    );
                  })()}
                </div>

              </div>
            ) : (
              <div className="glass-card p-8 rounded-2xl border border-white/5 text-center flex flex-col items-center justify-center gap-3">
                <TrendingUp className="w-10 h-10 text-gray-600 animate-pulse" />
                <h4 className="font-outfit text-gray-300 font-semibold">No Data Available</h4>
                <p className="text-xs text-gray-500 max-w-sm">Create and complete tasks to start generating historical activity graphs.</p>
              </div>
            )}

            {/* Live Server Resources Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              
              {/* Live Memory SVG Chart */}
              <div className="lg:col-span-2 glass-card p-5 rounded-2xl border border-white/5 flex flex-col gap-4 shadow-md">
                <div className="flex justify-between items-center">
                  <div>
                    <h3 className="font-outfit text-sm font-semibold text-gray-200">System Memory Timeline</h3>
                    <p className="text-[10px] text-gray-500">Live heap & RSS memory tracker</p>
                  </div>
                  <div className="flex gap-3 text-[10px]">
                    <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-purple-500"></span> RSS</span>
                    <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-indigo-500"></span> Heap</span>
                  </div>
                </div>

                {/* Memory Line Chart SVG */}
                {(() => {
                  if (memoryHistory.length < 2) {
                    return (
                      <div className="h-28 w-full flex items-center justify-center border border-white/5 rounded-xl bg-white/[0.01]">
                        <span className="text-xs text-gray-500 animate-pulse">Establishing live runtime metrics stream...</span>
                      </div>
                    );
                  }

                  const rssPoints = memoryHistory.map(d => d.rss);
                  const heapPoints = memoryHistory.map(d => d.heap);
                  const allPoints = [...rssPoints, ...heapPoints];
                  const maxVal = Math.max(...allPoints, 50) + 5;
                  const minVal = Math.max(0, Math.min(...allPoints, 10) - 5);
                  const range = maxVal - minVal || 1;

                  const width = 500;
                  const height = 120;

                  const getX = (index) => (index / (memoryHistory.length - 1)) * width;
                  const getY = (val) => height - ((val - minVal) / range) * (height - 30) - 15;

                  const rssPathString = memoryHistory.map((d, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getY(d.rss).toFixed(1)}`).join(' ');
                  const heapPathString = memoryHistory.map((d, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getY(d.heap).toFixed(1)}`).join(' ');

                  const rssAreaString = `${rssPathString} L ${width} ${height} L 0 ${height} Z`;
                  const heapAreaString = `${heapPathString} L ${width} ${height} L 0 ${height} Z`;

                  return (
                    <div className="flex flex-col gap-3">
                      <div className="relative h-28 w-full">
                        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-full overflow-visible" preserveAspectRatio="none">
                          <defs>
                            <linearGradient id="rssGrad" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="0%" stopColor="#a855f7" stopOpacity="0.15" />
                              <stop offset="100%" stopColor="#a855f7" stopOpacity="0.0" />
                            </linearGradient>
                            <linearGradient id="heapGrad" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="0%" stopColor="#6366f1" stopOpacity="0.15" />
                              <stop offset="100%" stopColor="#6366f1" stopOpacity="0.0" />
                            </linearGradient>
                          </defs>
                          
                          <line x1="0" y1={height/2} x2={width} y2={height/2} stroke="rgba(255,255,255,0.02)" strokeDasharray="3,3" />
                          <line x1="0" y1={height - 5} x2={width} y2={height - 5} stroke="rgba(255,255,255,0.05)" />

                          <path d={rssAreaString} fill="url(#rssGrad)" />
                          <path d={heapAreaString} fill="url(#heapGrad)" />

                          <path d={rssPathString} fill="none" stroke="#c084fc" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                          <path d={heapPathString} fill="none" stroke="#818cf8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />

                          {memoryHistory.length > 0 && (
                            <>
                              <circle cx={getX(memoryHistory.length - 1)} cy={getY(rssPoints[rssPoints.length - 1])} r="3" fill="#c084fc" />
                              <circle cx={getX(memoryHistory.length - 1)} cy={getY(heapPoints[heapPoints.length - 1])} r="3" fill="#818cf8" />
                            </>
                          )}
                        </svg>
                      </div>
                      <div className="flex justify-between text-[8px] text-gray-600 font-mono mt-1">
                        <span>{memoryHistory[0]?.time}</span>
                        <span>Live stream (3s polling interval)</span>
                        <span>{memoryHistory[memoryHistory.length - 1]?.time}</span>
                      </div>
                    </div>
                  );
                })()}
              </div>

              {/* Server Stats Card */}
              <div className="glass-card p-5 rounded-2xl border border-white/5 flex flex-col justify-between gap-4 shadow-md">
                <div>
                  <h3 className="font-outfit text-sm font-semibold text-gray-200">Runtime Context</h3>
                  <p className="text-[10px] text-gray-500">Current Node application environments</p>
                </div>
                {healthDetails ? (
                  <div className="flex flex-col gap-3 text-xs text-gray-300">
                    <div className="flex justify-between items-center py-1 border-b border-white/5">
                      <span className="text-gray-500">Status</span>
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-400">ONLINE</span>
                    </div>
                    <div className="flex justify-between items-center py-1 border-b border-white/5">
                      <span className="text-gray-500">Node Env</span>
                      <span className="font-mono text-purple-400 font-bold capitalize">{healthDetails.env || 'development'}</span>
                    </div>
                    <div className="flex justify-between items-center py-1 border-b border-white/5">
                      <span className="text-gray-500">Database</span>
                      <span className="font-semibold text-emerald-400">Connected</span>
                    </div>
                    <div className="flex justify-between items-center py-1">
                      <span className="text-gray-500">Uptime</span>
                      <span className="font-mono text-gray-200 font-semibold">
                        {healthDetails.uptime 
                          ? `${Math.floor(healthDetails.uptime / 3600)}h ${Math.floor((healthDetails.uptime % 3600) / 60)}m ${Math.floor(healthDetails.uptime % 60)}s` 
                          : 'N/A'}
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-center h-28">
                    <span className="text-xs text-gray-500 animate-pulse">Establishing runtime feed...</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* Filters Toolbar */}
            <div className="glass-card p-4 rounded-2xl border border-white/5 flex flex-col lg:flex-row gap-4 items-stretch lg:items-center justify-between shadow-md">
              {/* Search box input */}
              <div className="relative flex-1">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                <input
                  type="text"
                  value={searchVal}
                  onChange={(e) => setSearchVal(e.target.value)}
                  placeholder="Search tasks by title or desc..."
                  className="w-full pl-11 pr-4 py-2.5 bg-white/[0.02] border border-white/5 rounded-xl text-sm text-gray-200 placeholder-gray-600 focus:outline-none focus:border-purple-500/40 focus:ring-1 focus:ring-purple-500/25 transition-all"
                />
              </div>

              {/* Action filters */}
              <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-gray-400">
                {/* Admin Filter by User ID */}
                {isAdmin && (
                  <div className="flex items-center gap-2 flex-1 sm:flex-initial">
                    <label className="uppercase tracking-wider">Owner:</label>
                    <input
                      type="text"
                      value={filterOwnerId}
                      onChange={(e) => setFilterOwnerId(e.target.value)}
                      placeholder="Filter by User ID"
                      className="w-full sm:w-40 px-3 py-2 bg-white/[0.02] border border-white/5 rounded-lg text-xs text-gray-200 placeholder-gray-600 focus:outline-none focus:border-purple-500/40"
                    />
                  </div>
                )}

                {/* Status Filter */}
                <div className="flex items-center gap-2 flex-1 sm:flex-initial">
                  <label className="uppercase tracking-wider">Status:</label>
                  <select
                    value={filterStatus}
                    onChange={(e) => { setFilterStatus(e.target.value); setPage(1); }}
                    className="px-3 py-2 bg-[#0d091a] border border-white/5 rounded-lg text-xs text-gray-300 focus:outline-none focus:border-purple-500/40 cursor-pointer"
                  >
                    <option value="">All Statuses</option>
                    <option value="pending">Pending</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>

                {/* Sort Filter */}
                <div className="flex items-center gap-2 flex-1 sm:flex-initial">
                  <label className="uppercase tracking-wider">Sort:</label>
                  <select
                    value={filterSort}
                    onChange={(e) => { setFilterSort(e.target.value); setPage(1); }}
                    className="px-3 py-2 bg-[#0d091a] border border-white/5 rounded-lg text-xs text-gray-300 focus:outline-none focus:border-purple-500/40 cursor-pointer"
                  >
                    <option value="-createdAt">Newest First</option>
                    <option value="createdAt">Oldest First</option>
                    <option value="title">Alphabetical (A-Z)</option>
                  </select>
                </div>
              </div>
            </div>

            {/* TASKS LIST GRID */}
            {isLoading ? (
              <div className="flex-1 flex flex-col items-center justify-center min-h-[300px] gap-3">
                <Loader2 className="w-8 h-8 text-purple-500 animate-spin" />
                <span className="text-xs text-gray-500 animate-pulse">Syncing tasks database...</span>
              </div>
            ) : tasks.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center min-h-[300px] border border-white/5 border-dashed rounded-3xl bg-white/[0.01] p-8 text-center gap-4">
                <div className="w-16 h-16 rounded-2xl bg-white/[0.02] border border-white/5 flex items-center justify-center text-gray-600">
                  <ListTodo className="w-8 h-8" />
                </div>
                <div>
                  <h3 className="font-outfit text-base font-semibold text-gray-300">No tasks found</h3>
                  <p className="text-xs text-gray-500 max-w-xs mt-1 mx-auto">
                    Try adjusting your search criteria, clearing active filters, or add a brand new workspace item.
                  </p>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {tasks.map((task) => (
                  <div
                    key={task._id}
                    className="glass-card hover-glow p-5 rounded-2xl border border-white/5 hover:border-purple-500/20 flex flex-col justify-between gap-5 relative transition-all duration-300 shadow-md group"
                  >
                    {/* Corner Status Badge */}
                    <div className="absolute top-4 right-4 flex items-center gap-1.5">
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                        task.status === 'completed'
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                          : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                      }`}>
                        {task.status}
                      </span>
                    </div>

                    <div className="flex flex-col gap-2.5">
                      {/* Admin Task Owner Label */}
                      {isAdmin && task.user && (
                        <span className="text-[9px] font-mono font-bold text-purple-400 uppercase tracking-widest flex items-center gap-1">
                          <User className="w-3 h-3" />
                          Owner: {task.user.name || task.user._id || 'Unknown'}
                        </span>
                      )}
                      
                      <h4 className="font-outfit text-base font-bold text-gray-100 group-hover:text-purple-300 transition-colors duration-200">
                        {task.title}
                      </h4>
                      
                      <p className="text-xs text-gray-400 line-clamp-3 leading-relaxed">
                        {task.description || 'No additional details provided.'}
                      </p>
                    </div>

                    <div className="flex items-center justify-between pt-3 border-t border-white/5 text-[10px] text-gray-500 font-mono">
                      <span>Created {new Date(task.createdAt).toLocaleDateString()}</span>
                      
                      <div className="flex items-center gap-2">
                        {/* Status Toggle Button */}
                        <button
                          onClick={() => handleToggleStatus(task)}
                          disabled={isToggling}
                          className={`w-7 h-7 rounded-lg flex items-center justify-center border transition-all ${
                            task.status === 'completed'
                              ? 'bg-emerald-500/10 hover:bg-emerald-500/15 border-emerald-500/20 text-emerald-400'
                              : 'bg-white/5 hover:bg-white/10 border-white/10 text-gray-400 hover:text-gray-200'
                          }`}
                          title={task.status === 'completed' ? 'Mark Pending' : 'Mark Completed'}
                        >
                          {task.status === 'completed' ? <CheckCircle className="w-3.5 h-3.5" /> : <Clock className="w-3.5 h-3.5" />}
                        </button>

                        {/* Edit Button */}
                        <button
                          onClick={() => handleOpenEditModal(task)}
                          className="w-7 h-7 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-gray-400 hover:text-gray-200 flex items-center justify-center transition-all"
                          title="Edit Task"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </button>

                        {/* Delete Button */}
                        <button
                          onClick={() => handleOpenDeleteModal(task)}
                          className="w-7 h-7 rounded-lg bg-red-500/10 hover:bg-red-500/15 border border-red-500/20 hover:border-red-500/30 text-red-400 flex items-center justify-center transition-all"
                          title="Delete Task"
                        >
                          <Trash className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* PAGINATION CONTROLS */}
            {!isLoading && totalPages > 1 && (
              <div className="flex items-center justify-between pt-4 border-t border-white/5">
                <button
                  onClick={() => setPage(p => Math.max(p - 1, 1))}
                  disabled={page === 1}
                  className="px-4 py-2 bg-white/5 hover:bg-white/10 disabled:opacity-30 disabled:pointer-events-none text-gray-200 text-xs font-semibold rounded-xl flex items-center gap-1.5 transition-all"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>Previous</span>
                </button>

                <span className="text-xs text-gray-400 font-medium">
                  Page <strong className="text-gray-200">{page}</strong> of <strong className="text-gray-200">{totalPages}</strong>
                </span>

                <button
                  onClick={() => setPage(p => Math.min(p + 1, totalPages))}
                  disabled={page === totalPages}
                  className="px-4 py-2 bg-white/5 hover:bg-white/10 disabled:opacity-30 disabled:pointer-events-none text-gray-200 text-xs font-semibold rounded-xl flex items-center gap-1.5 transition-all"
                >
                  <span>Next</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </>
        )}
      </main>

      {/* CREATE & EDIT MODAL OVERLAY */}
      {isTaskModalOpen && (
        <div className="fixed inset-0 bg-[#000]/60 backdrop-blur-md flex items-center justify-center p-6 z-50">
          <div className="glass-card glass-dialog w-full max-w-lg p-6 rounded-3xl border border-white/10 relative shadow-2xl flex flex-col gap-6 animate-scaleUp">
            <div className="flex justify-between items-center pb-2 border-b border-white/5">
              <h3 id="modal-title" className="font-outfit text-lg font-semibold tracking-wide text-gray-100">
                {taskForm.id ? 'Edit Task Details' : 'Create New Task'}
              </h3>
              <button 
                onClick={() => setIsTaskModalOpen(false)}
                className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/10 text-gray-400 hover:text-gray-200 flex items-center justify-center transition-all"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveTaskSubmit} className="flex flex-col gap-4">
              {/* Task Title */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-gray-400 tracking-wider uppercase">Task Title</label>
                <div className="relative">
                  <Heading className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                  <input
                    type="text"
                    value={taskForm.title}
                    onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
                    required
                    placeholder="E.g., Review PR #204"
                    className="w-full pl-11 pr-4 py-2.5 bg-white/[0.02] border border-white/10 rounded-xl text-sm text-gray-200 focus:outline-none focus:border-purple-500/40 focus:ring-1 focus:ring-purple-500/25 placeholder-gray-650"
                  />
                </div>
              </div>

              {/* Description */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-gray-400 tracking-wider uppercase">Description</label>
                <div className="relative">
                  <textarea
                    value={taskForm.description}
                    onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })}
                    placeholder="Provide detailed steps or goals..."
                    rows={4}
                    className="w-full p-4 bg-white/[0.02] border border-white/10 rounded-xl text-sm text-gray-200 focus:outline-none focus:border-purple-500/40 focus:ring-1 focus:ring-purple-500/25 placeholder-gray-650 resize-none"
                  />
                </div>
              </div>

              {/* Status */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-gray-400 tracking-wider uppercase">Status</label>
                <div className="relative">
                  <CheckCircle2 className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                  <select
                    value={taskForm.status}
                    onChange={(e) => setTaskForm({ ...taskForm, status: e.target.value })}
                    className="w-full pl-11 pr-4 py-2.5 bg-[#0f0c1b] border border-white/10 rounded-xl text-sm text-gray-200 focus:outline-none focus:border-purple-500/40 cursor-pointer"
                  >
                    <option value="pending">Pending</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>
              </div>

              {/* Actions panel */}
              <div className="flex justify-end gap-3 mt-4 pt-3 border-t border-white/5">
                <button
                  type="button"
                  onClick={() => setIsTaskModalOpen(false)}
                  className="px-4 py-2.5 bg-white/5 hover:bg-white/10 text-gray-300 text-sm font-semibold rounded-xl transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-5 py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-sm font-semibold rounded-xl shadow-lg shadow-purple-500/20 transition-all"
                >
                  {isSaving ? 'Saving...' : 'Save Task'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION DIALOG */}
      {isDeleteModalOpen && (
        <div className="fixed inset-0 bg-[#000]/60 backdrop-blur-md flex items-center justify-center p-6 z-50">
          <div className="glass-card glass-dialog w-full max-w-md p-6 rounded-3xl border border-white/10 relative shadow-2xl flex flex-col gap-6 animate-scaleUp">
            <div className="flex justify-between items-center pb-2 border-b border-white/5">
              <h3 id="confirm-title" className="font-outfit text-lg font-semibold tracking-wide text-gray-100">
                Delete Task
              </h3>
              <button 
                onClick={() => setIsDeleteModalOpen(false)}
                className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/10 text-gray-400 hover:text-gray-200 flex items-center justify-center transition-all"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <p className="text-sm text-gray-400 leading-relaxed">
                Are you sure you want to permanently delete <strong className="text-gray-200">"{taskToDelete?.title}"</strong>? This action cannot be undone.
              </p>
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t border-white/5">
              <button
                type="button"
                onClick={() => setIsDeleteModalOpen(false)}
                className="px-4 py-2.5 bg-white/5 hover:bg-white/10 text-gray-300 text-sm font-semibold rounded-xl transition-all"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-5 py-2.5 bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white text-sm font-semibold rounded-xl shadow-lg shadow-red-500/20 transition-all"
              >
                Yes, Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* HEALTH STATUS MODAL */}
      {isHealthModalOpen && healthDetails && (
        <div className="fixed inset-0 bg-[#000]/60 backdrop-blur-md flex items-center justify-center p-6 z-50">
          <div className="glass-card glass-dialog w-full max-w-md p-6 rounded-3xl border border-white/10 relative shadow-2xl flex flex-col gap-6 animate-scaleUp">
            <div className="flex justify-between items-center pb-2 border-b border-white/5">
              <div className="flex items-center gap-2">
                <div className="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-ping"></div>
                <h3 className="font-outfit text-lg font-semibold tracking-wide text-gray-100">
                  System Health Metrics
                </h3>
              </div>
              <button 
                onClick={() => setIsHealthModalOpen(false)}
                className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/10 text-gray-400 hover:text-gray-200 flex items-center justify-center transition-all"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-col gap-4 text-sm text-gray-300">
              <div className="flex justify-between items-center p-3 bg-white/[0.02] border border-white/5 rounded-xl">
                <span className="text-gray-500 font-medium">Core Status:</span>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 uppercase tracking-wider">
                  {healthDetails.status || 'ONLINE'}
                </span>
              </div>

              <div className="flex justify-between items-center p-3 bg-white/[0.02] border border-white/5 rounded-xl">
                <span className="text-gray-500 font-medium">Uptime:</span>
                <span className="text-gray-200 font-mono font-semibold">
                  {healthDetails.uptime 
                    ? `${Math.floor(healthDetails.uptime / 3600)}h ${Math.floor((healthDetails.uptime % 3600) / 60)}m ${Math.floor(healthDetails.uptime % 60)}s` 
                    : 'N/A'}
                </span>
              </div>

              {/* Render memory analytics SVG chart */}
              {(() => {
                if (memoryHistory.length < 2) {
                  return (
                    <div className="h-28 w-full flex items-center justify-center border border-white/5 rounded-xl bg-white/[0.01]">
                      <span className="text-xs text-gray-500 animate-pulse">Calibrating live memory analytics...</span>
                    </div>
                  );
                }

                const rssPoints = memoryHistory.map(d => d.rss);
                const heapPoints = memoryHistory.map(d => d.heap);
                const allPoints = [...rssPoints, ...heapPoints];
                const maxVal = Math.max(...allPoints, 50) + 5;
                const minVal = Math.max(0, Math.min(...allPoints, 10) - 5);
                const range = maxVal - minVal || 1;

                const width = 360;
                const height = 90;

                const getX = (index) => (index / (memoryHistory.length - 1)) * width;
                const getY = (val) => height - ((val - minVal) / range) * (height - 20) - 10;

                const rssPathString = memoryHistory.map((d, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getY(d.rss).toFixed(1)}`).join(' ');
                const heapPathString = memoryHistory.map((d, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getY(d.heap).toFixed(1)}`).join(' ');

                const rssAreaString = `${rssPathString} L ${width} ${height} L 0 ${height} Z`;
                const heapAreaString = `${heapPathString} L ${width} ${height} L 0 ${height} Z`;

                return (
                  <div className="flex flex-col gap-2 p-3 bg-white/[0.02] border border-white/5 rounded-xl">
                    <div className="flex justify-between items-center text-[10px]">
                      <span className="text-gray-500 font-medium">Memory Live Chart (MB)</span>
                      <div className="flex gap-2">
                        <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-purple-500"></span> RSS</span>
                        <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-indigo-500"></span> Heap</span>
                      </div>
                    </div>
                    <div className="relative mt-1 h-24 w-full">
                      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-full overflow-visible">
                        <defs>
                          <linearGradient id="rssGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#a855f7" stopOpacity="0.2" />
                            <stop offset="100%" stopColor="#a855f7" stopOpacity="0.0" />
                          </linearGradient>
                          <linearGradient id="heapGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#6366f1" stopOpacity="0.2" />
                            <stop offset="100%" stopColor="#6366f1" stopOpacity="0.0" />
                          </linearGradient>
                        </defs>
                        
                        <line x1="0" y1={height/2} x2={width} y2={height/2} stroke="rgba(255,255,255,0.03)" strokeDasharray="2,2" />
                        <line x1="0" y1={height} x2={width} y2={height} stroke="rgba(255,255,255,0.06)" />

                        <path d={rssAreaString} fill="url(#rssGrad)" />
                        <path d={heapAreaString} fill="url(#heapGrad)" />

                        <path d={rssPathString} fill="none" stroke="#c084fc" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                        <path d={heapPathString} fill="none" stroke="#818cf8" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />

                        {memoryHistory.length > 0 && (
                          <>
                            <circle cx={getX(memoryHistory.length - 1)} cy={getY(rssPoints[rssPoints.length - 1])} r="2.5" fill="#c084fc" />
                            <circle cx={getX(memoryHistory.length - 1)} cy={getY(heapPoints[heapPoints.length - 1])} r="2.5" fill="#818cf8" />
                          </>
                        )}
                      </svg>
                    </div>
                    <div className="flex justify-between text-[8px] text-gray-600 font-mono mt-1">
                      <span>{memoryHistory[0]?.time}</span>
                      <span>Live stream (3s interval)</span>
                      <span>{memoryHistory[memoryHistory.length - 1]?.time}</span>
                    </div>
                  </div>
                );
              })()}

              {healthDetails.memoryUsage && (
                <div className="flex flex-col gap-2 p-3 bg-white/[0.02] border border-white/5 rounded-xl">
                  <span className="text-gray-500 font-medium">Memory Allocation Details:</span>
                  <div className="flex justify-between items-center text-xs mt-1">
                    <span className="text-gray-400">Resident Set Size:</span>
                    <strong className="text-gray-200 font-mono">
                      {(healthDetails.memoryUsage.rss / 1024 / 1024).toFixed(2)} MB
                    </strong>
                  </div>
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-gray-400">Heap Utilized:</span>
                    <strong className="text-gray-200 font-mono">
                      {(healthDetails.memoryUsage.heapUsed / 1024 / 1024).toFixed(2)} MB
                    </strong>
                  </div>
                </div>
              )}

              <div className="flex justify-between items-center p-3 bg-white/[0.02] border border-white/5 rounded-xl">
                <span className="text-gray-500 font-medium">Node Environment:</span>
                <span className="text-purple-400 font-mono font-bold capitalize">
                  {healthDetails.env || 'development'}
                </span>
              </div>
              
              <div className="flex justify-between items-center p-3 bg-white/[0.02] border border-white/5 rounded-xl">
                <span className="text-gray-500 font-medium">Database:</span>
                <span className="text-emerald-400 font-semibold flex items-center gap-1.5">
                  <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full"></div>
                  MongoDB Connected
                </span>
              </div>
            </div>

            <div className="flex justify-end pt-3 border-t border-white/5">
              <button
                type="button"
                onClick={() => setIsHealthModalOpen(false)}
                className="w-full py-2.5 bg-white/5 hover:bg-white/10 text-gray-300 text-sm font-semibold rounded-xl transition-all"
              >
                Close Metrics
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
