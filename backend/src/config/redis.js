const { createClient } = require('redis');
const env = require('./env');

// In-memory fallback cache so local dev or CI without Redis still works seamlessly
const memoryCache = new Map();

class CacheManager {
  constructor() {
    this.client = null;
    this.isReady = false;
  }

  async connect() {
    if (env.nodeEnv === 'test') {
      return;
    }
    if (!env.redisUrl) {
      console.log('ℹ️ REDIS_URL not set; using in-memory cache fallback.');
      return;
    }
    try {
      this.client = createClient({ url: env.redisUrl });
      this.client.on('error', (err) => {
        if (this.isReady) {
          console.warn('Redis client warning:', err.message);
        }
        this.isReady = false;
      });
      this.client.on('ready', () => {
        this.isReady = true;
      });
      await this.client.connect();
      this.isReady = true;
      console.log('✅ Connected to Redis');
    } catch (err) {
      console.warn('⚠️ Redis unavailable, falling back to memory cache:', err.message);
      this.isReady = false;
    }
  }

  async get(key) {
    if (this.isReady && this.client) {
      const raw = await this.client.get(key);
      return raw ? JSON.parse(raw) : null;
    }
    const entry = memoryCache.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      memoryCache.delete(key);
      return null;
    }
    return entry.value;
  }

  async set(key, value, ttlSeconds = 120) {
    if (this.isReady && this.client) {
      await this.client.set(key, JSON.stringify(value), { EX: ttlSeconds });
      return;
    }
    memoryCache.set(key, {
      value,
      expiresAt: Date.now() + ttlSeconds * 1000,
    });
  }

  async delByPrefix(prefix) {
    if (this.isReady && this.client) {
      const keys = await this.client.keys(`${prefix}*`);
      if (keys.length > 0) {
        await this.client.del(keys);
      }
    }
    for (const key of memoryCache.keys()) {
      if (key.startsWith(prefix)) {
        memoryCache.delete(key);
      }
    }
  }

  async quit() {
    if (this.client) {
      try {
        await this.client.quit();
      } catch (_) {}
      this.isReady = false;
    }
  }
}

const cache = new CacheManager();
module.exports = cache;
