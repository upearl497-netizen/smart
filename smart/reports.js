// reports.js - Reports and analytics functionality

class ReportsManager {
    constructor() {
        this.currentReportType = 'class';
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.generateReport();
    }

    setupEventListeners() {
        const reportTypeSelect = document.getElementById('reportType');
        const classSelect = document.getElementById('reportClass');
        const dateFrom = document.getElementById('dateFrom');
        const dateTo = document.getElementById('dateTo');
        const generateBtn = document.getElementById('generateReport');

        if (reportTypeSelect) {
            reportTypeSelect.addEventListener('change', () => {
                this.currentReportType = reportTypeSelect.value;
                this.updateFilters();
                this.generateReport();
            });
        }

        if (classSelect) {
            classSelect.addEventListener('change', () => this.generateReport());
        }

        if (dateFrom) {
            dateFrom.addEventListener('change', () => this.generateReport());
        }

        if (dateTo) {
            dateTo.addEventListener('change', () => this.generateReport());
        }

        if (generateBtn) {
            generateBtn.addEventListener('click', () => this.generateReport());
        }
    }

    updateFilters() {
        const classFilter = document.getElementById('classFilter');
        const studentFilter = document.getElementById('studentFilter');
        const facultyFilter = document.getElementById('facultyFilter');

        // Hide all filters first
        [classFilter, studentFilter, facultyFilter].forEach(filter => {
            if (filter) filter.style.display = 'none';
        });

        // Show relevant filter based on report type
        switch (this.currentReportType) {
            case 'class':
                if (classFilter) classFilter.style.display = 'block';
                break;
            case 'student':
                if (studentFilter) studentFilter.style.display = 'block';
                break;
            case 'faculty':
                if (facultyFilter) facultyFilter.style.display = 'block';
                break;
        }
    }

    generateReport() {
        const reportData = this.getReportData();
        this.updateSummaryCards(reportData);
        this.renderCharts(reportData);
        this.renderTable(reportData);
    }

    getReportData() {
        const sessions = JSON.parse(localStorage.getItem('sessions')) || [];
        const students = JSON.parse(localStorage.getItem('students')) || [];
        const users = JSON.parse(localStorage.getItem('users')) || [];

        // Apply filters
        const classFilter = document.getElementById('reportClass')?.value;
        const studentFilter = document.getElementById('reportStudent')?.value;
        const facultyFilter = document.getElementById('reportFaculty')?.value;
        const dateFrom = document.getElementById('dateFrom')?.value;
        const dateTo = document.getElementById('dateTo')?.value;

        let filteredSessions = sessions;

        // Date filter
        if (dateFrom) {
            filteredSessions = filteredSessions.filter(s => s.date >= dateFrom);
        }
        if (dateTo) {
            filteredSessions = filteredSessions.filter(s => s.date <= dateTo);
        }

        // Type-specific filters
        switch (this.currentReportType) {
            case 'class':
                if (classFilter) {
                    const classStudents = students.filter(s => s.class === classFilter).map(s => s.id);
                    filteredSessions = filteredSessions.filter(s =>
                        Object.keys(s.attendance || {}).some(studentId => classStudents.includes(parseInt(studentId)))
                    );
                }
                break;
            case 'student':
                if (studentFilter) {
                    filteredSessions = filteredSessions.filter(s =>
                        s.attendance && s.attendance[studentFilter]
                    );
                }
                break;
            case 'faculty':
                if (facultyFilter) {
                    filteredSessions = filteredSessions.filter(s => s.facultyId == facultyFilter);
                }
                break;
        }

        return {
            sessions: filteredSessions,
            students: students,
            users: users,
            type: this.currentReportType
        };
    }

