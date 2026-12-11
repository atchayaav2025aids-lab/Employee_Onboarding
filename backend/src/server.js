const app = require('./app');
const env = require('./config/env');
const { connectDB } = require('./config/db');
const cache = require('./config/redis');

const startServer = async () => {
  try {
    await connectDB();
    console.log('✅ Connected to MongoDB Atlas');
    await cache.connect();

    app.listen(env.port, () => {
      console.log(`🚀 Server running on port ${env.port} (${env.nodeEnv})`);
    });
  } catch (err) {
    console.error('❌ Failed to start server:', err.message);
    process.exit(1);
  }
};

if (require.main === module) {
  startServer();
}

module.exports = startServer;
