import mongoose from "mongoose";
import { env } from "../config/env";

let connected = false;

/**
 * Connects to MongoDB Atlas M0 (tuned for low connection count & free tier stability).
 * Returns false if MONGODB_URI is empty so local dev seamlessly uses JSON fallback.
 */
export async function connectMongo(): Promise<boolean> {
  if (!env.mongodbUri) {
    console.log(
      "[mongo] MONGODB_URI not set — running with local JSON fallback store (data/store.json)."
    );
    return false;
  }

  mongoose.set("strictQuery", true);

  try {
    await mongoose.connect(env.mongodbUri, {
      dbName: env.mongodbDbName,
      maxPoolSize: 5, // Ideal for Atlas M0 free tier (500 conn limit shared)
      minPoolSize: 1,
      serverSelectionTimeoutMS: 8000,
      socketTimeoutMS: 25000,
    });
    connected = true;
    console.log(
      `[mongo] Connected to MongoDB Atlas db="${env.mongodbDbName}" (maxPoolSize=5)`
    );
    return true;
  } catch (err) {
    connected = false;
    console.error("[mongo] Failed to connect to MongoDB Atlas:", err);
    return false;
  }
}

export function isMongoConnected(): boolean {
  return connected && mongoose.connection.readyState === 1;
}

export async function disconnectMongo(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
    connected = false;
  }
}
