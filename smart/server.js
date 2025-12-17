// Minimal backend for Attendance Tracker (Express)
const express = require('express');
const fs = require('fs');
const path = require('path');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

const DB_PATH = path.join(__dirname, 'db.json');

function readDB(){
    try{
        const raw = fs.readFileSync(DB_PATH, 'utf8');
        return JSON.parse(raw);
    }catch(e){
        return { users: [], students: [], sessions: [] };
    }
}

function writeDB(data){
    fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2));
}

// Seed db if missing
if (!fs.existsSync(DB_PATH)) {
    const seed = {
        users: [
            { id: 1, name: 'Admin User', email: 'admin@demo.com', password: 'admin123', role: 'admin' },
            { id: 2, name: 'Dr. John Smith', email: 'faculty@demo.com', password: 'faculty123', role: 'faculty' },
            { id: 3, name: 'Alice Johnson', email: 'student@demo.com', password: 'student123', role: 'student' }
        ],
        students: [
            { id: 1, name: 'Alice Johnson', email: 'student@demo.com', class: 'BCA 1', studentId: 'STU001', mobile: '9876543210', gender: 'Female' }
        ],
        sessions: []
    };
    writeDB(seed);
}

// Users
app.get('/api/users', (req, res) => {
    const db = readDB(); res.json(db.users);
});

app.post('/api/users', (req, res) => {
    const db = readDB();
    const user = Object.assign({ id: Date.now() }, req.body);
    db.users.push(user); writeDB(db); res.json(user);
});

// Students
app.get('/api/students', (req, res) => {
    const db = readDB(); res.json(db.students);
});

app.post('/api/students', (req, res) => {
    const db = readDB();
    const student = Object.assign({ id: Date.now(), studentId: `STU${String(db.students.length+1).padStart(3,'0')}` }, req.body);
    db.students.push(student); writeDB(db); res.json(student);
});

// Sessions
app.get('/api/sessions', (req, res) => {
    const db = readDB(); res.json(db.sessions);
});

app.post('/api/sessions', (req, res) => {
    const db = readDB();
    const session = Object.assign({ id: Date.now() }, req.body);
    db.sessions.push(session); writeDB(db); res.json(session);
});

// Reports
app.get('/api/reports', (req, res) => {
    const db = readDB(); res.json(db.reports || []);
});

app.post('/api/reports', (req, res) => {
    const db = readDB();
    if (!db.reports) db.reports = [];
    const report = Object.assign({ id: Date.now() }, req.body);
    db.reports.push(report); writeDB(db); res.json(report);
});

// Simple auth (login) endpoint
app.post('/api/login', (req, res) => {
    const { email, password, role } = req.body || {};
    const db = readDB();
    const user = db.users.find(u => u.email === email && u.password === password && (!role || u.role === role));
    if (user) res.json({ success: true, user });
    else res.status(401).json({ success: false, message: 'Invalid credentials' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Backend running on http://localhost:${PORT}`));
