// List of all API addresses. "admin" means login is required
import { Router } from 'express';
import { body } from 'express-validator';
import rateLimit from 'express-rate-limit';
import { adminLogin } from '../controllers/auth.js';
import { User, Product, Order, Subscriber } from '../models/index.js';
import { admin, valid } from '../middleware/index.js';
import { createOrder, verify } from '../controllers/payments.js';
const r = Router(),
  limit = rateLimit({ windowMs: 15 * 60e3, limit: 20 });
const pick = (b) =>
  Object.fromEntries(
    ['name', 'slug', 'description', 'price', 'images', 'category', 'stock', 'isActive']
      .filter((k) => k in b)
      .map((k) => [k, b[k]]),
  );
r.post('/auth/admin/login', limit, adminLogin);
r.get('/auth/admin/profile', admin, async (req, res) =>
  res.json(await User.findById(req.user.id).select('-password')),
);
r.get('/products', async (req, res) => res.json(await Product.find({ isActive: true })));
r.get('/products/:id', async (req, res) => {
  const p = await Product.findOne({ _id: req.params.id, isActive: true });
  p ? res.json(p) : res.sendStatus(404);
});
r.post('/products', admin, async (req, res) =>
  res.json(await Product.create(pick(req.body))),
);
r.put('/products/:id', admin, async (req, res) =>
  res.json(
    await Product.findByIdAndUpdate(req.params.id, pick(req.body), {
      new: true,
      runValidators: true,
    }),
  ),
);
r.delete('/products/:id', admin, async (req, res) => {
  await Product.findByIdAndDelete(req.params.id);
  res.json({});
});
r.post(
  '/payments/create-order',
  limit,
  body([
    'customer.name',
    'customer.house',
    'customer.street',
    'customer.city',
    'customer.state',
  ])
    .trim()
    .notEmpty(),
  body('customer.email').isEmail(),
  body('customer.phone').matches(/^[6-9]\d{9}$/),
  body('customer.pin').matches(/^[1-9]\d{5}$/),
  body('items').isArray({ min: 1, max: 20 }),
  body('items.*.qty').isInt({ min: 1, max: 10 }).toInt(),
  body('items.*.size').isIn(['S', 'M', 'L', 'XL']),
  body('checkoutKey').isLength({ min: 8 }),
  valid,
  createOrder,
);
r.post('/payments/verify', limit, verify);
r.post('/subscribe', limit, body('email').isEmail(), valid, async (req, res) => {
  await Subscriber.updateOne({ email: req.body.email }, {}, { upsert: true });
  res.json({});
});
r.get('/admin/products', admin, async (req, res) => res.json(await Product.find()));
r.get('/admin/orders', admin, async (req, res) =>
  res.json(await Order.find().sort('-createdAt').select('-paymentSignature')),
);
r.patch(
  '/orders/:id/status',
  admin,
  body('status').isIn([
    'Pending Payment',
    'Confirmed',
    'Processing',
    'Shipped',
    'Delivered',
    'Cancelled',
  ]),
  valid,
  async (req, res) => {
    const o = await Order.findById(req.params.id);
    if (!o) return res.sendStatus(404);
    if (
      o.paymentStatus !== 'Paid' &&
      !['Pending Payment', 'Cancelled'].includes(req.body.status)
    )
      return res.status(400).json({ message: 'Advance not paid yet' });
    o.orderStatus = req.body.status;
    await o.save();
    res.json(o);
  },
);
export default r;
