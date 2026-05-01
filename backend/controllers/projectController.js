const Project = require('../models/Project');
const Task = require('../models/Task');
const Joi = require('joi');

const createProject = async (req, res, next) => {
  try {
    const schema = Joi.object({
      name: Joi.string().required(),
      description: Joi.string().allow('', null),
      members: Joi.array().items(Joi.string())
    });

    const { error } = schema.validate(req.body);
    if (error) {
      res.status(400);
      throw new Error(error.details[0].message);
    }

    const { name, description, members } = req.body;
    let projectMembers = members || [];
    if (!projectMembers.includes(req.user._id.toString())) {
      projectMembers.push(req.user._id);
    }

    const project = await Project.create({
      name,
      description,
      members: projectMembers,
      createdBy: req.user._id
    });

    res.status(201).json(project);
  } catch (error) {
    next(error);
  }
};

const getProjects = async (req, res, next) => {
  try {
    const projects = await Project.find({ members: req.user._id }).populate('members', 'name email');
    res.json(projects);
  } catch (error) {
    next(error);
  }
};

const getProjectById = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id).populate('members', 'name email');
    if (project) {
      if (!project.members.some(member => member._id.toString() === req.user._id.toString()) && req.user.role !== 'Admin') {
         res.status(403);
         throw new Error('Not authorized to view this project');
      }
      res.json(project);
    } else {
      res.status(404);
      throw new Error('Project not found');
    }
  } catch (error) {
    next(error);
  }
};

const updateProject = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id);
    if (project) {
      project.name = req.body.name || project.name;
      project.description = req.body.description !== undefined ? req.body.description : project.description;
      if (req.body.members) {
        project.members = req.body.members;
      }
      const updatedProject = await project.save();
      res.json(updatedProject);
    } else {
      res.status(404);
      throw new Error('Project not found');
    }
  } catch (error) {
    next(error);
  }
};

const deleteProject = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id);
    if (project) {
      await Task.deleteMany({ projectId: project._id });
      await project.deleteOne();
      res.json({ message: 'Project and associated tasks removed' });
    } else {
      res.status(404);
      throw new Error('Project not found');
    }
  } catch (error) {
    next(error);
  }
};

module.exports = { createProject, getProjects, getProjectById, updateProject, deleteProject };
