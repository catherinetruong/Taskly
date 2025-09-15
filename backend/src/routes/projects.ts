import express from 'express';
import { body, validationResult } from 'express-validator';
import Project from '../models/Project';
import Task from '../models/Task';
import { authenticate, AuthRequest } from '../middleware/auth';

const router = express.Router();

// Get projects
router.get('/', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const projects = await Project.find({
      $or: [
        { owner: req.user!._id },
        { members: req.user!._id }
      ]
    }).populate('owner', 'name email').populate('members', 'name email');

    // Get task counts for each project
    const projectsWithCounts = await Promise.all(
      projects.map(async (project) => {
        const taskCount = await Task.countDocuments({ project: project._id });
        return {
          ...project.toObject(),
          taskCount,
        };
      })
    );

    res.json(projectsWithCounts);
  } catch (error) {
    next(error);
  }
});

// Create project
router.post('/', authenticate, [
  body('title').trim().isLength({ min: 1, max: 100 }),
  body('description').optional().isLength({ max: 500 }),
  body('color').optional().matches(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/),
], async (req: AuthRequest, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { title, description, color } = req.body;

    const project = new Project({
      title,
      description,
      color,
      owner: req.user!._id,
    });

    await project.save();
    await project.populate('owner', 'name email');

    res.status(201).json({
      ...project.toObject(),
      taskCount: 0,
    });
  } catch (error) {
    next(error);
  }
});

// Update project
router.put('/:id', authenticate, [
  body('title').optional().trim().isLength({ min: 1, max: 100 }),
  body('description').optional().isLength({ max: 500 }),
  body('color').optional().matches(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/),
], async (req: AuthRequest, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const project = await Project.findOne({
      _id: req.params.id,
      owner: req.user!._id,
    });

    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    const { title, description, color } = req.body;

    if (title !== undefined) project.title = title;
    if (description !== undefined) project.description = description;
    if (color !== undefined) project.color = color;

    await project.save();
    await project.populate('owner', 'name email');

    const taskCount = await Task.countDocuments({ project: project._id });

    res.json({
      ...project.toObject(),
      taskCount,
    });
  } catch (error) {
    next(error);
  }
});

// Delete project
router.delete('/:id', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const project = await Project.findOne({
      _id: req.params.id,
      owner: req.user!._id,
    });

    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    // Delete all tasks in the project
    await Task.deleteMany({ project: project._id });

    // Delete the project
    await Project.findByIdAndDelete(project._id);

    res.json({ message: 'Project and all associated tasks deleted successfully' });
  } catch (error) {
    next(error);
  }
});

export default router;