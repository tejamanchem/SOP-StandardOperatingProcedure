import mongoose from 'mongoose';

export async function connectDB(): Promise<void> {
  const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/avani_sop_db';
  try {
    await mongoose.connect(uri);
    const safeUri = uri.replace(/\/\/([^:]+):([^@]+)@/, '//$1:***@');
    console.log(`[Database] MongoDB connected successfully to ${safeUri}`);
  } catch (error) {
    console.error('[Database] MongoDB connection failed:', error);
    process.exit(1);
  }
}
