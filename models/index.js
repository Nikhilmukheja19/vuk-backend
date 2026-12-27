// Shape of the data saved in MongoDB
import mongoose from 'mongoose';
const { Schema, model } = mongoose,
  t = { timestamps: true };
export const User = model(
  'User',
  new Schema(
    {
      name: String,
      email: { type: String, unique: true },
      phone: String,
      password: String,
      role: String,
    },
    t,
  ),
);
export const Product = model(
  'Product',
  new Schema(
    {
      name: { type: String, required: true },
      slug: { type: String, unique: true },
      description: String,
      price: { type: Number, required: true, min: 100 },
      images: [String],
      colors: [String],
      category: String,
      stock: { type: Number, min: 0, default: 0 },
      isActive: { type: Boolean, default: true },
    },
    t,
  ),
);
export const Order = model(
  'Order',
  new Schema(
    {
      orderNumber: { type: String, unique: true },
      checkoutKey: { type: String, unique: true },
      customer: {
        name: String,
        phone: String,
        email: String,
        house: String,
        street: String,
        city: String,
        state: String,
        pin: String,
      },
      products: [
        {
          product: { type: Schema.Types.ObjectId, ref: 'Product' },
          name: String,
          price: Number,
          qty: Number,
          size: String,
          color: String,
        },
      ],
      subtotal: Number,
      advanceAmount: Number,
      remainingAmount: Number,
      paymentStatus: { type: String, default: 'Pending' },
      orderStatus: { type: String, default: 'Pending Payment' },
      razorpayOrderId: String,
      razorpayPaymentId: String,
      paymentSignature: String,
    },
    t,
  ),
);
export const Subscriber = model(
  'Subscriber',
  new Schema({ email: { type: String, unique: true } }, t),
);
