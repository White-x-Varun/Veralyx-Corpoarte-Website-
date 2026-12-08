import mongoose from 'mongoose';
import env from '../config/env.js';
import asyncHandler from '../utils/asyncHandler.js';

export const health = asyncHandler(async (_req, res) => {
  const states = ['disconnected', 'connected', 'connecting', 'disconnecting'];
  let dbState = states[mongoose.connection.readyState] || 'unknown';
  let databaseReachable = mongoose.connection.readyState === 1;

  if (databaseReachable) {
    try {
      await mongoose.connection.db.admin().ping();
    } catch {
      databaseReachable = false;
      dbState = 'unavailable';
    }
  }

  const healthy = databaseReachable || env.isTest;

  return res.status(healthy ? 200 : 503).json({
    success: healthy,
    data: {
      status: healthy ? 'ok' : 'degraded',
      uptime: process.uptime(),
      environment: env.nodeEnv,
      database: dbState,
    },
  });
});
