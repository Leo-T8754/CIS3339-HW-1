import express from 'express';
import { MongoClient } from 'mongodb';
import { fileURLToPath } from 'node:url';
import { createApi, handleRequestError } from './api.js';
import { initializeDatabase } from './database.js';

const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const { MONGODB_URI, PORT = '3000' } = process.env;

async function start() {
  if (!MONGODB_URI) throw new Error('Set MONGODB_URI in .env.');
  const port = Number(PORT);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('Set PORT in .env to a number between 1 and 65535.');
  }

  const client = new MongoClient(MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
  try {
    await client.connect();
    const collections = await initializeDatabase(client.db());

    const app = express();
    app.disable('x-powered-by');
    app.use('/api', express.json({ limit: '16kb' }), createApi(collections));
    app.use(express.static(dist));
    app.get(['/', '/courses', '/enrollment'], (_req, res, next) => {
      res.sendFile('index.html', { root: dist }, (error) => {
        if (!error) return;
        if (error.code === 'ENOENT') {
          res.status(503).send('Run npm run build before opening the application.');
          return;
        }
        next(error);
      });
    });
    app.use(handleRequestError);

    const server = await new Promise((resolve, reject) => {
      const listener = app.listen(port, '127.0.0.1', () => resolve(listener));
      listener.once('error', reject);
    });
    console.log('Student Management is available at http://localhost:' + port);

    function stop() {
      server.close(() => client.close().catch(console.error));
    }
    process.once('SIGINT', stop);
    process.once('SIGTERM', stop);
  } catch (error) {
    await client.close();
    throw error;
  }
}

start().catch((error) => {
  console.error('Could not start Student Management. ' + error.message);
  if (error.name === 'MongoServerSelectionError') {
    console.error('Start MongoDB Community Edition and check MONGODB_URI in .env.');
  }
  process.exitCode = 1;
});
