// Creates the admin account and the first 3 products
import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { User, Product } from '../models/index.js';
const { ADMIN_EMAIL: email, ADMIN_PASSWORD: pw, MONGO_URI } = process.env;
if (!email || !pw || pw.length < 10)
  throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD (10+ characters)');
await mongoose.connect(MONGO_URI);
await User.updateOne(
  { email: email.toLowerCase() },
  { name: 'Admin', role: 'admin', password: await bcrypt.hash(pw, 12) },
  { upsert: true },
);
for (const c of ['black', 'cream', 'olive'])
  await Product.updateOne(
    { slug: `signature-${c}` },
    {
      $setOnInsert: {
        name: `The Signature - ${c}`,
        description: 'A timeless silhouette with the VuK touch.',
        price: 1099,
        images: [`/products/${c}.jpg`],
        category: 'T-shirt',
        stock: 100,
      },
    },
    { upsert: true },
  );
console.log(
  `Ready. Log in at /admin with ${email} and the ADMIN_PASSWORD from server/.env`,
);
await mongoose.disconnect();
