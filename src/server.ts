import { createServer } from 'http';
import app from './app';
import config from './config';
import { connectDB } from './config/db';
import { initializeSocket } from './utils/socket';

// Create HTTP server
const httpServer = createServer(app);

// Initialize Socket.io
const io = initializeSocket(httpServer);

// Export io for use in other modules if needed
export { io };

const server = httpServer.listen(config.port, async () => {
  connectDB();
  console.log(`Application is running on port ${config.port}`);
  console.log('Socket.io server initialized');
});

const gracefulShutdown = () => {
  console.log('Received shutdown signal, closing server gracefully...');

  // Close socket connections
  io.close(() => {
    console.log('Socket.io server closed');
  });

  server.close(() => {
    console.log('Server closed successfully');
    process.exit(0);
  });

  setTimeout(() => {
    console.error('Forced shutdown after timeout');
    process.exit(1);
  }, 10000);
};

process.on('SIGTERM', gracefulShutdown);
process.on('SIGINT', gracefulShutdown);

process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
  gracefulShutdown();
});

process.on('uncaughtException', error => {
  console.error('Uncaught Exception:', error);
  gracefulShutdown();
});
