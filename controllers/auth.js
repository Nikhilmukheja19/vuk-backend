import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from '../models/index.js';

// Runs when the admin clicks "Log in"
export async function adminLogin(req, res) {
  // 1. Read what was typed in the form
  const email = String(req.body.email).trim().toLowerCase();
  const password = String(req.body.password);

  // 2. Find the admin with this email in the database
  const user = await User.findOne({ email: email, role: 'admin' });
  if (!user) {
    return res
      .status(401)
      .json({ message: 'No admin with this email. Did you run "npm run seed"?' });
  }

  // 3. Compare the typed password with the saved (hashed) password
  const isCorrect = await bcrypt.compare(password, user.password);
  if (!isCorrect) {
    return res.status(401).json({ message: 'Wrong password' });
  }

  // 4. Give the browser a token that proves it is logged in (valid for 8 hours)
  const token = jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: '8h',
  });
  res.json({ token: token });
}
