// Starts the backend and connects to MongoDB
import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import routes from './routes/index.js';
import { webhook } from './controllers/payments.js';
for (const k of ['MONGO_URI', 'JWT_SECRET'])
  if (!process.env[k]) throw new Error(`Missing ${k} in .env`);
const app = express();
app.use(cors({ origin: process.env.CLIENT_URL }));
app.post('/api/payments/webhook', express.raw({ type: 'application/json' }), webhook);
app.use(express.json({ limit: '50kb' }));
app.use('/api', routes);
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ message: 'Something went wrong' });
});
await mongoose.connect(process.env.MONGO_URI);
app.listen(5000, () => console.log('API on http://localhost:5000'));
