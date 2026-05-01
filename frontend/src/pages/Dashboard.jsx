import React, { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import API from '../services/api';
import { Link } from 'react-router-dom';
import { FolderPlus, Calendar, CheckCircle2, Clock, AlertCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { format, isBefore, startOfDay } from 'date-fns';

const Dashboard = () => {
  const { user } = useContext(AuthContext);
  const [projects, setProjects] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    try {
      const [projectsRes, tasksRes] = await Promise.all([
        API.get('/projects'),
        API.get('/tasks')
      ]);
      setProjects(projectsRes.data);
      setTasks(tasksRes.data);
    } catch (error) {
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const createProject = async () => {
    const name = prompt('Enter project name:');
    if (!name) return;
    try {
      await API.post('/projects', { name });
      toast.success('Project created');
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to create project');
    }
  };

  if (loading) return <div className="p-8 text-center text-slate-500">Loading dashboard...</div>;

  const completedTasks = tasks.filter(t => t.status === 'Done');
  const pendingTasks = tasks.filter(t => t.status !== 'Done');
  const today = startOfDay(new Date());
  const overdueTasks = pendingTasks.filter(t => t.dueDate && isBefore(startOfDay(new Date(t.dueDate)), today));

  const stats = [
    { name: 'Total Tasks', value: tasks.length, icon: Calendar, color: 'text-blue-600', bg: 'bg-blue-100' },
    { name: 'Completed', value: completedTasks.length, icon: CheckCircle2, color: 'text-green-600', bg: 'bg-green-100' },
    { name: 'Pending', value: pendingTasks.length, icon: Clock, color: 'text-yellow-600', bg: 'bg-yellow-100' },
    { name: 'Overdue', value: overdueTasks.length, icon: AlertCircle, color: 'text-red-600', bg: 'bg-red-100' },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900">Welcome back, {user.name}!</h1>
        <p className="text-slate-500 mt-1">Here's an overview of your team's progress.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {stats.map((stat) => (
          <div key={stat.name} className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 flex items-center">
            <div className={`p-3 rounded-lg ${stat.bg} ${stat.color} mr-4`}>
              <stat.icon className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-500">{stat.name}</p>
              <p className="text-2xl font-bold text-slate-900">{stat.value}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-slate-900">Your Projects</h2>
        {user.role === 'Admin' && (
          <button
            onClick={createProject}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors"
          >
            <FolderPlus className="w-4 h-4" />
            New Project
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {projects.map((project) => (
          <Link
            key={project._id}
            to={`/project/${project._id}`}
            className="block bg-white rounded-xl shadow-sm border border-slate-200 hover:shadow-md transition-shadow p-6"
          >
            <h3 className="text-lg font-semibold text-slate-900 mb-2">{project.name}</h3>
            <p className="text-sm text-slate-500 line-clamp-2 mb-4">
              {project.description || 'No description provided.'}
            </p>
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>{project.members.length} member(s)</span>
              <span>{format(new Date(project.createdAt), 'MMM d, yyyy')}</span>
            </div>
          </Link>
        ))}
        {projects.length === 0 && (
          <div className="col-span-full text-center py-12 bg-white rounded-xl border border-dashed border-slate-300">
            <FolderPlus className="mx-auto h-12 w-12 text-slate-400" />
            <h3 className="mt-2 text-sm font-semibold text-slate-900">No projects</h3>
            <p className="mt-1 text-sm text-slate-500">Get started by creating a new project.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