    updateSummaryCards(data) {
        const { sessions, students, users } = data;

        // Calculate summary statistics
        let totalSessions = sessions.length;
        let totalAttendanceRecords = 0;
        let totalPresent = 0;
        let defaulters = 0;

        // Calculate attendance by student
        const studentStats = {};

        sessions.forEach(session => {
            const attendance = session.attendance || {};
            Object.entries(attendance).forEach(([studentId, status]) => {
                if (!studentStats[studentId]) {
                    studentStats[studentId] = { total: 0, present: 0 };
                }
                studentStats[studentId].total++;
                totalAttendanceRecords++;
                if (status === 'present') {
                    studentStats[studentId].present++;
                    totalPresent++;
                }
            });
        });

        // Calculate defaulters (attendance < 75%)
        Object.values(studentStats).forEach(stats => {
            const rate = stats.total > 0 ? (stats.present / stats.total) * 100 : 0;
            if (rate < 75) defaulters++;
        });

        const avgAttendance = totalAttendanceRecords > 0 ? Math.round((totalPresent / totalAttendanceRecords) * 100) : 0;

        // Update UI
        const totalSessionsEl = document.getElementById('totalSessions');
        const avgAttendanceEl = document.getElementById('avgAttendance');
        const totalDefaultersEl = document.getElementById('totalDefaulters');
        const totalStudentsEl = document.getElementById('totalStudents');

        if (totalSessionsEl) totalSessionsEl.textContent = totalSessions;
        if (avgAttendanceEl) avgAttendanceEl.textContent = `${avgAttendance}%`;
        if (totalDefaultersEl) totalDefaultersEl.textContent = defaulters;
        if (totalStudentsEl) totalStudentsEl.textContent = Object.keys(studentStats).length;
    }

    renderCharts(data) {
        const { sessions, students, type } = data;

        this.renderAttendanceChart(sessions, type);
        this.renderTrendChart(sessions);
    }

