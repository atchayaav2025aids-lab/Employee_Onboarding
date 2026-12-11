const cache = require('../config/redis');

const cacheResponse = (prefix, ttlSeconds = 120) => async (req, res, next) => {
  try {
    const rolePart = req.user ? `${req.user.role}:${req.user._id}` : 'anon';
    const key = `${prefix}:${rolePart}:${req.originalUrl}`;
    const cached = await cache.get(key);
    if (cached) {
      res.setHeader('X-Cache', 'HIT');
      return res.status(200).json(cached);
    }
    res.setHeader('X-Cache', 'MISS');
    const originalJson = res.json.bind(res);
    res.json = async (body) => {
      if (res.statusCode >= 200 && res.statusCode < 300) {
        await cache.set(key, body, ttlSeconds);
      }
      return originalJson(body);
    };
    next();
  } catch (_) {
    next();
  }
};

module.exports = { cacheResponse };
