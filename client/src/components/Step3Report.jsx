import React, { useRef } from 'react';
import { motion } from 'motion/react';
import { useNavigate } from 'react-router-dom';
import {
  FaTrophy,
  FaComments,
  FaBrain,
  FaCheckCircle,
  FaArrowRight,
  FaHome,
  FaRedo,
  FaStar,
  FaChevronDown,
  FaChevronUp,
} from 'react-icons/fa';
import { BsBarChart } from 'react-icons/bs';

/* ──────────────────────────────────────────────
   Score Ring — animated SVG circle
   ────────────────────────────────────────────── */
const ScoreRing = ({ value, max = 10, size = 140, label, color }) => {
  const radius = (size - 16) / 2;
  const circumference = 2 * Math.PI * radius;
  const pct = max > 0 ? value / max : 0;
  const offset = circumference * (1 - pct);

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative" style={{ width: size, height: size }}>
        <svg className="w-full h-full -rotate-90" viewBox={`0 0 ${size} ${size}`}>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="#e5e7eb"
            strokeWidth="10"
          />
          <motion.circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset: offset }}
            transition={{ duration: 1.2, ease: 'easeOut' }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-3xl font-bold" style={{ color }}>
            {value}
          </span>
          <span className="text-xs text-gray-400">/ {max}</span>
        </div>
      </div>
      <span className="text-sm font-medium text-gray-600">{label}</span>
    </div>
  );
};

/* ──────────────────────────────────────────────
   Metric Bar — horizontal progress
   ────────────────────────────────────────────── */
const MetricBar = ({ label, value, max = 10, color, icon }) => {
  const pct = max > 0 ? (value / max) * 100 : 0;
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm font-medium text-gray-700">
          {icon}
          {label}
        </div>
        <span className="text-sm font-semibold" style={{ color }}>
          {value} / {max}
        </span>
      </div>
      <div className="h-2.5 bg-gray-100 rounded-full overflow-hidden">
        <motion.div
          className="h-full rounded-full"
          style={{ backgroundColor: color }}
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 1, ease: 'easeOut' }}
        />
      </div>
    </div>
  );
};

/* ──────────────────────────────────────────────
   Grade helper
   ────────────────────────────────────────────── */
const getGrade = (score) => {
  if (score >= 9) return { grade: 'A+', text: 'Outstanding Performance!', color: '#059669', bg: 'bg-emerald-50' };
  if (score >= 8) return { grade: 'A', text: 'Excellent Work!', color: '#10b981', bg: 'bg-emerald-50' };
  if (score >= 7) return { grade: 'B+', text: 'Great Job!', color: '#22c55e', bg: 'bg-green-50' };
  if (score >= 6) return { grade: 'B', text: 'Good Performance', color: '#84cc16', bg: 'bg-lime-50' };
  if (score >= 5) return { grade: 'C', text: 'Average — Room to Improve', color: '#eab308', bg: 'bg-yellow-50' };
  if (score >= 3) return { grade: 'D', text: 'Needs Improvement', color: '#f97316', bg: 'bg-orange-50' };
  return { grade: 'F', text: 'Keep Practicing!', color: '#ef4444', bg: 'bg-red-50' };
};

/* ──────────────────────────────────────────────
   Question Accordion
   ────────────────────────────────────────────── */
const QuestionCard = ({ q, index }) => {
  const [open, setOpen] = React.useState(false);
  const diffColor =
    q.difficulty === 'easy'
      ? 'bg-green-100 text-green-700'
      : q.difficulty === 'medium'
        ? 'bg-yellow-100 text-yellow-700'
        : 'bg-red-100 text-red-700';

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.1 * index, duration: 0.3 }}
      className="border border-gray-200 rounded-2xl overflow-hidden bg-white"
    >
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between p-5 text-left hover:bg-gray-50 transition"
      >
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <div
            className={`w-9 h-9 rounded-xl flex items-center justify-center text-sm font-bold ${
              q.score >= 7
                ? 'bg-emerald-100 text-emerald-700'
                : q.score >= 4
                  ? 'bg-yellow-100 text-yellow-700'
                  : 'bg-red-100 text-red-700'
            }`}
          >
            {q.score}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-gray-800 truncate">
              Q{index + 1}. {q.question}
            </p>
          </div>
          {q.difficulty && (
            <span className={`text-xs px-2.5 py-0.5 rounded-full font-medium ${diffColor} hidden sm:inline-block`}>
              {q.difficulty}
            </span>
          )}
        </div>
        {open ? (
          <FaChevronUp className="text-gray-400 ml-3 shrink-0" />
        ) : (
          <FaChevronDown className="text-gray-400 ml-3 shrink-0" />
        )}
      </button>

      {open && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          transition={{ duration: 0.25 }}
          className="px-5 pb-5 space-y-4"
        >
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-blue-50 rounded-xl p-3 text-center">
              <p className="text-xs text-blue-500 mb-1">Confidence</p>
              <p className="text-lg font-bold text-blue-700">{q.confidence}/10</p>
            </div>
            <div className="bg-purple-50 rounded-xl p-3 text-center">
              <p className="text-xs text-purple-500 mb-1">Communication</p>
              <p className="text-lg font-bold text-purple-700">{q.communication}/10</p>
            </div>
            <div className="bg-emerald-50 rounded-xl p-3 text-center">
              <p className="text-xs text-emerald-500 mb-1">Correctness</p>
              <p className="text-lg font-bold text-emerald-700">{q.correctness}/10</p>
            </div>
          </div>

          {q.feedback && (
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
              <p className="text-xs text-gray-500 mb-1 font-medium">💡 Feedback</p>
              <p className="text-sm text-gray-700">{q.feedback}</p>
            </div>
          )}
        </motion.div>
      )}
    </motion.div>
  );
};

