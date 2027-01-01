import mongoose from "mongoose";

/**
 * Cached Mongoose connection for Next.js serverless/route handlers.
 * Reuses a single connection across hot reloads and concurrent requests
 * so we never exhaust MongoDB Atlas connection limits.
 */

type MongooseCache = {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
};

const globalForMongoose = globalThis as unknown as { _mongoose?: MongooseCache };

const cached: MongooseCache = globalForMongoose._mongoose ?? {
  conn: null,
  promise: null,
};

globalForMongoose._mongoose = cached;

export async function connectDB(): Promise<typeof mongoose> {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error(
      "MONGODB_URI is not set. Add your MongoDB Atlas connection string to .env.local (see .env.example)."
    );
  }

  if (cached.conn) return cached.conn;

  if (!cached.promise) {
    cached.promise = (async () => {
      try {
        return await mongoose.connect(uri, {
          bufferCommands: false,
          serverSelectionTimeoutMS: 30000,
        });
      } catch (err) {
        // Don't cache a rejected promise — allow the next request to retry.
        cached.promise = null;
        throw err;
      }
    })();
  }

  cached.conn = await cached.promise;
  return cached.conn;
}
