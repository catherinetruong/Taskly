import express from 'express';
import Task from '../models/Task';
import { authenticate, AuthRequest } from '../middleware/auth';

const router = express.Router();

// Get overview analytics
router.get('/overview', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const userId = req.user!._id;

    // Task statistics
    const totalTasks = await Task.countDocuments({ createdBy: userId });
    const completedTasks = await Task.countDocuments({ 
      createdBy: userId, 
      status: 'done' 
    });
    const inProgressTasks = await Task.countDocuments({ 
      createdBy: userId, 
      status: 'progress' 
    });
    const todoTasks = await Task.countDocuments({ 
      createdBy: userId, 
      status: 'todo' 
    });

    // Priority distribution
    const priorityStats = await Task.aggregate([
      { $match: { createdBy: userId } },
      { $group: { _id: '$priority', count: { $sum: 1 } } }
    ]);

    // Tasks completed this week
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    
    const completedThisWeek = await Task.countDocuments({
      createdBy: userId,
      status: 'done',
      updatedAt: { $gte: weekAgo }
    });

    res.json({
      totalTasks,
      completedTasks,
      inProgressTasks,
      todoTasks,
      completedThisWeek,
      completionRate: totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0,
      priorityDistribution: priorityStats,
    });
  } catch (error) {
    next(error);
  }
});

// Get productivity data (last 7 days)
router.get('/productivity', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const userId = req.user!._id;
    const days = [];
    
    // Generate last 7 days data
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const startOfDay = new Date(date.setHours(0, 0, 0, 0));
      const endOfDay = new Date(date.setHours(23, 59, 59, 999));

      const [completed, created] = await Promise.all([
        Task.countDocuments({
          createdBy: userId,
          status: 'done',
          updatedAt: { $gte: startOfDay, $lte: endOfDay }
        }),
        Task.countDocuments({
          createdBy: userId,
          createdAt: { $gte: startOfDay, $lte: endOfDay }
        })
      ]);

      days.push({
        date: startOfDay.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        completed,
        created,
      });
    }

    res.json(days);
  } catch (error) {
    next(error);
  }
});

export default router;