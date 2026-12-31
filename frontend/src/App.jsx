import { useCallback, useEffect, useMemo, useState } from 'react';
import axios from 'axios';

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const api = axios.create({ baseURL: API, timeout: 10000 });

function getErrorMessage(error, fallback) {
  if (error.response && (error.response.status === 401 || error.response.status === 403)) {
    return (error.response.data && error.response.data.message) || 'Your session has expired. Please log in again.';
  }
  return (error.response && error.response.data && error.response.data.message) || error.message || fallback;
}

export default function App() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [token, setToken] = useState(() => localStorage.getItem('token') || '');
  const [currentUser, setCurrentUser] = useState(() => localStorage.getItem('username') || '');
  const [students, setStudents] = useState([]);
  const [name, setName] = useState('');
  const [course, setCourse] = useState('');
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('info');
  const [busy, setBusy] = useState(false);

  // Retro arcade popup state: { open, type: 'success' | 'duplicate', title, text, count }
  const [arcadeAlert, setArcadeAlert] = useState({
    open: false,
    type: 'success',
    title: '',
    text: '',
    count: 0
  });

  const authConfig = useMemo(() => ({ headers: { Authorization: `Bearer ${token}` } }), [token]);

  const notify = (text, type = 'info') => {
    setMessage(text);
    setMessageType(type);
  };

  const showArcadeAlert = (type, title, text, count) => {
    setArcadeAlert({ open: true, type, title, text, count });
  };

  const closeArcadeAlert = () => {
    setArcadeAlert((prev) => ({ ...prev, open: false }));
  };

  // Auto-close success popup after 3.5 seconds
  useEffect(() => {
    if (!arcadeAlert.open || arcadeAlert.type !== 'success') return;
    const timer = setTimeout(() => {
      closeArcadeAlert();
    }, 3500);
    return () => clearTimeout(timer);
  }, [arcadeAlert]);

  const logout = useCallback((reason = 'You have been logged out.') => {
    localStorage.removeItem('token');
    localStorage.removeItem('username');
    setToken('');
    setCurrentUser('');
    setStudents([]);
    notify(reason, 'info');
  }, []);

  const fetchStudents = useCallback(async (activeToken = token) => {
    if (!activeToken) return [];
    try {
      const response = await api.get('/students', {
        headers: { Authorization: `Bearer ${activeToken}` }
      });
      setStudents(response.data.students);
      return response.data.students;
    } catch (error) {
      if (error.response && (error.response.status === 401 || error.response.status === 403)) {
        logout('Your session has expired. Please log in again.');
      } else {
        notify(getErrorMessage(error, 'Unable to fetch students.'), 'error');
      }
      return [];
    }
  }, [token, logout]);

  useEffect(() => {
    if (token) fetchStudents(token);
  }, [token, fetchStudents]);

  const handleLogin = async (event) => {
    event.preventDefault();
    setBusy(true);
    try {
      const response = await api.post('/login', { username: username.trim(), password });
      const receivedToken = response.data.token;
      localStorage.setItem('token', receivedToken);
      localStorage.setItem('username', response.data.username);
      setToken(receivedToken);
      setCurrentUser(response.data.username);
      setPassword('');
      notify('Login successful. Welcome!', 'success');
    } catch (error) {
      notify(getErrorMessage(error, 'Login failed.'), 'error');
    } finally {
      setBusy(false);
    }
  };

  const addStudent = async (event) => {
    event.preventDefault();
    setBusy(true);
    const trimmedName = name.trim();
    const trimmedCourse = course.trim();
    try {
      await api.post('/students', { name: trimmedName, course: trimmedCourse }, authConfig);
      setName('');
      setCourse('');
      const updated = await fetchStudents();
      notify('Student added successfully.', 'success');
      showArcadeAlert(
        'success',
        'SAVED!',
        `${trimmedName} was registered for ${trimmedCourse}.`,
        updated.length
      );
    } catch (error) {
      const errorMsg = getErrorMessage(error, 'Unable to add student.');
      if (error.response && error.response.status === 409) {
        showArcadeAlert('duplicate', 'DUPLICATE!', errorMsg, students.length);
      }
      notify(errorMsg, 'error');
    } finally {
      setBusy(false);
    }
  };

  const deleteStudent = async (id) => {
    if (!window.confirm('Delete this student record?')) return;
    setBusy(true);
    try {
      await api.delete(`/students/${id}`, authConfig);
      await fetchStudents();
      notify('Student deleted successfully.', 'success');
    } catch (error) {
      notify(getErrorMessage(error, 'Delete failed.'), 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="page-shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="Student management home">
          <span className="brand-mark">S</span>
          <span>Student<span className="brand-light">Desk</span></span>
        </a>
        <span className="topbar-tag">JWT AUTHENTICATION DEMO</span>
      </header>

      <section className="hero">
        <div>
          <p className="eyebrow">ACADEMIC RECORDS · SECURE ACCESS</p>
          <h1>Student management,<br /><span>made straightforward.</span></h1>
          <p className="hero-copy">A full-stack demonstration of React, Express REST APIs and JSON Web Token authentication.</p>
        </div>
        <div className="hero-orbit" aria-hidden="true"><div className="orbit-inner">✦</div></div>
      </section>

      {message && <div className={`notice ${messageType}`} role="status">{message}</div>}

      {!token ? (
        <section className="login-layout">
          <div className="login-card">
            <div className="card-heading">
              <div className="icon-tile">↗</div>
              <div><p className="eyebrow">YOUR WORKSPACE</p><h2>Sign in</h2></div>
            </div>
            <p className="muted">Enter your credentials to access the student dashboard.</p>
            <form onSubmit={handleLogin} className="form-stack">
              <label htmlFor="username">Username</label>
              <input id="username" autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)} placeholder="Enter username" required />
              <label htmlFor="password">Password</label>
              <input id="password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter password" required />
              <button className="primary-button" type="submit" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'} <span>→</span></button>
            </form>
            <div className="demo-credentials"><strong>Demo credentials</strong><span>Username: <code>admin</code></span><span>Password: <code>admin123</code></span></div>
          </div>
          <aside className="info-panel">
            <p className="eyebrow">HOW ACCESS WORKS</p>
            <h3>Your session is protected by a signed token.</h3>
            <ul><li><span>01</span> Credentials are checked by the Express server.</li><li><span>02</span> A signed JWT is returned after successful login.</li><li><span>03</span> Protected API requests include the Bearer token.</li></ul>
          </aside>
        </section>
      ) : (
        <section className="dashboard">
          <div className="dashboard-heading">
            <div><p className="eyebrow">OVERVIEW</p><h2>Student dashboard</h2><p className="muted">Signed in as <strong>{currentUser || 'admin'}</strong></p></div>
            <button className="secondary-button" onClick={() => logout()} disabled={busy}>Log out ↗</button>
          </div>
          <div className="stats-row"><div className="stat-card"><span className="stat-label">TOTAL STUDENTS</span><strong>{students.length}</strong><span className="stat-foot">Records currently available</span></div><div className="stat-card"><span className="stat-label">SESSION STATUS</span><strong className="status-live">● Active</strong><span className="stat-foot">JWT verified by server</span></div></div>
          <div className="dashboard-grid">
            <section className="panel add-panel"><p className="eyebrow">NEW RECORD</p><h3>Add a student</h3><p className="muted">Enter the student's details below.</p><form onSubmit={addStudent} className="form-stack"><label htmlFor="student-name">Student name</label><input id="student-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Anil Kumar" maxLength={80} required /><label htmlFor="student-course">Course</label><input id="student-course" value={course} onChange={(e) => setCourse(e.target.value)} placeholder="e.g. Computer Science" maxLength={80} required /><button className="primary-button" type="submit" disabled={busy}>Add student <span>＋</span></button></form></section>
            <section className="panel list-panel"><div className="list-heading"><div><p className="eyebrow">DIRECTORY</p><h3>Student records</h3></div><button className="refresh-button" onClick={() => fetchStudents()} disabled={busy}>↻ Refresh</button></div><div className="table-wrap"><table><thead><tr><th>ID</th><th>STUDENT</th><th>COURSE</th><th>ACTION</th></tr></thead><tbody>{students.length ? students.map((student) => <tr key={student.id}><td className="id-cell">#{student.id}</td><td className="student-cell">{student.name}</td><td>{student.course}</td><td><button className="delete-button" onClick={() => deleteStudent(student.id)} disabled={busy}>Delete</button></td></tr>) : <tr><td colSpan="4" className="empty-state">No student records found.</td></tr>}</tbody></table></div></section>
          </div>
        </section>
      )}

      {/* Retro Game Boy / Arcade Alert Modal */}
      {arcadeAlert.open && (
        <div className="arcade-overlay" role="dialog" aria-modal="true" onClick={closeArcadeAlert}>
          <div className={`arcade-shell ${arcadeAlert.type}`} onClick={(e) => e.stopPropagation()}>
            <div className="arcade-bezel-top">
              <span className={`arcade-led ${arcadeAlert.type}`} />
              <span className="arcade-label">STUDENTDESK ARCADE · STEREO ALERT</span>
            </div>

            <div className="arcade-screen">
              <div className={`arcade-hud ${arcadeAlert.type}`}>
                <span>{arcadeAlert.type === 'success' ? '1UP' : 'ERR'}</span>
                <div className="arcade-progress-track">
                  <div className="arcade-progress-fill" />
                </div>
                <span>{arcadeAlert.count} REC</span>
              </div>

              <div className="arcade-body">
                <div className={`arcade-badge ${arcadeAlert.type}`}>
                  {arcadeAlert.type === 'success' ? '★' : '!'}
                </div>
                <h4 className="arcade-title">{arcadeAlert.title}</h4>
                <p className="arcade-text">{arcadeAlert.text}</p>
                <button className="arcade-btn" type="button" onClick={closeArcadeAlert}>
                  {arcadeAlert.type === 'success' ? 'CONTINUE ►' : 'TRY AGAIN ↺'}
                </button>
              </div>
            </div>

            <div className="arcade-bezel-bottom">
              <span>{arcadeAlert.type === 'success' ? 'RECORD SAVED' : 'DUPLICATE BLOCKED'}</span>
            </div>
          </div>
        </div>
      )}

      <footer><span>StudentDesk · Learning project</span><span>React + Express + JWT</span></footer>
    </main>
  );
}
