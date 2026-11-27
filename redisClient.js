// import Redis from "ioredis";

// const redisConfig = {
//   host: process.env.REDIS_HOST || "127.0.0.1",
//   port: Number(process.env.REDIS_PORT) || 6379,
//   password: process.env.REDIS_PASSWORD || undefined,
//   maxRetriesPerRequest: null, // Required for BullMQ compatibility
// };

// export const redis = new Redis(redisConfig);

// // Cache JSON responses (Flight/Hotel search) with mandatory TTL
// export const setCache = async (key, data, ttlSeconds = 300) => {
//   await redis.set(key, JSON.stringify(data), "EX", ttlSeconds);
// };

// export const getCache = async (key) => {
//   const cached = await redis.get(key);
//   return cached ? JSON.parse(cached) : null;
// };

// export const deleteCache = async (key) => {
//   await redis.del(key);
// };
