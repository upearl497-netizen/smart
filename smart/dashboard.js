// dashboard.js - Dashboard functionality for all user roles

class DashboardManager {
    constructor() {
        this.charts = {};
        this.init();
    }

    init() {
        // Initialize dashboard based on user role
        const currentUser = auth.getCurrentUser();
        if (!currentUser) return;

        switch (currentUser.role) {
            case 'admin':
                this.initAdminDashboard();
                break;
            case 'faculty':
                this.initFacultyDashboard();
                break;
            case 'student':
                this.initStudentDashboard();
                break;
        }
    }

    initAdminDashboard() {
        this.loadAdminStats();
        this.renderAdminCharts();
        this.loadRecentActivity();
    }

    initFacultyDashboard() {
        this.loadFacultyStats();
        this.renderFacultyCharts();
        this.loadRecentSessions();
    }

    initStudentDashboard() {
        this.loadStudentStats();
        this.renderStudentCharts();
        this.loadStudentQRCode();
    }

    loadAdminStats() {
        const sessions = JSON.parse(localStorage.getItem('sessions')) || [];
        const students = JSON.parse(localStorage.getItem('students')) || [];

        // Calculate overall attendance
        let totalAttendance = 0;
        let totalRecords = 0;

        sessions.forEach(session => {
            const attendance = session.attendance || {};
            Object.values(attendance).forEach(status => {
                totalRecords++;
                if (status === 'present') totalAttendance++;
            });
        });

        const overallAttendance = totalRecords > 0 ? Math.round((totalAttendance / totalRecords) * 100) : 0;

        // Calculate defaulters (attendance < 75%)
        const studentAttendance = {};
        sessions.forEach(session => {
            Object.entries(session.attendance || {}).forEach(([studentId, status]) => {
                if (!studentAttendance[studentId]) {
                    studentAttendance[studentId] = { total: 0, present: 0 };
                }
                studentAttendance[studentId].total++;
                if (status === 'present') studentAttendance[studentId].present++;
            });
        });

        let defaulters = 0;
        Object.values(studentAttendance).forEach(stats => {
            const rate = (stats.present / stats.total) * 100;
            if (rate < 75) defaulters++;
        });

        // Update UI
        document.getElementById('overallAttendance').textContent = `${overallAttendance}%`;
        document.getElementById('totalDefaulters').textContent = defaulters;
        document.getElementById('totalSessions').textContent = sessions.length;
        document.getElementById('totalStudents').textContent = students.length;
    }

    renderAdminCharts() {
        const ctx = document.getElementById('attendanceTrendChart');
        if (!ctx) return;

        const sessions = JSON.parse(localStorage.getItem('sessions')) || [];
        const last7Days = this.getLast7Days();

        const data = last7Days.map(date => {
            const daySessions = sessions.filter(s => s.date === date);
            let totalPresent = 0;
            let totalStudents = 0;

            daySessions.forEach(session => {
                const attendance = session.attendance || {};
                Object.values(attendance).forEach(status => {
                    totalStudents++;
                    if (status === 'present') totalPresent++;
                });
            });

            return totalStudents > 0 ? Math.round((totalPresent / totalStudents) * 100) : 0;
        });

        this.charts.attendanceTrend = new Chart(ctx, {
            type: 'line',
            data: {
                labels: last7Days.map(date => new Date(date).toLocaleDateString()),
                datasets: [{
                    label: 'Attendance %',
                    data: data,
                    borderColor: '#2563eb',
                    backgroundColor: 'rgba(37, 99, 235, 0.1)',
                    tension: 0.4
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    legend: { display: false }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        max: 100
                    }
                }
            }
        });
    }

    loadFacultyStats() {
        const currentUser = auth.getCurrentUser();
        const sessions = JSON.parse(localStorage.getItem('sessions')) || [];
        const facultySessions = sessions.filter(s => s.facultyId === currentUser.id);

        // Calculate stats
        const totalSessions = facultySessions.length;
        let totalAttendance = 0;
        let totalRecords = 0;

        facultySessions.forEach(session => {
            const attendance = session.attendance || {};
            Object.values(attendance).forEach(status => {
                totalRecords++;
                if (status === 'present') totalAttendance++;
            });
        });

        const avgAttendance = totalRecords > 0 ? Math.round((totalAttendance / totalRecords) * 100) : 0;

        // Update UI
        document.getElementById('facultyTotalSessions').textContent = totalSessions;
        document.getElementById('facultyAvgAttendance').textContent = `${avgAttendance}%`;
        document.getElementById('facultyTotalStudents').textContent = this.getUniqueStudentsCount(facultySessions);
    }

