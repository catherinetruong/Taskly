import express from 'express';
import { body, validationResult } from 'express-validator';
import Task from '../models/Task';
import Project from '../models/Project';
import { authenticate, AuthRequest } from '../middleware/auth';

const router = express.Router();

// Get tasks
router.get('/', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const { project, status, priority } = req.query;
    
    // Build query
    const query: any = { createdBy: req.user!._id };
    if (project) query.project = project;
    if (status) query.status = status;
    if (priority) query.priority = priority;

    const tasks = await Task.find(query)
      .populate('assignee', 'name email')
      .populate('project', 'title color')
      .sort({ createdAt: -1 });

    res.json(tasks);
  } catch (error) {
    next(error);
  }
});

// Create task
router.post('/', authenticate, [
  body('title').trim().isLength({ min: 1, max: 200 }),
  body('description').optional().isLength({ max: 1000 }),
  body('project').isMongoId(),
  body('status').optional().isIn(['todo', 'progress', 'done']),
  body('priority').optional().isIn(['low', 'medium', 'high']),
], async (req: AuthRequest, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { title, description, project, status, priority, dueDate, tags } = req.body;

    // Verify project exists and user has access
    const projectDoc = await Project.findOne({
      _id: project,
      $or: [
        { owner: req.user!._id },
        { members: req.user!._id }
      ]
    });

    if (!projectDoc) {
      return res.status(404).json({ message: 'Project not found' });
    }

    const task = new Task({
      title,
      description,
      project,
      status,
      priority,
      dueDate: dueDate ? new Date(dueDate) : undefined,
      tags: tags || [],
      createdBy: req.user!._id,
    });

    await task.save();
    await task.populate('project', 'title color');

    res.status(201).json(task);
  } catch (error) {
    next(error);
  }
});

// Update task
router.put('/:id', authenticate, [
  body('title').optional().trim().isLength({ min: 1, max: 200 }),
  body('description').optional().isLength({ max: 1000 }),
  body('status').optional().isIn(['todo', 'progress', 'done']),
  body('priority').optional().isIn(['low', 'medium', 'high']),
], async (req: AuthRequest, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { title, description, status, priority, dueDate, tags } = req.body;

    const task = await Task.findOne({
      _id: req.params.id,
      createdBy: req.user!._id,
    });

    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    // Update fields
    if (title !== undefined) task.title = title;
    if (description !== undefined) task.description = description;
    if (status !== undefined) task.status = status;
    if (priority !== undefined) task.priority = priority;
    if (dueDate !== undefined) task.dueDate = dueDate ? new Date(dueDate) : undefined;
    if (tags !== undefined) task.tags = tags;

    await task.save();
    await task.populate('project', 'title color');

    res.json(task);
  } catch (error) {
    next(error);
  }
});

// Delete task
router.delete('/:id', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const task = await Task.findOneAndDelete({
      _id: req.params.id,
      createdBy: req.user!._id,
    });

    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    res.json({ message: 'Task deleted successfully' });
  } catch (error) {
    next(error);
  }
});

export default router;