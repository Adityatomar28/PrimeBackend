import app from './app.js';
import { connectDB } from './config/db.js';
import { env } from './config/env.js';

// Establish Database Connection
connectDB()
  .then(() => {
    // Start HTTP server listener
    const server = app.listen(env.PORT, () => {
      console.log(`\n========================================`);
      console.log(`Server running in [${env.NODE_ENV}] mode`);
      console.log(`Listening on port: http://localhost:${env.PORT}`);
      console.log(`Swagger Docs: http://localhost:${env.PORT}/api-docs`);
      console.log(`========================================\n`);
    });

    // Handle Unhandled Promise Rejections (e.g. database disconnection during request)
    process.on('unhandledRejection', (err) => {
      console.error(`UNHANDLED PROMISE REJECTION! Shutting down server...`);
      console.error(err.name, err.message);
      if (err.stack) console.error(err.stack);
      
      server.close(() => {
        process.exit(1);
      });
    });
  })
  .catch((error) => {
    console.error('Failed to boot system due to Database connection failure.', error);
    process.exit(1);
  });

// Handle Uncaught Exceptions
process.on('uncaughtException', (err) => {
  console.error(`UNCAUGHT EXCEPTION! Shutting down server...`);
  console.error(err.name, err.message);
  if (err.stack) console.error(err.stack);
  process.exit(1);
});
