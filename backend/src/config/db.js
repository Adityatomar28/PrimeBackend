import mongoose from 'mongoose';
import { env } from './env.js';

/**
 * Connects to MongoDB database using Mongoose
 * Registers lifecycle hooks for logging connection states.
 */
export const connectDB = async () => {
  try {
    const mongooseOptions = {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
      family: 4
    };
    const connectionInstance = await mongoose.connect(env.MONGO_URI, mongooseOptions);
    
    console.log(`\n========================================`);
    console.log(`MongoDB Connected successfully!`);
    console.log(`DB Host: ${connectionInstance.connection.host}`);
    console.log(`DB Name: ${connectionInstance.connection.name}`);
    console.log(`========================================\n`);
  } catch (error) {
    console.error(`MongoDB Connection Error: `, error.message);
    process.exit(1);
  }
};

// Handle connection lifecycle events
mongoose.connection.on('disconnected', () => {
  console.log('MongoDB disconnected.');
});

mongoose.connection.on('error', (err) => {
  console.error(`MongoDB connection runtime error: ${err}`);
});

export default connectDB;
