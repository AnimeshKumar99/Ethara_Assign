const Task = require('../models/Task');
const Project = require('../models/Project');
const Joi = require('joi');

const createTask = async (req, res, next) => {
  try {
    const schema = Joi.object({
      title: Joi.string().required(),
      description: Joi.string().allow('', null),
      status: Joi.string().valid('Todo', 'In Progress', 'Done'),
      dueDate: Joi.date(),
      assignedTo: Joi.string().allow(null),
      projectId: Joi.string().required()
    });

    const { error } = schema.validate(req.body);
    if (error) {
      res.status(400);
      throw new Error(error.details[0].message);
    }

    const project = await Project.findById(req.body.projectId);
    if (!project) {
      res.status(404);
      throw new Error('Project not found');
    }

    const task = await Task.create(req.body);
    res.status(201).json(task);
  } catch (error) {
    next(error);
  }
};

const getTasks = async (req, res, next) => {
  try {
    const { projectId } = req.query;
    let query = {};
    if (projectId) {
      query.projectId = projectId;
    } else {
      const projects = await Project.find({ members: req.user._id });
      const projectIds = projects.map(p => p._id);
      query.projectId = { $in: projectIds };
    }
    
    const tasks = await Task.find(query).populate('assignedTo', 'name email').populate('projectId', 'name');
    res.json(tasks);
  } catch (error) {
    next(error);
  }
};

const updateTask = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);
    if (task) {
      task.title = req.body.title || task.title;
      task.description = req.body.description !== undefined ? req.body.description : task.description;
      task.status = req.body.status || task.status;
      task.dueDate = req.body.dueDate || task.dueDate;
      task.assignedTo = req.body.assignedTo !== undefined ? req.body.assignedTo : task.assignedTo;
      
      const updatedTask = await task.save();
      res.json(updatedTask);
    } else {
      res.status(404);
      throw new Error('Task not found');
    }
  } catch (error) {
    next(error);
  }
};

const deleteTask = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);
    if (task) {
      if (req.user.role !== 'Admin') {
        if (!task.assignedTo || task.assignedTo.toString() !== req.user._id.toString()) {
          res.status(403);
          throw new Error('Not authorized to delete this task');
        }
      }

      await task.deleteOne();
      res.json({ message: 'Task removed' });
    } else {
      res.status(404);
      throw new Error('Task not found');
    }
  } catch (error) {
    next(error);
  }
};

module.exports = { createTask, getTasks, updateTask, deleteTask };