/* ──────────────────────────────────────────────
   MAIN COMPONENT
   ────────────────────────────────────────────── */
const Step3Report = ({ report }) => {
  const navigate = useNavigate();

  const {
    finalScore = 0,
    confidence = 0,
    communication = 0,
    correctness = 0,
    questionWiseScore = [],
  } = report || {};

  const grade = getGrade(finalScore);

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-white to-teal-50 py-10 px-4">
      <div className="max-w-4xl mx-auto space-y-8">

        {/* ── Header ── */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="text-center"
        >
          <div className="inline-flex items-center gap-2 bg-emerald-100 text-emerald-700 px-4 py-1.5 rounded-full text-sm font-medium mb-4">
            <FaTrophy />
            Interview Completed
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold text-gray-800 mb-2">
            Your Performance Report
          </h1>
          <p className="text-gray-500">Here's how you performed across all dimensions</p>
        </motion.div>

        {/* ── Grade + Final Score Card ── */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2, duration: 0.5 }}
          className={`${grade.bg} border rounded-3xl p-8 text-center`}
          style={{ borderColor: grade.color + '33' }}
        >
          <div
            className="inline-flex items-center justify-center w-24 h-24 rounded-full text-white text-4xl font-bold mb-4 shadow-lg"
            style={{ backgroundColor: grade.color }}
          >
            {grade.grade}
          </div>
          <h2 className="text-2xl font-bold text-gray-800 mb-1">{grade.text}</h2>
          <p className="text-gray-500 text-sm">
            Final Score: <span className="font-semibold" style={{ color: grade.color }}>{finalScore}</span> / 10
          </p>
        </motion.div>

        {/* ── Score Rings ── */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35, duration: 0.5 }}
          className="bg-white rounded-3xl shadow-sm border border-gray-200 p-8"
        >
          <h3 className="text-lg font-semibold text-gray-800 mb-6 flex items-center gap-2">
            <BsBarChart className="text-emerald-600" />
            Score Breakdown
          </h3>
          <div className="flex flex-wrap justify-center gap-8">
            <ScoreRing value={finalScore} label="Final Score" color={grade.color} />
            <ScoreRing value={confidence} label="Confidence" color="#3b82f6" />
            <ScoreRing value={communication} label="Communication" color="#8b5cf6" />
            <ScoreRing value={correctness} label="Correctness" color="#10b981" />
          </div>
        </motion.div>

        {/* ── Metric Bars ── */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.45, duration: 0.5 }}
          className="bg-white rounded-3xl shadow-sm border border-gray-200 p-8 space-y-5"
        >
          <h3 className="text-lg font-semibold text-gray-800 mb-2">Detailed Metrics</h3>
          <MetricBar
            label="Confidence"
            value={confidence}
            color="#3b82f6"
            icon={<FaStar className="text-blue-500" />}
          />
          <MetricBar
            label="Communication"
            value={communication}
            color="#8b5cf6"
            icon={<FaComments className="text-purple-500" />}
          />
          <MetricBar
            label="Correctness"
            value={correctness}
            color="#10b981"
            icon={<FaBrain className="text-emerald-500" />}
          />
        </motion.div>

        {/* ── Question-wise Breakdown ── */}
        {questionWiseScore.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.55, duration: 0.5 }}
            className="space-y-4"
          >
            <h3 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
              <FaCheckCircle className="text-emerald-600" />
              Question-wise Breakdown
            </h3>
            <div className="space-y-3">
              {questionWiseScore.map((q, i) => (
                <QuestionCard key={i} q={q} index={i} />
              ))}
            </div>
          </motion.div>
        )}

        {/* ── Action Buttons ── */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.65, duration: 0.5 }}
          className="flex flex-col sm:flex-row justify-center gap-4 pt-4 pb-8"
        >
          <motion.button
            onClick={() => navigate('/')}
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            className="flex items-center justify-center gap-2 bg-gray-800 text-white px-8 py-3 rounded-xl font-semibold shadow-md hover:bg-gray-700 transition"
          >
            <FaHome />
            Go Home
          </motion.button>

          <motion.button
            onClick={() => navigate('/interview')}
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            className="flex items-center justify-center gap-2 bg-emerald-600 text-white px-8 py-3 rounded-xl font-semibold shadow-md hover:bg-emerald-700 transition"
          >
            <FaRedo />
            New Interview
          </motion.button>

          <motion.button
            onClick={() => navigate('/history')}
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            className="flex items-center justify-center gap-2 border border-gray-300 text-gray-700 px-8 py-3 rounded-xl font-semibold hover:bg-gray-50 transition"
          >
            View History
            <FaArrowRight />
          </motion.button>
        </motion.div>
      </div>
    </div>
  );
};

export default Step3Report;
