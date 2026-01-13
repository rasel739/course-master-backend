import { createServer } from 'http';
import app from './app';
import config from './config';
import { connectDB } from './config/db';
import { initializeSocket } from './utils/socket';
import { CategoryService } from './app/modules/category/category.service';

const httpServer = createServer(app);

const io = initializeSocket(httpServer);

export { io };

const server = httpServer.listen(config.port, async () => {
  await connectDB();

  await CategoryService.seedDefaultCategories();
  console.log('Default categories seeded');

  console.log(`Application is running on port ${config.port}`);
  console.log('Socket.io server initialized');
});

const gracefulShutdown = () => {
  console.log('Received shutdown signal, closing server gracefully...');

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
