import React, { useState, useEffect, useContext } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import API from '../services/api';
import { AuthContext } from '../context/AuthContext';
import { DragDropContext, Droppable, Draggable } from 'react-beautiful-dnd';
import toast from 'react-hot-toast';
import { Plus, Calendar, Clock, User, Trash2 } from 'lucide-react';
import { format, isBefore, startOfDay } from 'date-fns';

const ProjectBoard = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);
  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [newTask, setNewTask] = useState({ title: '', description: '', assignedTo: '', dueDate: '' });

  const fetchProjectData = async () => {
    try {
      const [projectRes, tasksRes, usersRes] = await Promise.all([
        API.get(`/projects/${id}`),
        API.get(`/tasks?projectId=${id}`),
        API.get('/auth/users')
      ]);
      setProject(projectRes.data);
      setTasks(tasksRes.data);
      setUsers(usersRes.data);
    } catch (error) {
      toast.error('Failed to load project details');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjectData();
  }, [id]);

  const onDragEnd = async (result) => {
    if (!result.destination) return;

    const { source, destination, draggableId } = result;
    if (source.droppableId === destination.droppableId) return; // Didn't change column

    const updatedTask = tasks.find(t => t._id === draggableId);
    const newStatus = destination.droppableId;

    // Optimistic UI update
    const newTasks = tasks.map(t => {
      if (t._id === draggableId) {
        return { ...t, status: newStatus };
      }
      return t;
    });
    setTasks(newTasks);

    try {
      await API.put(`/tasks/${draggableId}`, { status: newStatus });
      toast.success('Task updated');
    } catch (error) {
      toast.error('Failed to update task');
      fetchProjectData(); // Revert
    }
  };

  const handleCreateTask = async (e) => {
    e.preventDefault();
    if (!newTask.title) return;
    
    try {
      const payload = { 
        title: newTask.title, 
        projectId: id, 
        status: 'Todo',
        ...(newTask.description && { description: newTask.description }),
        ...(newTask.assignedTo && { assignedTo: newTask.assignedTo }),
        ...(newTask.dueDate && { dueDate: newTask.dueDate })
      };
      
      await API.post('/tasks', payload);
      toast.success('Task created');
      setShowTaskModal(false);
      setNewTask({ title: '', description: '', assignedTo: '', dueDate: '' });
      fetchProjectData();
    } catch (error) {
      toast.error('Failed to create task');
    }
  };

  const handleDeleteTask = async (taskId) => {
    if (window.confirm('Are you sure you want to delete this task?')) {
      try {
        await API.delete(`/tasks/${taskId}`);
        setTasks(tasks.filter(t => t._id !== taskId));
        toast.success('Task deleted successfully');
      } catch (error) {
        toast.error(error.response?.data?.message || 'Failed to delete task');
      }
    }
  };

  const addMember = async () => {
    const email = prompt('Enter member email to add:');
    if (!email) return;
    const memberToAdd = users.find(u => u.email === email);
    if (!memberToAdd) {
      toast.error('User not found');
      return;
    }
    const newMembers = [...project.members.map(m => m._id), memberToAdd._id];
    try {
      await API.put(`/projects/${id}`, { members: newMembers });
      toast.success('Member added');
      fetchProjectData();
    } catch (error) {
      toast.error('Failed to add member');
    }
  };

  const handleDeleteProject = async () => {
    if (window.confirm('Are you sure you want to delete this ENTIRE project? This action cannot be undone and will delete all associated tasks.')) {
      try {
        await API.delete(`/projects/${id}`);
        toast.success('Project deleted successfully');
        navigate('/');
      } catch (error) {
        toast.error(error.response?.data?.message || 'Failed to delete project');
      }
    }
  };

  if (loading) return <div className="p-8 text-center">Loading board...</div>;
  if (!project) return <div className="p-8 text-center text-red-500">Project not found</div>;

  const columns = ['Todo', 'In Progress', 'Done'];
  const today = startOfDay(new Date());

  return (
    <div className="h-[calc(100vh-4rem)] flex flex-col bg-slate-50">
      <div className="bg-white border-b border-slate-200 px-8 py-4 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{project.name}</h1>
          <div className="flex items-center gap-2 mt-2 text-sm text-slate-500">
            <span className="flex items-center gap-1"><User className="w-4 h-4" /> {project.members.length} members</span>
          </div>
        </div>
        <div className="flex gap-3">
          {user.role === 'Admin' && (
            <>
              <button onClick={handleDeleteProject} className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-red-600 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 transition-colors">
                <Trash2 className="w-4 h-4" /> Delete Project
              </button>
              <button onClick={addMember} className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50">
                Add Member
              </button>
              <button onClick={() => setShowTaskModal(true)} className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700">
                <Plus className="w-4 h-4" /> New Task
              </button>
            </>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-x-auto p-8">
        <DragDropContext onDragEnd={onDragEnd}>
          <div className="flex gap-6 h-full items-start">
            {columns.map(status => (
              <div key={status} className="w-80 flex-shrink-0 bg-slate-100 rounded-xl flex flex-col max-h-full">
                <div className="p-4 flex items-center justify-between border-b border-slate-200">
                  <h3 className="font-semibold text-slate-700">{status}</h3>
                  <span className="bg-slate-200 text-slate-600 text-xs font-medium px-2 py-1 rounded-full">
                    {tasks.filter(t => t.status === status).length}
                  </span>
                </div>
                <Droppable droppableId={status}>
                  {(provided) => (
                    <div
                      {...provided.droppableProps}
                      ref={provided.innerRef}
                      className="flex-1 overflow-y-auto p-3 space-y-3 min-h-[150px]"
                    >
                      {tasks.filter(t => t.status === status).map((task, index) => {
                        const isOverdue = task.dueDate && status !== 'Done' && isBefore(startOfDay(new Date(task.dueDate)), today);
                        return (
                          <Draggable key={task._id} draggableId={task._id} index={index}>
                            {(provided, snapshot) => (
                              <div
                                ref={provided.innerRef}
                                {...provided.draggableProps}
                                {...provided.dragHandleProps}
                                className={`bg-white p-4 rounded-lg shadow-sm border ${isOverdue ? 'border-red-300' : 'border-slate-200'} ${snapshot.isDragging ? 'shadow-md ring-2 ring-blue-500' : ''}`}
                              >
                                <h4 className="font-medium text-slate-900 mb-2">{task.title}</h4>
                                {task.description && <p className="text-sm text-slate-500 mb-3 line-clamp-2">{task.description}</p>}
                                <div className="flex items-center justify-between mt-4">
                                  <div className="flex items-center gap-2">
                                    {task.assignedTo ? (
                                      <div className="h-6 w-6 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 text-xs font-bold" title={task.assignedTo.name}>
                                        {task.assignedTo.name.charAt(0).toUpperCase()}
                                      </div>
                                    ) : (
                                      <div className="h-6 w-6 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 text-xs">
                                        <User className="w-3 h-3" />
                                      </div>
                                    )}
                                  </div>
                                  <div className="flex items-center gap-3">
                                    {task.dueDate && (
                                      <div className={`flex items-center gap-1 text-xs ${isOverdue ? 'text-red-600 font-semibold' : 'text-slate-500'}`}>
                                        <Clock className="w-3 h-3" />
                                        {format(new Date(task.dueDate), 'MMM d')}
                                      </div>
                                    )}
                                    {(user.role === 'Admin' || (task.assignedTo && task.assignedTo._id === user._id)) && (
                                      <button 
                                        onClick={() => handleDeleteTask(task._id)}
                                        className="text-slate-400 hover:text-red-500 transition-colors"
                                        title="Delete Task"
                                      >
                                        <Trash2 className="w-4 h-4" />
                                      </button>
                                    )}
                                  </div>
                                </div>
                              </div>
                            )}
                          </Draggable>
                        );
                      })}
                      {provided.placeholder}
                    </div>
                  )}
                </Droppable>
              </div>
            ))}
          </div>
        </DragDropContext>
      </div>
      {showTaskModal && (
        <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6">
            <h2 className="text-xl font-bold text-slate-900 mb-4">Create New Task</h2>
            <form onSubmit={handleCreateTask} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700">Title <span className="text-red-500">*</span></label>
                <input type="text" required value={newTask.title} onChange={e => setNewTask({...newTask, title: e.target.value})} className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg shadow-sm focus:ring-blue-500 focus:border-blue-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700">Description</label>
                <textarea value={newTask.description} onChange={e => setNewTask({...newTask, description: e.target.value})} className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg shadow-sm focus:ring-blue-500 focus:border-blue-500" rows="3"></textarea>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700">Assign To</label>
                <select value={newTask.assignedTo} onChange={e => setNewTask({...newTask, assignedTo: e.target.value})} className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg shadow-sm focus:ring-blue-500 focus:border-blue-500 bg-white">
                  <option value="">Unassigned</option>
                  {project.members.map(m => (
                    <option key={m._id} value={m._id}>{m.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700">Due Date</label>
                <input type="date" value={newTask.dueDate} onChange={e => setNewTask({...newTask, dueDate: e.target.value})} className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg shadow-sm focus:ring-blue-500 focus:border-blue-500" />
              </div>
              <div className="flex gap-3 mt-6 pt-2">
                <button type="button" onClick={() => setShowTaskModal(false)} className="flex-1 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors">Cancel</button>
                <button type="submit" className="flex-1 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors">Create Task</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProjectBoard;
