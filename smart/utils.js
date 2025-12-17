// utils.js - Common utility functions

class Utils {
    static formatDate(dateString) {
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    }

    static formatTime(timeString) {
        // Convert 24-hour format to 12-hour format
        const [hours, minutes] = timeString.split(':');
        const hour = parseInt(hours);
        const ampm = hour >= 12 ? 'PM' : 'AM';
        const displayHour = hour % 12 || 12;
        return `${displayHour}:${minutes} ${ampm}`;
    }

    static calculateAttendanceRate(present, total) {
        if (total === 0) return 0;
        return Math.round((present / total) * 100);
    }

    static getAttendanceStatusColor(status) {
        switch (status) {
            case 'present': return 'success';
            case 'absent': return 'danger';
            case 'late': return 'warning';
            default: return 'secondary';
        }
    }

    static showAlert(message, type = 'info') {
        // Create alert element
        const alertDiv = document.createElement('div');
        alertDiv.className = `alert alert-${type} alert-dismissible fade show position-fixed`;
        alertDiv.style.cssText = 'top: 20px; right: 20px; z-index: 9999; min-width: 300px;';
        alertDiv.innerHTML = `
            ${message}
            <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
        `;

        // Add to page
        document.body.appendChild(alertDiv);

        // Auto remove after 5 seconds
        setTimeout(() => {
            if (alertDiv.parentNode) {
                alertDiv.remove();
            }
        }, 5000);
    }

    static confirmDialog(message) {
        return confirm(message);
    }

    static validateEmail(email) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    }

    static validatePhone(phone) {
        const phoneRegex = /^\d{10}$/;
        return phoneRegex.test(phone);
    }

    static generateStudentId() {
        const students = JSON.parse(localStorage.getItem('students')) || [];
        return `STU${String(students.length + 1).padStart(3, '0')}`;
    }

    static getStudentsByClass(className) {
        const students = JSON.parse(localStorage.getItem('students')) || [];
        return students.filter(student => student.class === className);
    }

    static getSessionsByDateRange(startDate, endDate) {
        const sessions = JSON.parse(localStorage.getItem('sessions')) || [];
        return sessions.filter(session => {
            return session.date >= startDate && session.date <= endDate;
        });
    }

    static getSessionsByFaculty(facultyId) {
        const sessions = JSON.parse(localStorage.getItem('sessions')) || [];
        return sessions.filter(session => session.facultyId === facultyId);
    }

    static getStudentAttendanceStats(studentId) {
        const sessions = JSON.parse(localStorage.getItem('sessions')) || [];
        const studentSessions = sessions.filter(s => s.attendance && s.attendance[studentId]);

        const stats = {
            total: studentSessions.length,
            present: 0,
            absent: 0,
            late: 0,
            rate: 0
        };

        studentSessions.forEach(session => {
            const status = session.attendance[studentId];
            if (status === 'present') stats.present++;
            else if (status === 'absent') stats.absent++;
            else if (status === 'late') stats.late++;
        });

        stats.rate = stats.total > 0 ? Math.round((stats.present / stats.total) * 100) : 0;

        return stats;
    }

    static getFacultyStats(facultyId) {
        const sessions = this.getSessionsByFaculty(facultyId);

        const stats = {
            totalSessions: sessions.length,
            totalAttendanceRecords: 0,
            totalPresent: 0,
            avgAttendance: 0
        };

        sessions.forEach(session => {
            const attendance = session.attendance || {};
            Object.values(attendance).forEach(status => {
                stats.totalAttendanceRecords++;
                if (status === 'present') stats.totalPresent++;
            });
        });

        stats.avgAttendance = stats.totalAttendanceRecords > 0 ?
            Math.round((stats.totalPresent / stats.totalAttendanceRecords) * 100) : 0;

        return stats;
    }

    static exportToCSV(data, filename) {
        const csvContent = "data:text/csv;charset=utf-8,"
            + data.map(row => row.join(",")).join("\n");

        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", filename);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }

    static debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    }

    static throttle(func, limit) {
        let inThrottle;
        return function() {
            const args = arguments;
            const context = this;
            if (!inThrottle) {
                func.apply(context, args);
                inThrottle = true;
                setTimeout(() => inThrottle = false, limit);
            }
        }
    }

    static loadScript(url) {
        return new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = url;
            script.onload = resolve;
            script.onerror = reject;
            document.head.appendChild(script);
        });
    }

    static loadCSS(url) {
        return new Promise((resolve, reject) => {
            const link = document.createElement('link');
            link.rel = 'stylesheet';
            link.href = url;
            link.onload = resolve;
            link.onerror = reject;
            document.head.appendChild(link);
        });
    }
}

// Global utilities
const utils = Utils;

// --- Simple API helpers: try backend then fallback to localStorage ---
Utils.apiBase = 'http://localhost:3000/api';

Utils.apiFetch = async function(path, options = {}) {
    const url = Utils.apiBase + path;
    try {
        const res = await fetch(url, Object.assign({ headers: { 'Content-Type': 'application/json' } }, options));
        if (!res.ok) throw new Error('API error');
        return await res.json();
    } catch (e) {
        // backend not available or error; return null so callers can fallback
        return null;
    }
};

Utils.getStudents = async function() {
    const api = await Utils.apiFetch('/students');
    if (api) return api;
    return JSON.parse(localStorage.getItem('students')) || [];
};

