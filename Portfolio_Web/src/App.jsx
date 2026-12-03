import './App.css'
import Nav from './Components/Nav'
import Footer from './Components/Footer'
import Home from './Pages/Home'
import About from './Pages/About'
import Projects from './Pages/Projects'
import Experience from './Pages/Experience'
import Certifications from './Pages/Certifications'
import Contact from './Pages/Contact'
import Getinfo from './API/Getinfo'
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import Projectadd from './API/Projectadd'
import ProjectTable from './API/ProjectTable'
import ProjectUpdate from './API/ProjectUpdate'

import ExpiTabe from './API/ExpiTabe'
import ExpiAdd from './API/ExpiAdd'
import ExpiUpdate from './API/ExpiUpdate'
import AdminPanel from './API/AdminPanel'
import AdminGuard from './API/AdminGuard'
import AdminAuthProvider from './API/AdminAuthProvider'
import Backup from './API/Backup'

// Wrapper to use hooks outside Router
function AppWrapper() {
  return (
    <Router>
      <AdminAuthProvider>
        <App />
      </AdminAuthProvider>
    </Router>
  );
}

function App() {
  return (
    <>
      <Nav />
      <Routes>
        <Route path='/' element={<Home />} />
        <Route path='/about' element={<About />} />
        <Route path='/projects' element={<Projects />} />
        <Route path='/experience' element={<Experience />} />
        <Route path='/certifications' element={<Certifications />} />
        <Route path='/contact' element={<Contact />} />

        <Route path='/admin' element={<AdminPanel />} />

        <Route path='/getinfo' element={<AdminGuard><Getinfo /></AdminGuard>} />

        <Route path='/expitable' element={<AdminGuard><ExpiTabe /></AdminGuard>} />
        <Route path='/expiadd' element={<AdminGuard><ExpiAdd /></AdminGuard>} />
        <Route path='/expiupdate' element={<AdminGuard><ExpiUpdate /></AdminGuard>} />

        <Route path='/projecttable' element={<AdminGuard><ProjectTable /></AdminGuard>} />
        <Route path='/projectadd' element={<AdminGuard><Projectadd /></AdminGuard>} />
        <Route path='/projectupdate' element={<AdminGuard><ProjectUpdate /></AdminGuard>} />
        <Route path='/backup' element={<AdminGuard><Backup /></AdminGuard>} />
      </Routes>
      <Footer />
    </>
  );
}

export default AppWrapper;
