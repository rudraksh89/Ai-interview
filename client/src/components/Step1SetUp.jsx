import React, { useState } from 'react';
import { motion } from "motion/react";
import { FaUserTie, FaBriefcase, FaFileUpload, FaMicrophoneAlt, FaChartLine } from "react-icons/fa";
import axios from "axios";
import { useSelector, useDispatch } from 'react-redux';
import { setuserData } from '../redux/userSlice'; // adjust path

const ServerUrl = import.meta.env.VITE_SERVER_URL || "http://localhost:4000";

const Step1SetUp = ({ onstart }) => {
  const {userData} = useSelector((state)=>state.user);
  const dispatch = useDispatch();
  const [role, setrole] = useState("");
  const [experience, setexperience] = useState("");
  const [mode, setmode] = useState("Technical");
  const [resumefile, setresumefile] = useState(null);
  const[loading,setloading] = useState(false);
  const [projects, setprojects] = useState([]);
  const [skills, setskills] = useState([]);
  const [resumetext, setresumetext] = useState("");
  const [analysisdone, setanalysisdone] = useState(false);
  const [analyzing, setanalyzing] = useState(false);

  const handleuploadresume = async () => {
    if (!resumefile || analyzing) return;
    setanalyzing(true);
    const formdata = new FormData();
    formdata.append("resume", resumefile);
    try {
      const result = await axios.post(ServerUrl + "/api/interview/resume", formdata, { withCredentials: true });
      console.log(result.data);
      setrole(result.data.role || "");
      setexperience(result.data.experience || "");
      setprojects(result.data.projects || []);
      setskills(result.data.skills || []);
      setresumetext(result.data.resumeText || ""); // ✅ fixed: resumeText not resumetext
      setanalysisdone(true);
    } catch (error) {
      console.log(error);
    } finally {
      setanalyzing(false);
    }
  };


  const handleStart = async()=>{
    setloading(true);
    try{
      const result = await axios.post(ServerUrl + "/api/interview/generate-questions",{role,experience,mode,resumetext,projects,skills},{withCredentials:true})
      console.log(result.data);
      if(userData){
        dispatch(setuserData({...userData,credits:result.data.creditsLeft}))
      }
      setloading(false);
      onstart(result.data);
    }catch(error){
      console.log(error);
      setloading(false);
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.6 }}
      className='min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-100 to-gray-200 px-4'
    >
      <div className='w-full max-w-6xl bg-white rounded-3xl shadow-2xl grid md:grid-cols-2 overflow-hidden'>

        <motion.div
          initial={{ x: -80, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ duration: 0.7 }}
          className='relative bg-gradient-to-br from-green-50 to-green-100 p-12 flex flex-col justify-center'
        >
          <h2 className='text-4xl font-bold text-gray-800 mb-6'>Start Your AI Interview</h2>
          <p className='text-gray-600 mb-10'>Practice real Interview scenarios powered by AI. Improve communication, technical skills and confidence.</p>

          <div className='space-y-5'>
            {[
              { icon: <FaUserTie className='text-green-600 text-xl' />, text: "Choose Role & Experience" },
              { icon: <FaMicrophoneAlt className='text-green-600 text-xl' />, text: "Smart Voice Interview" },
              { icon: <FaChartLine className='text-green-600 text-xl' />, text: "Performance Analytics" },
            ].map((item, index) => (
              <motion.div
                key={index}
                initial={{ y: 30, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.3 + index * 0.15 }}
                whileHover={{ scale: 1.03 }}
                className='flex items-center space-x-4 bg-white p-4 rounded-xl shadow-sm cursor-pointer'
              >
                {item.icon}
                <span className='text-gray-700 font-medium'>{item.text}</span>
              </motion.div>
            ))}
          </div>
        </motion.div>

        <motion.div
          initial={{ x: 80, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ duration: 0.7 }}
          className='p-12 bg-white'
        >
          <h2 className='text-3xl font-bold text-gray-800 mb-8'>Interview SetUp</h2>

          <div className='space-y-6'>
            <div className='relative'>
              <FaUserTie className='absolute top-4 left-4 text-gray-400' />
              <input type='text' placeholder='Enter role'
                className='w-full pl-12 pr-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-green-500 outline-none transition'
                onChange={(e) => setrole(e.target.value)} value={role}
              />
            </div>

            <div className='relative'>
              <FaBriefcase className='absolute top-4 left-4 text-gray-400' />
              <input type='text' placeholder='Experience (e.g. 2 years)'
                className='w-full pl-12 pr-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-green-500 outline-none transition'
                onChange={(e) => setexperience(e.target.value)} value={experience}
              />
            </div>

            <select value={mode} onChange={(e) => setmode(e.target.value)}
              className='w-full py-3 px-4 border border-gray-200 rounded-xl focus:ring-2 focus:ring-green-500 outline-none transition'>
              <option value="Technical">Technical Interview</option>
              <option value="HR">HR</option>
            </select>

            {!analysisdone ? (
              <motion.div
                whileHover={{ scale: 1.02 }}
                onClick={() => document.getElementById("resumeUpload").click()}
                className='border-2 border-dashed border-gray-300 rounded-xl p-8 text-center cursor-pointer hover:border-green-500 hover:bg-green-50 transition'
              >
                <FaFileUpload className='text-4xl mx-auto text-green-600 mb-3' />
                <input type="file" accept='application/pdf' id="resumeUpload" className='hidden'
                  onChange={(e) => setresumefile(e.target.files[0])} />
                <p className='text-gray-600 font-medium'>
                  {resumefile ? resumefile.name : "Click to upload resume (Optional)"}
                </p>
                {resumefile && (
                  <motion.button
                    onClick={(e) => { e.stopPropagation(); handleuploadresume(); }}
                    whileHover={{ scale: 1.02 }}
                    className='mt-4 bg-green-600 text-white px-5 py-2 rounded-lg hover:bg-green-700 transition'
                  >
                    {analyzing ? "Analyzing..." : "Analyze Resume"}
                  </motion.button>
                )}
              </motion.div>
            ) : (
              <div className='bg-green-50 border border-green-200 rounded-xl p-4 text-green-700 font-medium text-center'>
                ✅ Resume analyzed successfully
              </div>
            )}

            {/* ✅ FIXED: was missing closing tags, wrong prop syntax, and map used {} instead of () */}
            {analysisdone && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className='bg-gray-50 border border-gray-200 rounded-xl p-5 space-y-4'
              >
                <h3 className='text-lg font-semibold text-gray-800'>Resume Analysis Result</h3>

                {projects.length > 0 && (
                  <div>
                    <p className='font-medium text-gray-700 mb-1'>Projects:</p>
                    <ul className='list-disc list-inside text-gray-600 space-y-1'>
                      {projects.map((p, i) => (  // ✅ () not {}
                        <li key={i}>{p}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {skills.length > 0 && (
                  <div>
                    <p className='font-medium text-gray-700 mb-1'>Skills:</p>
                    <div className='flex flex-wrap gap-2'>
                      {skills.map((s, i) => (  // ✅ () not {}
                        <span key={i} className='bg-green-100 text-green-700 px-3 py-1 rounded-full text-sm'>{s}</span>
                      ))}
                    </div>
                  </div>
                )}
              </motion.div>
            )}

            <motion.button
            onClick={handleStart}
              disabled={!role || !experience || loading} 
              
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.95 }}
              className='w-full disabled:bg-gray-400 bg-green-600 hover:bg-green-700 text-white py-3 rounded-full text-lg font-semibold transition duration-300 shadow-md'
            >
              {loading ? "Starting..." : "Start Interview"}
            </motion.button>
          </div>
        </motion.div>

      </div>
    </motion.div>
  );
};

export default Step1SetUp;