    renderFacultyCharts() {
        const ctx = document.getElementById('facultyAttendanceChart');
        if (!ctx) return;

        const currentUser = auth.getCurrentUser();
        const sessions = JSON.parse(localStorage.getItem('sessions')) || [];
        const facultySessions = sessions.filter(s => s.facultyId === currentUser.id).slice(-10);

        const data = facultySessions.map(session => {
            const attendance = session.attendance || {};
            const present = Object.values(attendance).filter(status => status === 'present').length;
            const total = Object.values(attendance).length;
            return total > 0 ? Math.round((present / total) * 100) : 0;
        });

        this.charts.facultyAttendance = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: facultySessions.map(s => s.subject.substring(0, 10) + '...'),
                datasets: [{
                    label: 'Attendance %',
                    data: data,
                    backgroundColor: '#10b981'
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    legend: { display: false }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        max: 100
                    }
                }
            }
        });
    }

    loadStudentStats() {
        const currentUser = auth.getCurrentUser();
        const sessions = JSON.parse(localStorage.getItem('sessions')) || [];
        const studentSessions = sessions.filter(s => s.attendance && s.attendance[currentUser.id]);

        const totalSessions = studentSessions.length;
        const presentSessions = studentSessions.filter(s => s.attendance[currentUser.id] === 'present').length;
        const attendanceRate = totalSessions > 0 ? Math.round((presentSessions / totalSessions) * 100) : 0;

        // Update UI
        document.getElementById('studentTotalSessions').textContent = totalSessions;
        document.getElementById('studentPresentSessions').textContent = presentSessions;
        document.getElementById('studentAttendanceRate').textContent = `${attendanceRate}%`;
    }

    renderStudentCharts() {
        const ctx = document.getElementById('studentAttendanceChart');
        if (!ctx) return;

        const currentUser = auth.getCurrentUser();
        const sessions = JSON.parse(localStorage.getItem('sessions')) || [];
        const studentSessions = sessions.filter(s => s.attendance && s.attendance[currentUser.id]).slice(-10);

        const data = studentSessions.map(session => session.attendance[currentUser.id] === 'present' ? 100 : 0);

        this.charts.studentAttendance = new Chart(ctx, {
            type: 'line',
            data: {
                labels: studentSessions.map(s => new Date(s.date).toLocaleDateString()),
                datasets: [{
                    label: 'Attendance',
                    data: data,
                    borderColor: data.map(val => val === 100 ? '#10b981' : '#ef4444'),
                    backgroundColor: 'rgba(16, 185, 129, 0.1)',
                    tension: 0.4,
                    pointBackgroundColor: data.map(val => val === 100 ? '#10b981' : '#ef4444')
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    legend: { display: false }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        max: 100,
                        ticks: {
                            callback: function(value) {
                                return value === 100 ? 'Present' : 'Absent';
                            }
                        }
                    }
                }
            }
        });
    }

    loadStudentQRCode() {
        const currentUser = auth.getCurrentUser();
        const qrContainer = document.getElementById('studentQRCode');
        if (!qrContainer) return;

        // Generate QR code for student
        const qrData = `STUDENT_${currentUser.id}_${currentUser.studentId}`;
        qrContainer.innerHTML = `<div class="text-center">
            <div id="qrcode"></div>
            <p class="mt-2">Scan this QR code for attendance</p>
            <small class="text-muted">ID: ${currentUser.studentId}</small>
        </div>`;

        // Use QRCode library to generate QR
        if (typeof QRCode !== 'undefined') {
            new QRCode(document.getElementById("qrcode"), {
                text: qrData,
                width: 128,
                height: 128
            });
        }
    }

    loadRecentActivity() {
        const sessions = JSON.parse(localStorage.getItem('sessions')) || [];
        const recentSessions = sessions.slice(-5).reverse();

        const activityList = document.getElementById('recentActivity');
        if (!activityList) return;

        activityList.innerHTML = recentSessions.map(session => `
            <li class="list-group-item d-flex justify-content-between align-items-center">
                ${session.subject} - ${session.facultyName}
                <span class="badge bg-primary">${new Date(session.date).toLocaleDateString()}</span>
            </li>
        `).join('');
    }

    loadRecentSessions() {
        const currentUser = auth.getCurrentUser();
        const sessions = JSON.parse(localStorage.getItem('sessions')) || [];
        const facultySessions = sessions.filter(s => s.facultyId === currentUser.id).slice(-5).reverse();

        const sessionsList = document.getElementById('recentSessions');
        if (!sessionsList) return;

        sessionsList.innerHTML = facultySessions.map(session => {
            const attendance = session.attendance || {};
            const present = Object.values(attendance).filter(status => status === 'present').length;
            const total = Object.values(attendance).length;

            return `
                <tr>
                    <td>${session.subject}</td>
                    <td>${new Date(session.date).toLocaleDateString()}</td>
                    <td>${session.startTime} - ${session.endTime}</td>
                    <td>${present}/${total}</td>
                    <td><span class="badge bg-success">${Math.round((present/total)*100)}%</span></td>
                </tr>
            `;
        }).join('');
    }

    getLast7Days() {
        const dates = [];
        for (let i = 6; i >= 0; i--) {
            const date = new Date();
            date.setDate(date.getDate() - i);
            dates.push(date.toISOString().split('T')[0]);
        }
        return dates;
    }

    getUniqueStudentsCount(sessions) {
        const studentIds = new Set();
        sessions.forEach(session => {
            Object.keys(session.attendance || {}).forEach(studentId => {
                studentIds.add(studentId);
            });
        });
        return studentIds.size;
    }
}

// Global dashboard instance
const dashboard = new DashboardManager();