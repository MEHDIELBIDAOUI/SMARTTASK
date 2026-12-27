const prisma = require('../config/prisma');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { BRIEF_USER_SELECT } = require('../utils/constants');
const { ensureProjectAccess } = require('../services/projectAccessService');
const { createNotification } = require('../services/notificationService');
const { logActivity } = require('../services/activityService');

const listComments = asyncHandler(async (req, res) => {
  const taskId = req.params.id;
  const task = await prisma.task.findUnique({ where: { id: taskId } });
  if (!task) {
    throw new AppError(404, 'Tâche introuvable.');
  }

  await ensureProjectAccess(task.projectId, req.user);

  const comments = await prisma.comment.findMany({
    where: { taskId },
    include: { user: { select: BRIEF_USER_SELECT } },
    orderBy: { createdAt: 'asc' },
  });

  return res.status(200).json({ comments });
});

const addComment = asyncHandler(async (req, res) => {
  const taskId = req.params.id;
  const task = await prisma.task.findUnique({
    where: { id: taskId },
    include: { project: { select: { id: true, name: true, managerId: true } } },
  });

  if (!task) {
    throw new AppError(404, 'Tâche introuvable.');
  }

  await ensureProjectAccess(task.projectId, req.user);

  const comment = await prisma.comment.create({
    data: {
      content: req.body.content,
      taskId,
      userId: req.user.id,
    },
    include: { user: { select: BRIEF_USER_SELECT } },
  });

  await logActivity({
    action: 'COMMENT_ADDED',
    entityType: 'COMMENT',
    entityId: comment.id,
    description: `${req.user.name} a commenté la tâche « ${task.title} ».`,
    userId: req.user.id,
    projectId: task.projectId,
  });

  const recipients = new Set([task.assignedToId, task.createdById, task.project.managerId].filter(Boolean));
  recipients.delete(req.user.id);

  await Promise.all(
    Array.from(recipients).map((recipientId) =>
      createNotification({
        type: 'COMMENT_ADDED',
        title: 'Nouveau commentaire',
        message: `${req.user.name} a commenté la tâche « ${task.title} ».`,
        userId: recipientId,
        taskId: task.id,
        projectId: task.projectId,
      })
    )
  );

  return res.status(201).json({ comment });
});

const deleteComment = asyncHandler(async (req, res) => {
  const { id: taskId, commentId } = req.params;
  const comment = await prisma.comment.findFirst({
    where: { id: commentId, taskId },
    include: { task: { select: { projectId: true } } },
  });

  if (!comment) {
    throw new AppError(404, 'Commentaire introuvable.');
  }

  await ensureProjectAccess(comment.task.projectId, req.user);

  if (req.user.role !== 'ADMIN' && comment.userId !== req.user.id) {
    throw new AppError(403, 'Vous ne pouvez supprimer que vos propres commentaires.');
  }

  await prisma.comment.delete({ where: { id: commentId } });
  return res.status(200).json({ message: 'Commentaire supprimé avec succès.' });
});

module.exports = { listComments, addComment, deleteComment };