Utils.saveStudent = async function(student) {
    const api = await Utils.apiFetch('/students', { method: 'POST', body: JSON.stringify(student) });
    if (api) return api;
    const students = JSON.parse(localStorage.getItem('students')) || [];
    students.push(student);
    localStorage.setItem('students', JSON.stringify(students));
    return student;
};

Utils.getUsers = async function() {
    const api = await Utils.apiFetch('/users');
    if (api) return api;
    return JSON.parse(localStorage.getItem('users')) || [];
};

Utils.getSessions = async function() {
    const api = await Utils.apiFetch('/sessions');
    if (api) return api;
    return JSON.parse(localStorage.getItem('sessions')) || [];
};

Utils.getReports = async function() {
    const api = await Utils.apiFetch('/reports');
    if (api) return api;
    return JSON.parse(localStorage.getItem('reports')) || [];
};

Utils.saveReport = async function(report) {
    const api = await Utils.apiFetch('/reports', { method: 'POST', body: JSON.stringify(report) });
    if (api) return api;
    const reports = JSON.parse(localStorage.getItem('reports')) || [];
    reports.push(report);
    localStorage.setItem('reports', JSON.stringify(reports));
    return report;
};

Utils.saveUser = async function(user) {
    const api = await Utils.apiFetch('/users', { method: 'POST', body: JSON.stringify(user) });
    if (api) return api;
    const users = JSON.parse(localStorage.getItem('users')) || [];
    users.push(user);
    localStorage.setItem('users', JSON.stringify(users));
    return user;
};

// Attendance helpers
Utils.markAttendance = async function({ studentId, className, sessionName = 'Practical', date = null, present = true }) {
    const sessions = JSON.parse(localStorage.getItem('sessions')) || [];
    const d = date || new Date().toISOString().split('T')[0];
    // find existing session for class/sessionName/date
    let session = sessions.find(s => s.date === d && s.class === className && s.subject === sessionName);
    if (!session) {
        session = { id: Date.now(), subject: sessionName, class: className, mode: 'offline', date: d, startTime: '', endTime: '', facultyId: ( (window.auth && auth.getCurrentUser && auth.getCurrentUser().id) || 0 ), facultyName: (window.auth && auth.getCurrentUser && auth.getCurrentUser().name) || '', qrCode: `SESSION_${Date.now()}_QR`, attendance: {} };
        sessions.push(session);
    }
    if (!session.attendance) session.attendance = {};
    session.attendance[studentId] = present ? 'present' : 'absent';
    localStorage.setItem('sessions', JSON.stringify(sessions));
    return session;
};

Utils.generateReport = async function({ period = 'daily', className = null, sinceDays = 14 } = {}) {
    const sessions = JSON.parse(localStorage.getItem('sessions')) || [];
    const students = JSON.parse(localStorage.getItem('students')) || [];
    const today = new Date();
    let startDate = new Date();
    if (period === 'daily') startDate.setDate(today.getDate() - (sinceDays || 14));
    else if (period === 'weekly') startDate.setDate(today.getDate() - ((sinceDays || 84))); // weeks*7
    else if (period === 'monthly') startDate.setMonth(today.getMonth() - (sinceDays || 6));

    const startKey = startDate.toISOString().split('T')[0];
    // filter sessions
    const filtered = sessions.filter(s => {
        if (className && s.class !== className) return false;
        if (!s.date) return false;
        return s.date >= startKey && s.date <= today.toISOString().split('T')[0];
    });

    // compute per-student stats
    const map = {};
    students.forEach(st => { if (!className || st.class === className) map[st.id] = { student: st, total: 0, present: 0, rate: 0 }; });
    filtered.forEach(s => {
        const attendance = s.attendance || {};
        Object.keys(attendance).forEach(k => {
            if (!map[k]) return;
            map[k].total++;
            if (attendance[k] === 'present') map[k].present++;
        });
    });
    const rows = Object.values(map).map(r => ({ id: r.student.id, name: r.student.name, studentId: r.student.studentId, class: r.student.class, total: r.total, present: r.present, rate: r.total>0? Math.round((r.present / r.total) * 100): 0 }));
    return { sessions: filtered, report: rows };
};

Utils.exportToCSV = function(rows, filename = 'report.csv') {
    // rows: array of objects or arrays
    if (!rows || !rows.length) return null;
    const keys = Array.isArray(rows[0]) ? null : Object.keys(rows[0]);
    const csv = [];
    if (keys) csv.push(keys.join(','));
    rows.forEach(r => {
        if (keys) csv.push(keys.map(k => (r[k] !== undefined ? String(r[k]).replace(/"/g,'""') : '')).join(','));
        else csv.push(r.join(','));
    });
    const content = 'data:text/csv;charset=utf-8,' + csv.join('\n');
    const link = document.createElement('a'); link.href = encodeURI(content); link.download = filename; document.body.appendChild(link); link.click(); link.remove();
    return true;
};

Utils.getTimetable = async function(className) {
    const timetables = JSON.parse(localStorage.getItem('timetables')) || {};
    return timetables[className] || [];
};

Utils.saveTimetable = async function(className, data) {
    const timetables = JSON.parse(localStorage.getItem('timetables')) || {};
    timetables[className] = data;
    localStorage.setItem('timetables', JSON.stringify(timetables));
    return data;
};
