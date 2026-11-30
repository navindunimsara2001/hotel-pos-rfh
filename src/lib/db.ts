import mongoose from 'mongoose';

const MONGODB_URI = import.meta.env.MONGODB_URI;
if (!MONGODB_URI) throw new Error('MONGODB_URI is not defined');

let cached = (globalThis as any).__mongoose ?? { conn: null, promise: null };
(globalThis as any).__mongoose = cached;

export async function connectDB() {
    if (cached.conn) return cached.conn;
    cached.promise ??= mongoose.connect(MONGODB_URI);
    cached.conn = await cached.promise;
    return cached.conn;
}