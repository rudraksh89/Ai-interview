import React from 'react'
import Home from './pages/Home'
import Auth from './pages/Auth'
import { Routes, Route } from 'react-router-dom'
import { useEffect } from 'react'
import api from './utils/axios'
import { useDispatch } from 'react-redux'
import { setuserData } from './redux/userSlice'
import InterviewPage from './pages/InterviewPage'
import History from './pages/History'
import InterviewReport from './pages/InterviewReport'
import Pricing from './pages/Pricing'

const App = () => {

  const dispatch = useDispatch();

  useEffect(()=>{
    const getUser = async()=>{
      try{
        const result = await api.get("/api/user/current-user");
        dispatch(setuserData(result.data));
      }catch(error){
        console.log(error);
        dispatch(setuserData(null));
      }
    }
    getUser();
  },[dispatch])
  return (
    <Routes>
      <Route path='/' element={<Home/>}/>
      <Route path='/auth' element={<Auth/>}/>
      <Route path='/interview' element={<InterviewPage/>}/>
      <Route path='/history' element={<History/>}/>
      <Route path='/report/:id' element={<InterviewReport/>}/>
      <Route path='/pricing' element={<Pricing/>}/>
    </Routes>
  )
}

export default App
