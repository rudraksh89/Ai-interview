import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import AuthModel from '../components/AuthModel';
import { setuserData } from '../redux/userSlice';
import {
  FaCheck,
  FaBolt,
  FaCrown,
  FaShieldAlt,
  FaRocket,
  FaCheckCircle,
  FaExclamationCircle,
  FaReceipt,
} from 'react-icons/fa';
import { BsCoin, BsStars } from 'react-icons/bs';
import { HiSparkles } from 'react-icons/hi';

const ServerUrl = import.meta.env.VITE_SERVER_URL || 'http://localhost:4000';

const PLANS = [
  {
    id: 'free',
    name: 'Free Starter',
    badge: 'On Sign Up',
    price: 0,
    credits: 500,
    interviews: 10,
    description: 'Try out AI mock interviews right after creating your account.',
    icon: <FaRocket className="text-gray-600 text-xl" />,
    features: [
      '500 free credits on registration',
      'Up to 10 AI mock interviews',
      'Voice & text interview support',
      'Resume PDF auto-analysis',
      'Question-wise performance report',
    ],
    popular: false,
    isFree: true,
  },
  {
    id: 'starter',
    name: 'Starter Pack',
    badge: 'Quick Top-Up',
    price: 199,
    credits: 500,
    interviews: 10,
    description: 'Great for refreshing before upcoming HR or technical rounds.',
    icon: <FaBolt className="text-emerald-600 text-xl" />,
    features: [
      '500 instant credits added',
      '10 full AI mock interviews',
      'Technical & HR interview modes',
      'Confidence, clarity & correctness scores',
      'Credits never expire',
    ],
    popular: false,
    isFree: false,
  },
  {
    id: 'pro',
    name: 'Pro Pack',
    badge: 'Most Popular',
    price: 499,
    credits: 1500,
    interviews: 30,
    description: 'Best value for consistent interview prep across multiple roles.',
    icon: <BsStars className="text-white text-xl" />,
    features: [
      '1,500 instant credits added',
      '30 full AI mock interviews',
      'Resume-tailored adaptive questions',
      'Detailed analytics & history tracking',
      'Save 17% per interview vs Starter',
    ],
    popular: true,
    isFree: false,
  },
  {
    id: 'elite',
    name: 'Elite Career',
    badge: 'Best Value',
    price: 999,
    credits: 3500,
    interviews: 70,
    description: 'Maximum practice runway for intensive placement & job hunts.',
    icon: <FaCrown className="text-amber-500 text-xl" />,
    features: [
      '3,500 instant credits added',
      '70 full AI mock interviews',
      'Lowest cost per credit (Save 28%)',
      'Unlimited interview history & reports',
      'Credits never expire',
    ],
    popular: false,
    isFree: false,
  },
];

const loadRazorpayScript = () => {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
};

