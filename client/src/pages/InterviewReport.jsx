import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import api from '../utils/axios';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import Step3Report from '../components/Step3Report';

const InterviewReport = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { userData } = useSelector((state) => state.user);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userData) {
      navigate('/');
      return;
    }
    const fetchReport = async () => {
      try {
        const res = await api.get('/api/interview/' + id);
        setReport(res.data);
      } catch (err) {
        console.error('Failed to fetch report:', err);
        navigate('/history');
      } finally {
        setLoading(false);
      }
    };
    fetchReport();
  }, [id, userData, navigate]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f3f3f3] flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-emerald-200 border-t-emerald-600 rounded-full animate-spin" />
      </div>
    );
  }

  if (!report) return null;

  return <Step3Report report={report} />;
};

export default InterviewReport;
