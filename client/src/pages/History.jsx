import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import axios from 'axios';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import {
  FaBriefcase,
  FaClock,
  FaChevronDown,
  FaChevronUp,
  FaStar,
  FaComments,
  FaBrain,
  FaCheckCircle,
  FaTrophy,
  FaTimesCircle,
  FaArrowRight,
  FaSearch,
  FaFilter,
} from 'react-icons/fa';
import { BsBarChart, BsRobot } from 'react-icons/bs';

const ServerUrl = import.meta.env.VITE_SERVER_URL || 'http://localhost:4000';

/* ──────────────── Grade helper ──────────────── */
const getGrade = (score) => {
  if (score >= 9) return { grade: 'A+', color: '#059669', bg: 'bg-emerald-100 text-emerald-700' };
  if (score >= 8) return { grade: 'A', color: '#10b981', bg: 'bg-emerald-100 text-emerald-700' };
  if (score >= 7) return { grade: 'B+', color: '#22c55e', bg: 'bg-green-100 text-green-700' };
  if (score >= 6) return { grade: 'B', color: '#84cc16', bg: 'bg-lime-100 text-lime-700' };
  if (score >= 5) return { grade: 'C', color: '#eab308', bg: 'bg-yellow-100 text-yellow-700' };
  if (score >= 3) return { grade: 'D', color: '#f97316', bg: 'bg-orange-100 text-orange-700' };
  return { grade: 'F', color: '#ef4444', bg: 'bg-red-100 text-red-700' };
};

/* ──────────────── Score Ring ──────────────── */
const ScoreRing = ({ value, max = 10, size = 100, color }) => {
  const radius = (size - 12) / 2;
  const circumference = 2 * Math.PI * radius;
  const pct = max > 0 ? value / max : 0;
  const offset = circumference * (1 - pct);

  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg className="w-full h-full -rotate-90" viewBox={`0 0 ${size} ${size}`}>
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="#e5e7eb" strokeWidth="8" />
        <motion.circle
          cx={size / 2} cy={size / 2} r={radius} fill="none" stroke={color} strokeWidth="8"
          strokeLinecap="round" strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 1, ease: 'easeOut' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-xl font-bold" style={{ color }}>{value}</span>
        <span className="text-[10px] text-gray-400">/ {max}</span>
      </div>
    </div>
  );
};

