import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [sparkles, setSparkles] = useState([]);

  const lastSparkleTime = useRef(0);

  // Arcade Alert modal state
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

  // Sparkle mouse movement + click trail
  const spawnSparkles = (x, y, count = 1, isClick = false) => {
    const id = Date.now() + Math.random();
    const newSparkles = Array.from({ length: count }).map((_, i) => ({
      id: `${id}-${i}`,
      x: x + (Math.random() - 0.5) * (isClick ? 40 : 20),
      y: y + (Math.random() - 0.5) * (isClick ? 40 : 20),
      size: Math.random() * (isClick ? 12 : 10) + (isClick ? 8 : 6),
      delay: Math.random() * 0.1,
    }));
    setSparkles((prev) => [...prev, ...newSparkles].slice(-45));
    setTimeout(() => {
      setSparkles((prev) => prev.filter((s) => !newSparkles.find((ns) => ns.id === s.id)));
    }, 600);
  };

  const handleMouseMove = (e) => {
    const now = Date.now();
    if (now - lastSparkleTime.current > 45) {
      spawnSparkles(e.clientX, e.clientY, 1, false);
      lastSparkleTime.current = now;
    }
  };

  const handleMouseClick = (e) => {
    spawnSparkles(e.clientX, e.clientY, 6, true);
  };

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
    setIsLoggingIn(true);
    setBusy(true);
    try {
      // Allow the 8-bit spin/warp animation to play
      await new Promise((r) => setTimeout(r, 1200));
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
      setIsLoggingIn(false);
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
        `${trimmedName} registered for ${trimmedCourse}.`,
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
    <main
      className={`page-shell ${isLoggingIn ? 'login-warp' : ''}`}
      onMouseMove={handleMouseMove}
      onClick={handleMouseClick}
    >
      {/* Click + movement sparkles */}
      {sparkles.map((s) => (
        <div
          key={s.id}
          className="click-sparkle"
          style={{
            left: s.x,
            top: s.y,
            width: s.size,
            height: s.size,
            animationDelay: `${s.delay}s`,
          }}
        />
      ))}

      <header className="topbar">
        <a className="brand" href="/" aria-label="Student management home">
          <span className="brand-mark">★</span>
          <span>STUDENT <span className="brand-light">MANAGEMENT</span></span>
        </a>
        <span className="topbar-tag">RETRO 8-BIT EDITION</span>
      </header>

      {/* Main Pixel Hero Banner */}
      <section className="pixel-hero-banner">
        <div className="retro-stars-bg" />
        <div className="title-block">
          <span className="pixel-word green">STUDENT</span>
          <span className="pixel-word orange">MANAGEMENT</span>
          <span className="pixel-word green">SYSTEM</span>
        </div>

        {/* Pixel Character Centerpiece (Your avatar) */}
        <div className="pixel-avatar-container">
          <div className="avatar-frame">
            <div className="avatar-sprite" />
          </div>
          <div className="pixel-tag">ADMINISTRATOR</div>
        </div>
      </section>

      {message && <div className={`notice ${messageType}`} role="status">{message}</div>}

      {!token ? (
        <section className="login-layout">
          <div className="login-card retro-panel">
            <div className="card-heading">
              <span className="retro-icon">✦</span>
              <div>
                <p className="retro-eyebrow">SYSTEM ACCESS</p>
                <h2>SIGN IN</h2>
              </div>
            </div>
            <p className="retro-muted">ENTER CREDENTIALS TO ENTER WORKSPACE</p>
            <form onSubmit={handleLogin} className="form-stack">
              <label htmlFor="username">USERNAME</label>
              <input
                id="username"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="admin"
                required
              />
              <label htmlFor="password">PASSWORD</label>
              <input
                id="password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
              />
              <button className="primary-button retro-btn" type="submit" disabled={busy}>
                {isLoggingIn ? 'LOADING... ✦' : 'ENTER START ►'}
              </button>
            </form>
            <div className="demo-credentials">
              <strong>DEMO CREDENTIALS:</strong>
              <span>Username: <code>admin</code></span>
              <span>Password: <code>admin123</code></span>
            </div>
          </div>

          <aside className="info-panel retro-panel">
            <p className="retro-eyebrow">HOW ACCESS WORKS</p>
            <h3>SESSION SECURED WITH JWT</h3>
            <ul className="pixel-list">
              <li><span>01</span> CREDENTIALS VERIFIED BY EXPRESS SERVER</li>
              <li><span>02</span> SECURE JWT TOKEN ISSUED</li>
              <li><span>03</span> AUTHENTICATED REQUESTS ACCEPTED</li>
            </ul>
          </aside>
        </section>
      ) : (
        <section className="dashboard">
          <div className="dashboard-heading">
            <div>
              <p className="retro-eyebrow">OVERVIEW</p>
              <h2>STUDENT DIRECTORY</h2>
              <p className="retro-muted">SIGNED IN AS: <strong>{currentUser || 'admin'}</strong></p>
            </div>
            <button className="secondary-button retro-btn" onClick={() => logout()} disabled={busy}>
              LOG OUT ✕
            </button>
          </div>

          <div className="stats-row">
            <div className="stat-card retro-panel">
              <span className="stat-label">TOTAL STUDENTS</span>
              <strong>{students.length} RECORDS</strong>
            </div>
            <div className="stat-card retro-panel">
              <span className="stat-label">SERVER STATUS</span>
              <strong className="status-live">● ONLINE (JWT)</strong>
            </div>
          </div>

          <div className="dashboard-grid">
            <section className="panel add-panel retro-panel">
              <p className="retro-eyebrow">NEW RECORD</p>
              <h3>ADD A STUDENT</h3>
              <form onSubmit={addStudent} className="form-stack">
                <label htmlFor="student-name">STUDENT NAME</label>
                <input
                  id="student-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Anil Kumar"
                  maxLength={80}
                  required
                />
                <label htmlFor="student-course">COURSE</label>
                <input
                  id="student-course"
                  value={course}
                  onChange={(e) => setCourse(e.target.value)}
                  placeholder="e.g. ReactJS"
                  maxLength={80}
                  required
                />
                <button className="primary-button retro-btn" type="submit" disabled={busy}>
                  ADD STUDENT ＋
                </button>
              </form>
            </section>

            <section className="panel list-panel retro-panel">
              <div className="list-heading">
                <div>
                  <p className="retro-eyebrow">DIRECTORY</p>
                  <h3>STUDENT RECORDS</h3>
                </div>
                <button className="refresh-button retro-btn" onClick={() => fetchStudents()} disabled={busy}>
                  ↻ REFRESH
                </button>
              </div>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>STUDENT</th>
                      <th>COURSE</th>
                      <th>ACTION</th>
                    </tr>
                  </thead>
                  <tbody>
                    {students.length ? (
                      students.map((student) => (
                        <tr key={student.id}>
                          <td className="id-cell">#{student.id}</td>
                          <td className="student-cell">{student.name}</td>
                          <td>{student.course}</td>
                          <td>
                            <button
                              className="delete-button retro-btn"
                              onClick={() => deleteStudent(student.id)}
                              disabled={busy}
                            >
                              DELETE
                            </button>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="4" className="empty-state">
                          NO RECORDS FOUND.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        </section>
      )}

      {/* Retro Game Alert Modal */}
      {arcadeAlert.open && (
        <div className="arcade-overlay" role="dialog" aria-modal="true" onClick={closeArcadeAlert}>
          <div className={`arcade-shell ${arcadeAlert.type}`} onClick={(e) => e.stopPropagation()}>
            <div className="arcade-bezel-top">
              <span className={`arcade-led ${arcadeAlert.type}`} />
              <span className="arcade-label">STUDENT SYSTEM · ALARM</span>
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

      <footer>
        <span>STUDENT MANAGEMENT SYSTEM · RETRO EDITION</span>
        <span>REACT + EXPRESS + JWT</span>
      </footer>
    </main>
  );
}
