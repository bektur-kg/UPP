import { Routes, Route } from 'react-router-dom'
import Home from './pages/Home.jsx'
import Projects from './pages/Projects.jsx'
import Submit from './pages/Submit.jsx'
import ProjectDetails from './pages/ProjectDetails.jsx'
import AuthPage from './pages/Auth.jsx'
import Layout from './components/Layout.jsx'
import RequireAuth from './components/RequireAuth.jsx'
import ProfileDetail from './pages/ProfileDetail.jsx'
import './App.css'

function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route
          path="/submit"
          element={(
            <RequireAuth>
              <Submit />
            </RequireAuth>
          )}
        />
        <Route path="/projects/:id" element={<ProjectDetails />} />
        <Route path="/projects" element={<Projects />} />
        <Route path="/profiles/:id" element={<ProfileDetail />} />
        <Route path="/auth" element={<AuthPage />} />
        <Route path="*" element={<Home />} />
      </Routes>
    </Layout>
  )
}

export default App
