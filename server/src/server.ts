import dotenv from 'dotenv';
dotenv.config();

import { app } from './app.js';
import { connectDB } from './config/db.js';
import { processTaskReminders } from './modules/notifications/notifications.controller.js';
import { processAutomatedSchedules } from './modules/schedules/schedules.controller.js';

const PORT = process.env.PORT || 5000;

async function bootstrap() {
  await connectDB();
  app.listen(PORT, () => {
    console.log(`[AVANI SOP Server] Running on http://localhost:${PORT}`);
    console.log(`[AVANI SOP Server] Health check available at http://localhost:${PORT}/health`);
  });

  // Start background task reminders & daily automated SOP scheduler (checks every 60 seconds)
  setTimeout(() => {
    processAutomatedSchedules().catch((e) => console.error('Initial automated SOP scheduler error:', e));
  }, 5000);
  setInterval(() => {
    processTaskReminders().catch((e) => console.error('Task reminder error:', e));
    processAutomatedSchedules().catch((e) => console.error('Automated SOP scheduler error:', e));
  }, 60 * 1000);
}

process.on('unhandledRejection', (reason) => {
  console.error('[AVANI SOP Server] Unhandled promise rejection:', reason);
});

process.on('uncaughtException', (err) => {
  console.error('[AVANI SOP Server] Uncaught exception:', err);
});

bootstrap().catch((err) => {
  console.error('[AVANI SOP Server] Failed to bootstrap server:', err);
  process.exit(1);
});
