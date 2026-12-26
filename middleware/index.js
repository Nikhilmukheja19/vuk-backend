// Checks that run before a request: admin login and form values
import jwt from 'jsonwebtoken';
import { validationResult } from 'express-validator';
export const admin = (req, res, next) => {
  try {
    const u = jwt.verify(
      (req.headers.authorization || '').slice(7),
      process.env.JWT_SECRET,
    );
    if (u.role !== 'admin') throw 0;
    req.user = u;
    next();
  } catch {
    res.status(401).json({ message: 'Please log in' });
  }
};
export const valid = (req, res, next) => {
  const e = validationResult(req);
  e.isEmpty()
    ? next()
    : res.status(400).json({
        message: `Check: ${e
          .array()
          .map((x) => x.path)
          .join(', ')}`,
      });
};
