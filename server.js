// Starts the backend and connects to MongoDB
import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import routes from './routes/index.js';
import bcrypt from 'bcryptjs';
import { User } from './models/index.js';
import { webhook } from './controllers/payments.js';
for (const k of ['MONGO_URI', 'JWT_SECRET'])
  if (!process.env[k]) throw new Error(`Missing ${k} in .env`);
const app = express();
app.set('trust proxy', 1);
app.use(cors({ origin: process.env.CLIENT_URL }));
app.post('/api/payments/webhook', express.raw({ type: 'application/json' }), webhook);
app.use(express.json({ limit: '50kb' }));
app.use('/api', routes);
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ message: 'Something went wrong' });
});
await mongoose.connect(process.env.MONGO_URI);
// Create the admin account from the settings, if possible
const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD;

if (email && password && password.length >= 10) {
  await User.updateOne(
    { email: email },
    { name: 'Admin', role: 'admin', password: await bcrypt.hash(password, 12) },
    { upsert: true }, // create it if it does not exist
  );
  console.log('Admin account is ready');
}
app.listen(5000, () => console.log('API on http://localhost:5000'));