/* ──────────────── Interview Card ──────────────── */
const InterviewCard = ({ interview, index }) => {
  const [expanded, setExpanded] = useState(false);
  const grade = getGrade(interview.finalScore || 0);
  const date = new Date(interview.createdAt);
  const isCompleted = interview.status === 'Completed';

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.08, duration: 0.35 }}
      className="bg-white rounded-2xl border border-gray-200 shadow-sm hover:shadow-md transition-all overflow-hidden"
    >
      {/* Card Header */}
      <div
        onClick={() => setExpanded(!expanded)}
        className="flex items-center gap-4 p-5 cursor-pointer hover:bg-gray-50 transition"
      >
        {/* Grade Circle */}
        <div
          className={`w-12 h-12 rounded-xl flex items-center justify-center text-lg font-bold shrink-0 ${grade.bg}`}
        >
          {isCompleted ? grade.grade : '—'}
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <h3 className="text-base font-semibold text-gray-800 truncate">{interview.role}</h3>
            <span
              className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                interview.mode === 'Technical'
                  ? 'bg-blue-100 text-blue-700'
                  : 'bg-purple-100 text-purple-700'
              }`}
            >
              {interview.mode}
            </span>
          </div>
          <div className="flex items-center gap-3 text-xs text-gray-400">
            <span className="flex items-center gap-1">
              <FaBriefcase className="text-gray-300" />
              {interview.experience}
            </span>
            <span className="flex items-center gap-1">
              <FaClock className="text-gray-300" />
              {date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
            </span>
            <span className="flex items-center gap-1">
              {isCompleted ? (
                <FaCheckCircle className="text-emerald-400" />
              ) : (
                <FaTimesCircle className="text-red-400" />
              )}
              {interview.status}
            </span>
          </div>
        </div>

        {/* Score + Expand */}
        <div className="flex items-center gap-3 shrink-0">
          {isCompleted && (
            <div className="text-right hidden sm:block">
              <p className="text-2xl font-bold" style={{ color: grade.color }}>
                {interview.finalScore}
              </p>
              <p className="text-[10px] text-gray-400">/ 10</p>
            </div>
          )}
          {expanded ? (
            <FaChevronUp className="text-gray-400" />
          ) : (
            <FaChevronDown className="text-gray-400" />
          )}
        </div>
      </div>

      {/* Expanded Detail */}
      <AnimatePresence>
        {expanded && isCompleted && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="border-t border-gray-100"
          >
            <div className="p-5 space-y-6">
              {/* Score Rings */}
              <div className="flex flex-wrap justify-center gap-6">
                <div className="flex flex-col items-center gap-1">
                  <ScoreRing value={interview.finalScore || 0} color={grade.color} />
                  <span className="text-xs font-medium text-gray-500">Overall</span>
                </div>
                <div className="flex flex-col items-center gap-1">
                  <ScoreRing value={interview.avgConfidence || 0} color="#3b82f6" />
                  <span className="text-xs font-medium text-gray-500">Confidence</span>
                </div>
                <div className="flex flex-col items-center gap-1">
                  <ScoreRing value={interview.avgCommunication || 0} color="#8b5cf6" />
                  <span className="text-xs font-medium text-gray-500">Communication</span>
                </div>
                <div className="flex flex-col items-center gap-1">
                  <ScoreRing value={interview.avgCorrectness || 0} color="#10b981" />
                  <span className="text-xs font-medium text-gray-500">Correctness</span>
                </div>
              </div>

              {/* Question-wise */}
              {interview.questions && interview.questions.length > 0 && (
                <div className="space-y-3">
                  <h4 className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                    <BsBarChart className="text-emerald-600" />
                    Question Breakdown
                  </h4>
                  {interview.questions.map((q, i) => (
                    <div key={i} className="bg-gray-50 rounded-xl p-4 space-y-2">
                      <div className="flex items-center justify-between">
                        <p className="text-sm text-gray-700 font-medium flex-1">
                          Q{i + 1}. {q.question}
                        </p>
                        <span
                          className={`text-sm font-bold ml-3 ${
                            q.score >= 7
                              ? 'text-emerald-600'
                              : q.score >= 4
                                ? 'text-yellow-600'
                                : 'text-red-500'
                          }`}
                        >
                          {q.score}/10
                        </span>
                      </div>
                      <div className="flex gap-3 text-xs text-gray-500">
                        <span className="flex items-center gap-1">
                          <FaStar className="text-blue-400" /> {q.confidence}
                        </span>
                        <span className="flex items-center gap-1">
                          <FaComments className="text-purple-400" /> {q.communication}
                        </span>
                        <span className="flex items-center gap-1">
                          <FaBrain className="text-emerald-400" /> {q.correctness}
                        </span>
                      </div>
                      {q.feedback && (
                        <p className="text-xs text-gray-500 italic">💡 {q.feedback}</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

/* ──────────────── STATS BAR ──────────────── */
const StatsBar = ({ interviews }) => {
  const completed = interviews.filter((i) => i.status === 'Completed');
  const avgScore =
    completed.length > 0
      ? (completed.reduce((sum, i) => sum + (i.finalScore || 0), 0) / completed.length).toFixed(1)
      : 0;
  const bestScore = completed.length > 0 ? Math.max(...completed.map((i) => i.finalScore || 0)) : 0;

  const stats = [
    { label: 'Total Interviews', value: interviews.length, icon: <BsRobot className="text-emerald-500" /> },
    { label: 'Completed', value: completed.length, icon: <FaCheckCircle className="text-green-500" /> },
    { label: 'Avg Score', value: avgScore, icon: <BsBarChart className="text-blue-500" /> },
    { label: 'Best Score', value: bestScore, icon: <FaTrophy className="text-yellow-500" /> },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
      {stats.map((s, i) => (
        <motion.div
          key={i}
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.1, duration: 0.3 }}
          className="bg-white rounded-2xl border border-gray-200 p-5 text-center shadow-sm"
        >
          <div className="flex justify-center mb-2">{s.icon}</div>
          <p className="text-2xl font-bold text-gray-800">{s.value}</p>
          <p className="text-xs text-gray-400">{s.label}</p>
        </motion.div>
      ))}
    </div>
  );
};

/* ──────────────── HISTORY PAGE ──────────────── */
const History = () => {
  const navigate = useNavigate();
  const { userData } = useSelector((state) => state.user);
  const [interviews, setInterviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterMode, setFilterMode] = useState('All');
  const [filterStatus, setFilterStatus] = useState('All');

  useEffect(() => {
    if (!userData) {
      navigate('/');
      return;
    }
    const fetchHistory = async () => {
      try {
        const res = await axios.get(ServerUrl + '/api/interview/history', { withCredentials: true });
        setInterviews(res.data.interviews || []);
      } catch (err) {
        console.error('Failed to fetch history:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchHistory();
  }, [userData, navigate]);

  /* Filters */
  const filtered = interviews.filter((iv) => {
    if (filterMode !== 'All' && iv.mode !== filterMode) return false;
    if (filterStatus !== 'All' && iv.status !== filterStatus) return false;
    if (search && !iv.role.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  return (
    <div className="min-h-screen bg-[#f3f3f3]">
      <Navbar />

      <div className="max-w-4xl mx-auto px-4 py-10 space-y-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
        >
          <h1 className="text-3xl sm:text-4xl font-bold text-gray-800 mb-2">
            Interview History
          </h1>
          <p className="text-gray-500">Track your progress and review past performances</p>
        </motion.div>

        {/* Stats */}
        {!loading && interviews.length > 0 && <StatsBar interviews={interviews} />}

        {/* Filters */}
        {!loading && interviews.length > 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="flex flex-col sm:flex-row gap-3"
          >
            {/* Search */}
            <div className="relative flex-1">
              <FaSearch className="absolute top-3.5 left-3.5 text-gray-400" />
              <input
                type="text"
                placeholder="Search by role..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-200 bg-white focus:ring-2 focus:ring-emerald-400 focus:border-transparent outline-none transition text-sm"
              />
            </div>

            {/* Mode filter */}
            <div className="relative">
              <FaFilter className="absolute top-3.5 left-3.5 text-gray-400" />
              <select
                value={filterMode}
                onChange={(e) => setFilterMode(e.target.value)}
                className="pl-10 pr-8 py-3 rounded-xl border border-gray-200 bg-white focus:ring-2 focus:ring-emerald-400 outline-none text-sm appearance-none cursor-pointer"
              >
                <option value="All">All Modes</option>
                <option value="Technical">Technical</option>
                <option value="HR">HR</option>
              </select>
            </div>

            {/* Status filter */}
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="px-4 py-3 rounded-xl border border-gray-200 bg-white focus:ring-2 focus:ring-emerald-400 outline-none text-sm appearance-none cursor-pointer"
            >
              <option value="All">All Status</option>
              <option value="Completed">Completed</option>
              <option value="Incompleted">Incompleted</option>
            </select>
          </motion.div>
        )}

        {/* Content */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 space-y-4">
            <div className="w-12 h-12 border-4 border-emerald-200 border-t-emerald-600 rounded-full animate-spin" />
            <p className="text-gray-500 text-sm">Loading your interview history...</p>
          </div>
        ) : interviews.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-3xl border border-gray-200 p-12 text-center"
          >
            <BsRobot className="text-5xl text-gray-300 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-700 mb-2">No Interviews Yet</h3>
            <p className="text-gray-400 mb-6">Start your first AI-powered mock interview now!</p>
            <motion.button
              onClick={() => navigate('/interview')}
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              className="bg-emerald-600 text-white px-8 py-3 rounded-xl font-semibold shadow-md hover:bg-emerald-700 transition inline-flex items-center gap-2"
            >
              Start Interview
              <FaArrowRight />
            </motion.button>
          </motion.div>
        ) : filtered.length === 0 ? (
          <div className="bg-white rounded-2xl border border-gray-200 p-10 text-center">
            <p className="text-gray-400">No interviews match your filters.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {filtered.map((interview, i) => (
              <InterviewCard key={interview._id} interview={interview} index={i} />
            ))}
          </div>
        )}
      </div>

      <Footer />
    </div>
  );
};

export default History;
