import { env } from './config/env.js';
import app from './app.js';
import { connectDatabase, disconnectDatabase } from './config/db.js';

let server;

async function start() {
  await connectDatabase();

  server = app.listen(env.port, () => {
    console.log(`Pharmacity API listening at http://localhost:${env.port}`);
    console.log(`Health check: http://localhost:${env.port}/api/v1/health`);
  });
}

async function shutdown(signal) {
  console.log(`${signal} received. Shutting down...`);
  if (server) {
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  } else {
    await disconnectDatabase();
    process.exit(0);
  }
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

start().catch(async (error) => {
  console.error('Backend startup failed:', error.message);
  await disconnectDatabase();
  process.exit(1);
});
