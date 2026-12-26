// Payment helper functions
import crypto from 'crypto';
import Razorpay from 'razorpay';
import { Order, Product } from '../models/index.js';
export const razorpay = () =>
  new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
  });
export const signed = (data, sig, secret) => {
  const a = Buffer.from(crypto.createHmac('sha256', secret).update(data).digest('hex')),
    b = Buffer.from(String(sig));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
};
// atomic, so verify + webhook reduce stock only once
export async function confirm(razorpayOrderId, extra) {
  const o = await Order.findOneAndUpdate(
    { razorpayOrderId, paymentStatus: { $ne: 'Paid' } },
    { ...extra, paymentStatus: 'Paid', orderStatus: 'Confirmed' },
    { new: true },
  );
  if (o)
    for (const i of o.products)
      await Product.updateOne(
        { _id: i.product, stock: { $gte: i.qty } },
        { $inc: { stock: -i.qty } },
      );
  return o || Order.findOne({ razorpayOrderId });
}
