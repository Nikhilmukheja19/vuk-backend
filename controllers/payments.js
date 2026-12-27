// Creates the Rs 100 payment and checks that it is genuine
import { Order, Product } from '../models/index.js';
import { razorpay, signed, confirm } from '../services/payment.js';
export async function createOrder(req, res) {
  const { customer: c, items, checkoutKey } = req.body;
  if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET)
    return res.status(503).json({ message: 'Payments are not set up yet' });
  let o = await Order.findOne({ checkoutKey: String(checkoutKey) });
  if (o?.paymentStatus === 'Paid')
    return res.status(409).json({ message: 'This booking is already paid' });
  const customer = Object.fromEntries(
    ['name', 'phone', 'email', 'house', 'street', 'city', 'state', 'pin'].map((k) => [
      k,
      String(c[k]),
    ]),
  );
  if (!o) {
    const products = [];
    for (const i of items) {
      const p = await Product.findOne({ _id: String(i.id), isActive: true });
      const total = items.filter((x) => x.id === i.id).reduce((s, x) => s + x.qty, 0);
      if (!p || p.stock < total)
        return res.status(400).json({ message: 'An item in your cart is unavailable' });
      if (p.colors.length && !p.colors.includes(i.color)) {
        return res.status(400).json({ message: 'Please choose a colour again' });
      }
      products.push({
        color: i.color,
        product: p._id,
        name: p.name,
        price: p.price,
        qty: i.qty,
        size: i.size,
      });
    }
    const subtotal = products.reduce((s, p) => s + p.price * p.qty, 0);
    const orderNumber =
      'VUK-' + Date.now().toString(36).toUpperCase() + Math.floor(Math.random() * 1000);
    const rz = await razorpay().orders.create({
      amount: 10000,
      currency: 'INR',
      receipt: orderNumber,
    });
    o = await Order.create({
      orderNumber,
      checkoutKey,
      customer,
      products,
      subtotal,
      advanceAmount: 100,
      remainingAmount: subtotal - 100,
      razorpayOrderId: rz.id,
    });
  } else {
    o.customer = customer;
    await o.save();
  }
  res.json({
    key: process.env.RAZORPAY_KEY_ID,
    orderId: o.razorpayOrderId,
    amount: 10000,
    total: o.subtotal,
  });
}
export async function verify(req, res) {
  const {
    razorpay_order_id: oid,
    razorpay_payment_id: pid,
    razorpay_signature: sig,
  } = req.body;
  if (!signed(`${oid}|${pid}`, sig, process.env.RAZORPAY_KEY_SECRET))
    return res.status(400).json({ message: 'Payment verification failed' });
  const o = await confirm(String(oid), { razorpayPaymentId: pid, paymentSignature: sig });
  if (!o) return res.status(404).json({ message: 'Order not found' });
  res.json({
    orderNumber: o.orderNumber,
    advance: o.advanceAmount,
    remaining: o.remainingAmount,
  });
}
export async function webhook(req, res) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret || !signed(req.body, req.headers['x-razorpay-signature'], secret))
    return res.sendStatus(400);
  const e = JSON.parse(req.body),
    p = e.payload?.payment?.entity;
  if (e.event === 'payment.captured')
    await confirm(p.order_id, { razorpayPaymentId: p.id });
  res.sendStatus(200);
}
