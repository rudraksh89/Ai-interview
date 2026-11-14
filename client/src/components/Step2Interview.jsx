import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { FaMicrophone, FaMicrophoneSlash, FaVolumeUp } from 'react-icons/fa';
import axios from 'axios';
import femaleVideo from '../assets/Videos/female-ai.mp4';

const ServerUrl = import.meta.env.VITE_SERVER_URL || 'http://localhost:4000';

const Step2Interview = ({ interviewData, onFinish }) => {
  const { interviewId, questions, userName } = interviewData;

  const [currentIndex, setCurrentIndex] = useState(0);
  const [answer, setAnswer] = useState('');
  const [timeLeft, setTimeLeft] = useState(questions[0]?.timeLimit || 60);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [showFeedback, setShowFeedback] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [interimText, setInterimText] = useState('');

  const timerRef = useRef(null);
  const recognitionRef = useRef(null);
  const videoRef = useRef(null);
  const timerPausedRef = useRef(false);
  const shouldListenRef = useRef(false); // tracks desired listening state

  const currentQuestion = questions[currentIndex];
  const totalQuestions = questions.length;
  const timeLimit = currentQuestion?.timeLimit || 60;

  // ---- Refs to avoid stale closures in speech callbacks ----
  const isListeningRef = useRef(false);

  // ---- STOP mic ----
  const stopListening = () => {
    isListeningRef.current = false;
    shouldListenRef.current = false;
    if (recognitionRef.current) {
      try { recognitionRef.current.abort(); } catch (_) {}
      recognitionRef.current = null;
    }
    setIsListening(false);
    setInterimText('');
  };

  // ---- START mic ----
  const startListening = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      alert('Speech recognition requires Chrome or Edge browser.');
      return;
    }
    // Don't start if already listening
    if (isListeningRef.current) return;

    if (recognitionRef.current) {
      try { recognitionRef.current.abort(); } catch (_) {}
      recognitionRef.current = null;
    }

    const rec = new SR();
    rec.lang = 'en-US';
    rec.continuous = true;
    rec.interimResults = true;

    rec.onstart = () => {
      isListeningRef.current = true;
      setIsListening(true);
    };

    rec.onresult = (e) => {
      let final = '';
      let interim = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const t = e.results[i][0].transcript;
        if (e.results[i].isFinal) final += t + ' ';
        else interim += t;
      }
      if (final) {
        setAnswer((prev) => prev + final);
        setInterimText('');
      }
      if (interim) setInterimText(interim);
    };

    rec.onerror = (e) => {
      console.warn('mic error:', e.error);
      if (e.error === 'not-allowed') {
        alert('Microphone blocked. Allow mic access in your browser settings.');
        isListeningRef.current = false;
        shouldListenRef.current = false;
        setIsListening(false);
      }
    };

    rec.onend = () => {
      isListeningRef.current = false;
      setInterimText('');
      // Auto-restart if we still want to listen
      if (shouldListenRef.current) {
        setTimeout(() => {
          if (shouldListenRef.current) startListening();
        }, 200);
      } else {
        setIsListening(false);
      }
    };

    recognitionRef.current = rec;
    shouldListenRef.current = true;
    try {
      rec.start();
    } catch (e) {
      console.error('mic start error:', e);
    }
  };

  // ---- TTS: speak question then auto-start mic ----
  const speakQuestion = (text) => {
    if (!window.speechSynthesis) {
      startListening();
      return;
    }
    window.speechSynthesis.cancel();

    const go = () => {
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'en-US';
      u.rate = 0.92;
      u.pitch = 1.1;
      const voices = window.speechSynthesis.getVoices();
      const v =
        voices.find((v) => /zira|samantha|female/i.test(v.name)) ||
        voices.find((v) => v.lang.startsWith('en')) ||
        voices[0];
      if (v) u.voice = v;

      u.onstart = () => { setIsSpeaking(true); timerPausedRef.current = true; };
      u.onend = () => {
        setIsSpeaking(false);
        timerPausedRef.current = false;
        // Give audio hardware 1s to release mic
        setTimeout(startListening, 1000);
      };
      u.onerror = () => {
        setIsSpeaking(false);
        timerPausedRef.current = false;
        setTimeout(startListening, 500);
      };
      window.speechSynthesis.speak(u);
    };

    const voices = window.speechSynthesis.getVoices();
    if (voices.length > 0) {
      go();
    } else {
      window.speechSynthesis.onvoiceschanged = () => {
        window.speechSynthesis.onvoiceschanged = null;
        go();
      };
    }
  };

  // ---- Toggle mic (manual button) ----
  const toggleListening = () => {
    if (isListening) {
      stopListening();
    } else {
      shouldListenRef.current = true;
      startListening();
    }
  };

  // ---------- Submit Answer ----------
  const handleSubmit = async () => {
    if (submitting) return;
    setSubmitting(true);
    window.speechSynthesis?.cancel();
    setIsSpeaking(false);
    timerPausedRef.current = false;
    shouldListenRef.current = false;
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      setInterimText('');
    }
    clearInterval(timerRef.current);

    try {
      const timeTaken = timeLimit - timeLeft;
      const res = await axios.post(
        ServerUrl + '/api/interview/sumit-answer',
        {
          interviewId,
          questionIndex: currentIndex,
          answer: answer.trim() || '',
          timeTaken,
        },
        { withCredentials: true }
      );
      setFeedback(res.data.feedback || 'Answer submitted.');
      setShowFeedback(true);
    } catch (error) {
      console.error(error);
      setFeedback('Failed to submit answer. Moving to next question.');
      setShowFeedback(true);
    } finally {
      setSubmitting(false);
    }
  };

  // ---------- Next Question / Finish ----------
  const handleNext = async () => {
    setShowFeedback(false);
    setFeedback('');
    setAnswer('');
    setInterimText('');
    shouldListenRef.current = false;

    if (currentIndex + 1 < totalQuestions) {
      setCurrentIndex((prev) => prev + 1);
    } else {
      // Finish the interview
      setFinishing(true);
      try {
        const res = await axios.post(
          ServerUrl + '/api/interview/finish',
          { interviewId },
          { withCredentials: true }
        );
        onFinish(res.data);
      } catch (error) {
        console.error(error);
        setFinishing(false);
        alert('Failed to finish interview. Please try again.');
      }
    }
  };

  // ---------- Speak question when question changes ----------
  useEffect(() => {
    stopListening();
    window.speechSynthesis?.cancel();
    const timeout = setTimeout(() => speakQuestion(currentQuestion?.question || ''), 400);
    return () => { clearTimeout(timeout); window.speechSynthesis?.cancel(); };
  }, [currentIndex]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---------- Cleanup on unmount ----------
  useEffect(() => {
    return () => {
      shouldListenRef.current = false;
      isListeningRef.current = false;
      window.speechSynthesis?.cancel();
      if (recognitionRef.current) {
        try { recognitionRef.current.abort(); } catch (_) {}
      }
    };
  }, []);

  // ---------- Timer ----------
  useEffect(() => {
    setTimeLeft(timeLimit);
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      if (timerPausedRef.current) return;
      setTimeLeft((prev) => {
        if (prev <= 1) { clearInterval(timerRef.current); return 0; }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timerRef.current);
  }, [currentIndex, timeLimit]);

  // ---------- Auto-submit when time runs out ----------
  useEffect(() => {
    if (timeLeft === 0 && !submitting && !showFeedback) handleSubmit();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeLeft]);

  // ---------- Timer circle ----------
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const progress = timeLimit > 0 ? timeLeft / timeLimit : 0;
  const strokeDashoffset = circumference * (1 - progress);

  const timerColor =
    timeLeft > timeLimit * 0.5
      ? '#10b981'
      : timeLeft > timeLimit * 0.2
        ? '#f59e0b'
        : '#ef4444';

  // ---------- Computed status ----------
  const statusLabel = isSpeaking
    ? '🔊 AI Speaking...'
    : submitting
      ? '⏳ Evaluating...'
      : isListening
        ? '🎙️ Listening...'
        : '💬 Your Turn';

  const statusColor = isSpeaking
    ? 'bg-blue-100 text-blue-700'
    : submitting
      ? 'bg-amber-100 text-amber-700'
      : isListening
        ? 'bg-red-100 text-red-600'
        : 'bg-emerald-100 text-emerald-700';

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-white to-teal-100 flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-[1400px] min-h-[80vh] bg-white rounded-3xl shadow-2xl border border-gray-200 flex flex-col lg:flex-row overflow-hidden">

        {/* ========== LEFT PANEL ========== */}
        <div className="w-full lg:w-[35%] bg-white flex flex-col items-center p-6 space-y-6 border-r border-gray-200">

          {/* Video with speaking glow */}
          <div className={`w-full max-w-md rounded-2xl overflow-hidden shadow-lg transition-all duration-300 ${isSpeaking ? 'ring-4 ring-blue-400 ring-offset-2' : ''}`}>
            <video
              ref={videoRef}
              src={femaleVideo}
              muted
              playsInline
              autoPlay
              loop
              preload="auto"
              className="w-full h-auto object-cover"
            />
            {isSpeaking && (
              <div className="bg-blue-600 text-white text-xs text-center py-1.5 flex items-center justify-center gap-2 font-medium">
                <FaVolumeUp className="animate-pulse" />
                AI is speaking your question...
              </div>
            )}
          </div>

          {/* Interview Status Card */}
          <div className="w-full max-w-md bg-white border border-gray-200 rounded-2xl shadow-md p-6 space-y-5">
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-500 font-medium">Interview Status</span>
              <span className={`text-xs font-semibold px-3 py-1 rounded-full ${statusColor}`}>
                {statusLabel}
              </span>
            </div>

            {/* Circular Timer */}
            <div className="flex justify-center">
              <div className="relative w-36 h-36">
                <svg className="w-full h-full -rotate-90" viewBox="0 0 120 120">
                  <circle
                    cx="60" cy="60" r={radius}
                    fill="none"
                    stroke="#e5e7eb"
                    strokeWidth="8"
                  />
                  <circle
                    cx="60" cy="60" r={radius}
                    fill="none"
                    stroke={isSpeaking ? '#3b82f6' : timerColor}
                    strokeWidth="8"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                    style={{ transition: 'stroke-dashoffset 1s linear, stroke 0.5s' }}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  {isSpeaking ? (
                    <>
                      <FaVolumeUp className="text-blue-500 text-xl animate-pulse" />
                      <span className="text-xs text-blue-500 mt-1 font-medium">Speaking</span>
                    </>
                  ) : (
                    <span className="text-3xl font-bold" style={{ color: timerColor }}>
                      {timeLeft}s
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Question Count */}
            <div className="flex justify-between items-center px-2">
              <div className="text-center">
                <span className="text-2xl font-bold text-emerald-600">{currentIndex + 1}</span>
                <p className="text-xs text-gray-500">Current Question</p>
              </div>
              <div className="h-8 w-px bg-gray-200" />
              <div className="text-center">
                <span className="text-2xl font-bold text-emerald-600">{totalQuestions}</span>
                <p className="text-xs text-gray-500">Total Questions</p>
              </div>
            </div>

            {/* Progress dots */}
            <div className="flex justify-center gap-2 pt-2">
              {questions.map((_, i) => (
                <div
                  key={i}
                  className={`w-3 h-3 rounded-full transition-all duration-300 ${
                    i < currentIndex
                      ? 'bg-emerald-500'
                      : i === currentIndex
                        ? 'bg-emerald-400 ring-2 ring-emerald-200 scale-125'
                        : 'bg-gray-200'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>

        {/* ========== RIGHT PANEL ========== */}
        <div className="w-full lg:w-[65%] flex flex-col p-6 sm:p-10">

          {/* Header */}
          <div className="mb-6">
            <h1 className="text-2xl sm:text-3xl font-bold text-emerald-600 mb-1">
              AI Smart Interview
            </h1>
            {userName && (
              <p className="text-sm text-gray-400">
                Welcome, <span className="text-gray-600 font-medium">{userName}</span>
              </p>
            )}
          </div>

          {/* Question Card */}
          <AnimatePresence mode="wait">
            <motion.div
              key={currentIndex}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.35 }}
              className="bg-gray-50 border border-gray-200 rounded-2xl p-6 mb-6"
            >
              <p className="text-xs text-gray-400 mb-2 uppercase tracking-wider">
                Question {currentIndex + 1} of {totalQuestions}
              </p>
              <p className="text-lg font-semibold text-gray-800 leading-relaxed">
                {currentQuestion?.question}
              </p>
              {currentQuestion?.difficulty && (
                <span className={`mt-3 inline-block text-xs px-3 py-1 rounded-full font-medium ${
                  currentQuestion.difficulty === 'easy'
                    ? 'bg-green-100 text-green-700'
                    : currentQuestion.difficulty === 'medium'
                      ? 'bg-yellow-100 text-yellow-700'
                      : 'bg-red-100 text-red-700'
                }`}>
                  {currentQuestion.difficulty.charAt(0).toUpperCase() + currentQuestion.difficulty.slice(1)}
                </span>
              )}
            </motion.div>
          </AnimatePresence>

          {/* Feedback Overlay */}
          <AnimatePresence>
            {showFeedback && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="bg-emerald-50 border border-emerald-200 rounded-2xl p-6 mb-6"
              >
                <p className="text-sm font-semibold text-emerald-700 mb-2">💡 Feedback</p>
                <p className="text-gray-700">{feedback}</p>
                <motion.button
                  onClick={handleNext}
                  disabled={finishing}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.97 }}
                  className="mt-4 bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-2.5 rounded-xl font-semibold transition disabled:opacity-60"
                >
                  {finishing
                    ? 'Finishing...'
                    : currentIndex + 1 < totalQuestions
                      ? 'Next Question →'
                      : 'Finish Interview 🎉'}
                </motion.button>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Answer Area (hidden when showing feedback) */}
          {!showFeedback && (
            <div className="flex-1 flex flex-col">

              {/* Textarea with live interim text overlay */}
              <div className="relative flex-1">
                <textarea
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  placeholder={
                    isSpeaking
                      ? '🔊 Listen to the question...'
                      : isListening
                        ? '🎙️ Speak now — your words will appear here...'
                        : 'Type or speak your answer here...'
                  }
                  disabled={submitting || isSpeaking}
                  className="w-full min-h-[200px] h-full p-5 border border-gray-200 rounded-2xl
                    resize-none text-gray-700 text-base leading-relaxed
                    focus:outline-none focus:ring-2 focus:ring-emerald-400 focus:border-transparent
                    disabled:bg-gray-50 disabled:text-gray-400
                    placeholder:text-gray-400 transition"
                />

                {/* Interim live preview bubble */}
                {isListening && interimText && (
                  <div className="absolute bottom-4 left-4 right-4 bg-white/90 backdrop-blur-sm border border-emerald-200 rounded-xl px-4 py-2 text-sm text-emerald-700 italic pointer-events-none">
                    🎙️ {interimText}
                  </div>
                )}

                {/* Recording pulse indicator */}
                {isListening && (
                  <div className="absolute top-3 right-3 flex items-center gap-2">
                    <span className="relative flex h-3 w-3">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
                    </span>
                    <span className="text-xs text-red-500 font-medium">Recording</span>
                  </div>
                )}
              </div>

              {/* Bottom Bar */}
              <div className="flex items-center gap-4 mt-5">
                {/* Mic Button */}
                <motion.button
                  onClick={toggleListening}
                  disabled={submitting || isSpeaking}
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  title={isListening ? 'Stop Recording' : 'Start Recording'}
                  className={`w-14 h-14 rounded-full flex items-center justify-center text-white text-xl shadow-lg transition-all ${
                    isListening
                      ? 'bg-red-500 hover:bg-red-600 animate-pulse'
                      : isSpeaking
                        ? 'bg-gray-300 cursor-not-allowed'
                        : 'bg-gray-800 hover:bg-gray-700'
                  } disabled:opacity-50`}
                >
                  {isListening ? <FaMicrophoneSlash /> : <FaMicrophone />}
                </motion.button>

                {/* Mic hint text */}
                <span className="text-xs text-gray-400 w-24 leading-tight">
                  {isListening ? 'Tap to stop' : isSpeaking ? 'Wait for AI...' : 'Tap to speak'}
                </span>

                {/* Submit Button */}
                <motion.button
                  onClick={handleSubmit}
                  disabled={submitting || timeLeft === 0 || isSpeaking}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.97 }}
                  className="flex-1 bg-emerald-500 hover:bg-emerald-600 text-white py-3.5 rounded-xl
                    text-lg font-semibold shadow-lg transition-all
                    disabled:bg-gray-400 disabled:shadow-none"
                >
                  {submitting ? 'Submitting...' : 'Submit Answer'}
                </motion.button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Step2Interview;
