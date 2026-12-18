import crypto from "crypto";
import razorpay from "../services/razorpay.service.js";
import Payment from "../models/payment.model.js";
import User from "../models/user.model.js";

const PLANS = {
  starter: {
    id: "starter",
    name: "Starter Pack",
    price: 199,
    credits: 500,
  },
  pro: {
    id: "pro",
    name: "Pro Pack",
    price: 499,
    credits: 1500,
  },
  elite: {
    id: "elite",
    name: "Elite Career Pack",
    price: 999,
    credits: 3500,
  },
};

export const createOrder = async (req, res) => {
  try {
    const { planId } = req.body;
    const plan = PLANS[planId];

    if (!plan) {
      return res.status(400).json({ message: "Invalid plan selected" });
    }

    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const options = {
      amount: plan.price * 100, // paise
      currency: "INR",
      receipt: `rcpt_${Date.now()}_${req.userId.toString().slice(-6)}`,
      notes: {
        userId: req.userId.toString(),
        planId: plan.id,
        credits: String(plan.credits),
      },
    };

    const order = await razorpay.orders.create(options);

    await Payment.create({
      userId: req.userId,
      planId: plan.id,
      planName: plan.name,
      amount: plan.price,
      credits: plan.credits,
      razorpayOrderId: order.id,
      status: "created",
    });

    return res.status(200).json({
      order,
      keyId: process.env.RAZORPAY_KEY_ID,
      plan,
    });
  } catch (error) {
    console.error("Create Order Error:", error);
    return res.status(500).json({
      message: "Failed to create Razorpay order",
      error: error.message,
    });
  }
};

export const verifyPayment = async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({ message: "Missing Razorpay payment details" });
    }

    const payment = await Payment.findOne({
      razorpayOrderId: razorpay_order_id,
      userId: req.userId,
    });

    if (!payment) {
      return res.status(404).json({ message: "Payment record not found" });
    }

    if (payment.status === "paid") {
      const existingUser = await User.findById(req.userId);
      return res.status(200).json({
        message: "Payment already verified",
        user: existingUser,
        creditsAdded: 0,
      });
    }

    const secret = process.env.RAZORPAY_KEY_SECRET || process.env.RAZORPAY_SECRET_KEY;
    const body = `${razorpay_order_id}|${razorpay_payment_id}`;
    const expectedSignature = crypto
      .createHmac("sha256", secret)
      .update(body)
      .digest("hex");

    const expectedBuf = Buffer.from(expectedSignature, "utf8");
    const receivedBuf = Buffer.from(razorpay_signature, "utf8");
    const isAuthentic =
      expectedBuf.length === receivedBuf.length &&
      crypto.timingSafeEqual(expectedBuf, receivedBuf);

    if (!isAuthentic) {
      payment.status = "failed";
      await payment.save();
      return res.status(400).json({ message: "Invalid payment signature" });
    }

    payment.status = "paid";
    payment.razorpayPaymentId = razorpay_payment_id;
    payment.razorpaySignature = razorpay_signature;
    await payment.save();

    const updatedUser = await User.findByIdAndUpdate(
      req.userId,
      { $inc: { credits: payment.credits } },
      { new: true }
    );

    return res.status(200).json({
      message: "Payment verified and credits added",
      user: updatedUser,
      creditsAdded: payment.credits,
    });
  } catch (error) {
    console.error("Verify Payment Error:", error);
    return res.status(500).json({
      message: "Failed to verify payment",
      error: error.message,
    });
  }
};

export const getPaymentHistory = async (req, res) => {
  try {
    const payments = await Payment.find({
      userId: req.userId,
      status: "paid",
    }).sort({ createdAt: -1 });

    return res.status(200).json({ payments });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to fetch payment history",
      error: error.message,
    });
  }
};
