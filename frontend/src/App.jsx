import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import Landing from './pages/Landing';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import ScoreEntry from './pages/ScoreEntry';
import Charities from './pages/Charities';
import Admin from './pages/Admin';
import Subscribe from './pages/Subscribe';

function App() {
  return (
    <Router>
      <div className="app-container">
        <Toaster 
          position="top-right"
          toastOptions={{
            style: {
              background: '#333',
              color: '#fff',
            },
          }} 
        />
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/scores" element={<ScoreEntry />} />
          <Route path="/charities" element={<Charities />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="/subscribe" element={<Subscribe />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