    renderAttendanceChart(sessions, type) {
        const ctx = document.getElementById('attendanceChart');
        if (!ctx) return;

        let labels = [];
        let data = [];

        switch (type) {
            case 'class':
                // Group by class
                const classStats = {};
                sessions.forEach(session => {
                    const attendance = session.attendance || {};
                    Object.entries(attendance).forEach(([studentId, status]) => {
                        const student = students.find(s => s.id == studentId);
                        if (student) {
                            if (!classStats[student.class]) {
                                classStats[student.class] = { total: 0, present: 0 };
                            }
                            classStats[student.class].total++;
                            if (status === 'present') classStats[student.class].present++;
                        }
                    });
                });

                labels = Object.keys(classStats);
                data = labels.map(cls => {
                    const stats = classStats[cls];
                    return stats.total > 0 ? Math.round((stats.present / stats.total) * 100) : 0;
                });
                break;

            case 'student':
                // Individual student attendance
                const studentStats = {};
                sessions.forEach(session => {
                    const attendance = session.attendance || {};
                    Object.entries(attendance).forEach(([studentId, status]) => {
                        if (!studentStats[studentId]) {
                            studentStats[studentId] = { total: 0, present: 0 };
                        }
                        studentStats[studentId].total++;
                        if (status === 'present') studentStats[studentId].present++;
                    });
                });

                labels = Object.keys(studentStats).map(id => {
                    const student = students.find(s => s.id == id);
                    return student ? student.name : `Student ${id}`;
                });
                data = Object.values(studentStats).map(stats =>
                    stats.total > 0 ? Math.round((stats.present / stats.total) * 100) : 0
                );
                break;

            case 'faculty':
                // Faculty performance
                const facultyStats = {};
                sessions.forEach(session => {
                    if (!facultyStats[session.facultyName]) {
                        facultyStats[session.facultyName] = { total: 0, present: 0 };
                    }
                    const attendance = session.attendance || {};
                    Object.entries(attendance).forEach(([studentId, status]) => {
                        facultyStats[session.facultyName].total++;
                        if (status === 'present') facultyStats[session.facultyName].present++;
                    });
                });

                labels = Object.keys(facultyStats);
                data = labels.map(faculty => {
                    const stats = facultyStats[faculty];
                    return stats.total > 0 ? Math.round((stats.present / stats.total) * 100) : 0;
                });
                break;
        }

        if (this.attendanceChart) {
            this.attendanceChart.destroy();
        }

        this.attendanceChart = new Chart(ctx, {
            type: 'pie',
            data: {
                labels: labels,
                datasets: [{
                    data: data,
                    backgroundColor: [
                        '#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0',
                        '#9966FF', '#FF9F40', '#FF6384', '#C9CBCF'
                    ]
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    legend: {
                        position: 'bottom'
                    }
                }
            }
        });
    }

    renderTrendChart(sessions) {
        const ctx = document.getElementById('trendChart');
        if (!ctx) return;

        // Group sessions by date
        const dateStats = {};
        sessions.forEach(session => {
            if (!dateStats[session.date]) {
                dateStats[session.date] = { total: 0, present: 0 };
            }
            const attendance = session.attendance || {};
            Object.entries(attendance).forEach(([studentId, status]) => {
                dateStats[session.date].total++;
                if (status === 'present') dateStats[session.date].present++;
            });
        });

        const sortedDates = Object.keys(dateStats).sort();
        const data = sortedDates.map(date => {
            const stats = dateStats[date];
            return stats.total > 0 ? Math.round((stats.present / stats.total) * 100) : 0;
        });

        if (this.trendChart) {
            this.trendChart.destroy();
        }

        this.trendChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: sortedDates.map(date => new Date(date).toLocaleDateString()),
                datasets: [{
                    label: 'Attendance Trend (%)',
                    data: data,
                    borderColor: '#2563eb',
                    backgroundColor: 'rgba(37, 99, 235, 0.1)',
                    tension: 0.4
                }]
            },
            options: {
                responsive: true,
                scales: {
                    y: {
                        beginAtZero: true,
                        max: 100
                    }
                }
            }
        });
    }

    renderTable(data) {
        const { sessions, students, users, type } = data;
        const tableBody = document.getElementById('reportTableBody');
        if (!tableBody) return;

        let rows = [];

        switch (type) {
            case 'class':
                // Class-wise report
                const classData = {};
                sessions.forEach(session => {
                    const attendance = session.attendance || {};
                    Object.entries(attendance).forEach(([studentId, status]) => {
                        const student = students.find(s => s.id == studentId);
                        if (student) {
                            if (!classData[student.class]) {
                                classData[student.class] = { students: 0, present: 0, sessions: 0 };
                            }
                            classData[student.class].students++;
                            classData[student.class].sessions++;
                            if (status === 'present') classData[student.class].present++;
                        }
                    });
                });

                rows = Object.entries(classData).map(([className, stats]) => `
                    <tr>
                        <td>${className}</td>
                        <td>${stats.students}</td>
                        <td>${stats.sessions}</td>
                        <td>${stats.present}</td>
                        <td>${Math.round((stats.present / stats.sessions) * 100)}%</td>
                    </tr>
                `);
                break;

            case 'student':
                // Student-wise report
                const studentData = {};
                sessions.forEach(session => {
                    const attendance = session.attendance || {};
                    Object.entries(attendance).forEach(([studentId, status]) => {
                        if (!studentData[studentId]) {
                            studentData[studentId] = { name: '', class: '', total: 0, present: 0 };
                            const student = students.find(s => s.id == studentId);
                            if (student) {
                                studentData[studentId].name = student.name;
                                studentData[studentId].class = student.class;
                            }
                        }
                        studentData[studentId].total++;
                        if (status === 'present') studentData[studentId].present++;
                    });
                });

                rows = Object.entries(studentData).map(([studentId, stats]) => `
                    <tr>
                        <td>${stats.name}</td>
                        <td>${stats.class}</td>
                        <td>${stats.total}</td>
                        <td>${stats.present}</td>
                        <td>${stats.total > 0 ? Math.round((stats.present / stats.total) * 100) : 0}%</td>
                    </tr>
                `);
                break;

            case 'faculty':
                // Faculty-wise report
                const facultyData = {};
                sessions.forEach(session => {
                    if (!facultyData[session.facultyName]) {
                        facultyData[session.facultyName] = { sessions: 0, totalAttendance: 0, present: 0 };
                    }
                    facultyData[session.facultyName].sessions++;
                    const attendance = session.attendance || {};
                    Object.entries(attendance).forEach(([studentId, status]) => {
                        facultyData[session.facultyName].totalAttendance++;
                        if (status === 'present') facultyData[session.facultyName].present++;
                    });
                });

                rows = Object.entries(facultyData).map(([facultyName, stats]) => `
                    <tr>
                        <td>${facultyName}</td>
                        <td>${stats.sessions}</td>
                        <td>${stats.totalAttendance}</td>
                        <td>${stats.present}</td>
                        <td>${stats.totalAttendance > 0 ? Math.round((stats.present / stats.totalAttendance) * 100) : 0}%</td>
                    </tr>
                `);
                break;
        }

        tableBody.innerHTML = rows.join('');
    }

    exportReport() {
        // This would implement export functionality
        alert('Export functionality would be implemented here (PDF/Excel download)');
    }
}

// Global reports instance
const reportsManager = new ReportsManager();