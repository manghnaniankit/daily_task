const express = require('express');
const crypto = require('crypto');

const app = express();
const PORT = 3000;

const VALID_STATUSES = ['todo', 'in_progress', 'done'];
const tasks = [];
let nextId = 1;

function makeError(status, code, message, errors) {
  const err = new Error(message);
  err.status = status;
  err.code = code;
  if (errors) err.errors = errors;
  return err;
}

// Custom middleware: attach requestId and log method, url, status, duration
function requestLogger(req, res, next) {
  req.id = crypto.randomUUID();
  res.setHeader('X-Request-Id', req.id);

  const start = Date.now();
  res.on('finish', () => {
    const ms = Date.now() - start;
    console.log(`[${req.id}] ${req.method} ${req.originalUrl} ${res.statusCode} ${ms}ms`);
  });

  next();
}

// Reusable plain-JS validation middleware
function validate(checkFn) {
  return (req, res, next) => {
    const errors = checkFn(req);
    if (errors.length > 0) {
      return next(makeError(400, 'VALIDATION_ERROR', 'Invalid request body', errors));
    }
    next();
  };
}

function checkCreateTask(req) {
  const errors = [];
  const { title, status, dependsOn } = req.body || {};

  if (typeof title !== 'string' || title.trim().length < 3 || title.trim().length > 100) {
    errors.push({ field: 'title', message: 'title must be a string between 3 and 100 characters' });
  }

  if (status !== undefined && !VALID_STATUSES.includes(status)) {
    errors.push({ field: 'status', message: 'status must be todo, in_progress, or done' });
  }

  if (dependsOn !== undefined) {
    if (!Array.isArray(dependsOn)) {
      errors.push({ field: 'dependsOn', message: 'dependsOn must be an array of task ids' });
    } else {
      const seen = new Set();
      for (const depId of dependsOn) {
        if (!Number.isInteger(depId) || depId <= 0) {
          errors.push({ field: 'dependsOn', message: 'each dependency id must be a positive integer' });
          break;
        }
        if (seen.has(depId)) {
          errors.push({ field: 'dependsOn', message: 'dependsOn cannot contain duplicate ids' });
          break;
        }
        seen.add(depId);
      }
    }
  }

  return errors;
}

function checkUpdateStatus(req) {
  const errors = [];
  const { status } = req.body || {};

  if (!VALID_STATUSES.includes(status)) {
    errors.push({ field: 'status', message: 'status must be todo, in_progress, or done' });
  }

  return errors;
}

app.use(requestLogger);
app.use(express.json());

// POST /tasks - create a task
app.post('/tasks', validate(checkCreateTask), (req, res, next) => {
  const { title, status = 'todo', dependsOn = [] } = req.body;

  for (const depId of dependsOn) {
    if (depId === nextId) {
      return next(makeError(400, 'SELF_DEPENDENCY', 'A task cannot depend on itself'));
    }
    const exists = tasks.some((t) => t.id === depId);
    if (!exists) {
      return next(makeError(400, 'UNKNOWN_DEPENDENCY', `Dependency task ${depId} does not exist`));
    }
  }

  const task = {
    id: nextId++,
    title: title.trim(),
    status,
    dependsOn,
    activityHistory: []
  };

  tasks.push(task);
  res.status(201).json(task);
});

// PATCH /tasks/:id/status - update task status with dependency check
app.patch('/tasks/:id/status', validate(checkUpdateStatus), (req, res, next) => {
  const id = Number(req.params.id);
  const task = tasks.find((t) => t.id === id);

  if (!task) {
    return next(makeError(404, 'NOT_FOUND', 'Task not found'));
  }

  const newStatus = req.body.status;

  if (newStatus === 'in_progress' || newStatus === 'done') {
    const unfinished = task.dependsOn.filter((depId) => {
      const dep = tasks.find((t) => t.id === depId);
      return dep && dep.status !== 'done';
    });

    if (unfinished.length > 0) {
      return next(
        makeError(
          409,
          'DEPENDENCY_NOT_DONE',
          `Cannot move task to ${newStatus}; unfinished dependencies: ${unfinished.join(', ')}`
        )
      );
    }
  }

  const oldStatus = task.status;
  task.status = newStatus;
  task.activityHistory.push({
    from: oldStatus,
    to: newStatus,
    at: new Date().toISOString()
  });

  res.status(200).json(task);
});

// GET /tasks/:id - get task with activity history
app.get('/tasks/:id', (req, res, next) => {
  const id = Number(req.params.id);
  const task = tasks.find((t) => t.id === id);

  if (!task) {
    return next(makeError(404, 'NOT_FOUND', 'Task not found'));
  }

  res.status(200).json(task);
});

// 404 handler for unknown routes
app.use((req, res, next) => {
  next(makeError(404, 'ROUTE_NOT_FOUND', `Route ${req.method} ${req.originalUrl} not found`));
});

// Centralized error handler (must be last)
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({
      error: 'Malformed JSON body',
      code: 'INVALID_JSON',
      requestId: req.id
    });
  }

  const status = err.status || 500;
  const body = {
    error: status === 500 ? 'Internal server error' : err.message,
    code: err.code || 'INTERNAL_ERROR',
    requestId: req.id
  };

  if (err.errors) {
    body.errors = err.errors;
  }

  res.status(status).json(body);
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