const Pricing = () => {
  const { userData } = useSelector((state) => state.user);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const [showAuth, setShowAuth] = useState(false);
  const [loadingPlan, setLoadingPlan] = useState(null);
  const [statusMsg, setStatusMsg] = useState(null); // { type: 'success' | 'error', text: string }
  const [payments, setPayments] = useState([]);

  useEffect(() => {
    if (!userData) {
      setPayments([]);
      return;
    }
    const fetchPayments = async () => {
      try {
        const res = await axios.get(`${ServerUrl}/api/payment/history`, {
          withCredentials: true,
        });
        setPayments(res.data.payments || []);
      } catch (err) {
        console.error('Failed to fetch payment history:', err);
      }
    };
    fetchPayments();
  }, [userData]);

  const handlePurchase = async (plan) => {
    if (plan.isFree) {
      if (!userData) {
        setShowAuth(true);
        return;
      }
      navigate('/interview');
      return;
    }

    if (!userData) {
      setShowAuth(true);
      return;
    }

    setStatusMsg(null);
    setLoadingPlan(plan.id);

    try {
      const sdkLoaded = await loadRazorpayScript();
      if (!sdkLoaded) {
        setStatusMsg({
          type: 'error',
          text: 'Failed to load Razorpay checkout SDK. Please check your internet connection.',
        });
        setLoadingPlan(null);
        return;
      }

      const orderRes = await axios.post(
        `${ServerUrl}/api/payment/create-order`,
        { planId: plan.id },
        { withCredentials: true }
      );

      const { order, keyId } = orderRes.data;

      const options = {
        key: keyId,
        amount: order.amount,
        currency: order.currency,
        name: 'InterviewIQ.AI',
        description: `${plan.name} — ${plan.credits.toLocaleString()} Credits`,
        order_id: order.id,
        prefill: {
          name: userData?.name || '',
          email: userData?.email || '',
        },
        theme: {
          color: '#059669',
        },
        modal: {
          ondismiss: () => {
            setLoadingPlan(null);
          },
        },
        handler: async (response) => {
          try {
            const verifyRes = await axios.post(
              `${ServerUrl}/api/payment/verify-payment`,
              {
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
              },
              { withCredentials: true }
            );

            if (verifyRes.data.user) {
              dispatch(setuserData(verifyRes.data.user));
            }

            setStatusMsg({
              type: 'success',
              text: `Payment successful! ${verifyRes.data.creditsAdded} credits have been added to your account.`,
            });

            // Refresh purchase history
            const histRes = await axios.get(`${ServerUrl}/api/payment/history`, {
              withCredentials: true,
            });
            setPayments(histRes.data.payments || []);
          } catch (verifyErr) {
            console.error('Verification failed:', verifyErr);
            setStatusMsg({
              type: 'error',
              text:
                verifyErr.response?.data?.message ||
                'Payment verification failed. Please contact support if amount was deducted.',
            });
          } finally {
            setLoadingPlan(null);
          }
        },
      };

      const razorpayInstance = new window.Razorpay(options);
      razorpayInstance.on('payment.failed', (resp) => {
        setStatusMsg({
          type: 'error',
          text: resp.error?.description || 'Payment failed. Please try again.',
        });
        setLoadingPlan(null);
      });

      razorpayInstance.open();
    } catch (error) {
      console.error('Order creation error:', error);
      setStatusMsg({
        type: 'error',
        text: error.response?.data?.message || 'Unable to initiate payment. Please try again.',
      });
      setLoadingPlan(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#f3f3f3] flex flex-col">
      <Navbar />

      <div className="flex-1 max-w-6xl w-full mx-auto px-4 py-14 space-y-12">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="text-center space-y-4"
        >
          <div className="inline-flex items-center gap-2 bg-green-50 border border-green-200 text-green-700 text-sm px-4 py-1.5 rounded-full font-medium">
            <HiSparkles size={16} />
            Simple, Pay-As-You-Practice Credits
          </div>

          <h1 className="text-4xl md:text-5xl font-semibold text-gray-900 leading-tight">
            Upgrade Your Interview{' '}
            <span className="bg-green-100 text-green-700 px-4 py-0.5 rounded-full inline-block">
              Credits
            </span>
          </h1>

          <p className="text-gray-500 max-w-2xl mx-auto text-base md:text-lg">
            Each AI mock interview uses <span className="font-semibold text-gray-800">50 credits</span>.
            Buy credits once and practice anytime — your credits never expire.
          </p>

          {userData && (
            <div className="inline-flex items-center gap-2 bg-white border border-gray-200 shadow-sm px-5 py-2.5 rounded-full text-sm text-gray-700">
              <BsCoin className="text-amber-500 text-lg" />
              Current Balance:{' '}
              <span className="font-bold text-emerald-600">
                {userData.credits ?? 0} Credits
              </span>
              <span className="text-gray-400">
                ({Math.floor((userData.credits ?? 0) / 50)} interviews)
              </span>
            </div>
          )}
        </motion.div>

        {/* Status Notification */}
        <AnimatePresence>
          {statusMsg && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className={`max-w-2xl mx-auto rounded-2xl p-4 border flex items-center justify-between gap-4 ${
                statusMsg.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-red-50 border-red-200 text-red-700'
              }`}
            >
              <div className="flex items-center gap-3 text-sm font-medium">
                {statusMsg.type === 'success' ? (
                  <FaCheckCircle className="text-emerald-600 text-lg shrink-0" />
                ) : (
                  <FaExclamationCircle className="text-red-500 text-lg shrink-0" />
                )}
                <span>{statusMsg.text}</span>
              </div>
              {statusMsg.type === 'success' && (
                <button
                  onClick={() => navigate('/interview')}
                  className="bg-emerald-600 text-white text-xs font-semibold px-4 py-2 rounded-full hover:bg-emerald-700 transition shrink-0 cursor-pointer"
                >
                  Start Interview
                </button>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Pricing Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 items-stretch">
          {PLANS.map((plan, index) => {
            const isLoading = loadingPlan === plan.id;
            return (
              <motion.div
                key={plan.id}
                initial={{ opacity: 0, y: 25 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.08, duration: 0.4 }}
                whileHover={{ y: -4 }}
                className={`relative rounded-3xl p-7 flex flex-col justify-between transition-all ${
                  plan.popular
                    ? 'bg-gray-900 text-white border-2 border-emerald-500 shadow-2xl'
                    : 'bg-white text-gray-800 border border-gray-200 shadow-sm hover:shadow-xl'
                }`}
              >
                {plan.popular && (
                  <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-emerald-500 text-white text-xs font-semibold px-4 py-1 rounded-full shadow-md">
                    {plan.badge}
                  </span>
                )}

                <div>
                  {/* Icon & Badge */}
                  <div className="flex items-center justify-between mb-5">
                    <div
                      className={`w-12 h-12 rounded-2xl flex items-center justify-center ${
                        plan.popular ? 'bg-emerald-500' : 'bg-green-50'
                      }`}
                    >
                      {plan.icon}
                    </div>
                    {!plan.popular && (
                      <span className="text-xs font-semibold px-3 py-1 rounded-full bg-gray-100 text-gray-600">
                        {plan.badge}
                      </span>
                    )}
                  </div>

                  {/* Title & Desc */}
                  <h3 className="text-xl font-bold mb-1.5">{plan.name}</h3>
                  <p
                    className={`text-xs leading-relaxed mb-5 ${
                      plan.popular ? 'text-gray-300' : 'text-gray-500'
                    }`}
                  >
                    {plan.description}
                  </p>

                  {/* Price */}
                  <div className="mb-4">
                    <div className="flex items-baseline gap-1">
                      <span className="text-4xl font-bold">₹{plan.price}</span>
                      <span
                        className={`text-xs ${
                          plan.popular ? 'text-gray-400' : 'text-gray-400'
                        }`}
                      >
                        {plan.isFree ? '/ forever' : '/ one-time'}
                      </span>
                    </div>
                  </div>

                  {/* Credit Highlight Pill */}
                  <div
                    className={`rounded-2xl px-4 py-3 mb-6 flex items-center justify-between ${
                      plan.popular
                        ? 'bg-white/10 border border-white/10'
                        : 'bg-emerald-50 border border-emerald-100'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <BsCoin
                        className={plan.popular ? 'text-amber-400' : 'text-emerald-600'}
                      />
                      <span
                        className={`text-sm font-bold ${
                          plan.popular ? 'text-white' : 'text-emerald-800'
                        }`}
                      >
                        {plan.credits.toLocaleString()} Credits
                      </span>
                    </div>
                    <span
                      className={`text-xs font-medium ${
                        plan.popular ? 'text-emerald-300' : 'text-emerald-600'
                      }`}
                    >
                      {plan.interviews} interviews
                    </span>
                  </div>

                  {/* Features */}
                  <ul className="space-y-3 mb-8">
                    {plan.features.map((feat, i) => (
                      <li key={i} className="flex items-start gap-2.5 text-sm">
                        <FaCheck
                          className={`mt-1 shrink-0 text-xs ${
                            plan.popular ? 'text-emerald-400' : 'text-emerald-600'
                          }`}
                        />
                        <span className={plan.popular ? 'text-gray-200' : 'text-gray-600'}>
                          {feat}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* CTA Button */}
                <motion.button
                  onClick={() => handlePurchase(plan)}
                  disabled={loadingPlan !== null}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.97 }}
                  className={`w-full py-3.5 rounded-full font-semibold text-sm transition cursor-pointer disabled:opacity-60 ${
                    plan.popular
                      ? 'bg-emerald-500 hover:bg-emerald-400 text-white shadow-lg'
                      : plan.isFree
                        ? 'bg-gray-100 hover:bg-gray-200 text-gray-800'
                        : 'bg-black hover:opacity-90 text-white shadow-md'
                  }`}
                >
                  {isLoading
                    ? 'Processing...'
                    : plan.isFree
                      ? userData
                        ? 'Start Practicing'
                        : 'Get Started Free'
                      : `Buy ${plan.credits.toLocaleString()} Credits`}
                </motion.button>
              </motion.div>
            );
          })}
        </div>

        {/* Security & Trust Strip */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="bg-white rounded-3xl border border-gray-200 p-6 md:p-8 flex flex-col md:flex-row items-center justify-between gap-6"
        >
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
              <FaShieldAlt className="text-xl" />
            </div>
            <div>
              <h3 className="font-semibold text-gray-900">
                100% Secure Payments via Razorpay
              </h3>
              <p className="text-sm text-gray-500">
                Supports UPI, Credit/Debit Cards, NetBanking & Wallets with HMAC-SHA256 server verification.
              </p>
            </div>
          </div>
          <div className="text-xs font-medium text-gray-500 bg-gray-100 px-4 py-2 rounded-full shrink-0">
            50 Credits = 1 Complete 5-Question Interview
          </div>
        </motion.div>

        {/* Recent Purchases (when logged in and has history) */}
        {userData && payments.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-3xl border border-gray-200 p-6 md:p-8 space-y-4"
          >
            <h3 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
              <FaReceipt className="text-emerald-600" />
              Recent Credit Purchases
            </h3>
            <div className="divide-y divide-gray-100">
              {payments.map((p) => (
                <div
                  key={p._id}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm"
                >
                  <div>
                    <p className="font-semibold text-gray-800">
                      {p.planName}{' '}
                      <span className="text-emerald-600 font-medium">
                        (+{p.credits} credits)
                      </span>
                    </p>
                    <p className="text-xs text-gray-400">
                      Payment ID: {p.razorpayPaymentId || p.razorpayOrderId}
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-xs text-gray-400">
                      {new Date(p.createdAt).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </span>
                    <span className="font-bold text-gray-800">₹{p.amount}</span>
                    <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-medium">
                      Paid
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </div>

      {showAuth && <AuthModel onclose={() => setShowAuth(false)} />}
      <Footer />
    </div>
  );
};

export default Pricing;
