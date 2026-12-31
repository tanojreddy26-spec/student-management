require('dotenv').config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');
const crypto = require('crypto');

const app = express();
const PORT = Number(process.env.PORT) || 5000;
const JWT_SECRET = process.env.JWT_SECRET;
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '1h';
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:5173';

if (!JWT_SECRET || JWT_SECRET.length < 32) {
    console.error('Configuration error: JWT_SECRET must be set to a random value of at least 32 characters. Copy .env.example to .env and change it.');
    process.exit(1);
}

app.use(helmet());
app.use(cors({ origin: CLIENT_ORIGIN }));
app.use(express.json({ limit: '10kb' }));

// Demo-only in-memory data. Records reset when the server restarts.
const users = [];
let students = [
    { id: 1, name: 'Ravi', course: 'Java Full Stack' },
    { id: 2, name: 'Kiran', course: 'ReactJS' },
    { id: 3, name: 'Suresh', course: 'Angular' }
];

const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { message: 'Too many login attempts. Please try again later.' }
});

app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', message: 'Student Management API is running' });
});

app.post('/api/login', loginLimiter, async(req, res, next) => {
    try {
        const username = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
        const password = typeof req.body?.password === 'string' ? req.body.password : '';

        if (!username || !password) {
            return res.status(400).json({ message: 'Username and password are required.' });
        }

        const user = users.find((item) => item.username === username);
        if (!user || !(await bcrypt.compare(password, user.password))) {
            return res.status(401).json({ message: 'Invalid username or password.' });
        }

        const token = jwt.sign({ id: user.id, username: user.username },
            JWT_SECRET, { expiresIn: JWT_EXPIRES_IN }
        );

        return res.json({ message: 'Login successful', token, username: user.username });
    } catch (error) {
        return next(error);
    }
});

function verifyToken(req, res, next) {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ message: 'Access denied. Token missing.' });
    }

    const token = authHeader.slice('Bearer '.length).trim();
    if (!token) return res.status(401).json({ message: 'Access denied. Token missing.' });

    try {
        req.user = jwt.verify(token, JWT_SECRET);
        return next();
    } catch (_error) {
        return res.status(403).json({ message: 'Invalid or expired token.' });
    }
}

app.get('/api/students', verifyToken, (_req, res) => {
    res.json({ message: 'Students retrieved successfully', students });
});

app.post('/api/students', verifyToken, (req, res) => {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const course = typeof req.body?.course === 'string' ? req.body.course.trim() : '';

    if (!name || !course) {
        return res.status(400).json({ message: 'Name and course are required.' });
    }
    if (name.length > 80 || course.length > 80) {
        return res.status(400).json({ message: 'Name and course must be 80 characters or fewer.' });
    }

    // Prevent duplicate registration (case-insensitive)
    const isDuplicate = students.some(
        (student) =>
        student.name.toLowerCase() === name.toLowerCase() &&
        student.course.toLowerCase() === course.toLowerCase()
    );

    if (isDuplicate) {
        return res.status(409).json({
            message: `${name} is already registered for ${course}.`
        });
    }

    const newStudent = { id: Date.now() + crypto.randomInt(0, 1000), name, course };
    students.push(newStudent);
    return res.status(201).json({ message: 'Student added successfully', student: newStudent });
});

app.delete('/api/students/:id', verifyToken, (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isSafeInteger(id)) {
        return res.status(400).json({ message: 'Student ID must be a valid integer.' });
    }

    const initialLength = students.length;
    students = students.filter((student) => student.id !== id);
    if (students.length === initialLength) {
        return res.status(404).json({ message: 'Student not found.' });
    }
    return res.json({ message: 'Student deleted successfully' });
});

app.use((_req, res) => res.status(404).json({ message: 'Route not found.' }));

app.use((error, _req, res, _next) => {
    console.error(error);
    res.status(500).json({ message: 'Internal server error.' });
});

async function start() {
    const passwordHash = await bcrypt.hash('admin123', 10);
    users.push({ id: 1, username: 'admin', password: passwordHash });
    app.listen(PORT, () => {
        console.log(`Backend running at http://localhost:${PORT}`);
        console.log('Demo login: admin / admin123');
    });
}

start().catch((error) => {
    console.error('Failed to start server:', error);
    process.exit(1);
});
const express = require('express');