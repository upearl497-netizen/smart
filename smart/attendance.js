// attendance.js - Attendance marking and QR code functionality

class AttendanceManager {
    constructor() {
        this.scanning = false;
        this.stream = null;
        this.init();
    }

    init() {
        // QR scanning disabled — scanner removed per project settings
        // this.setupQRScanner();
        this.loadAttendanceData();
    }

    setupQRScanner() {
        // Scanner UI removed; keep function for compatibility but do nothing
        return;
    }

    async startScanning() {
        // QR scanning removed — no-op
        utils.showAlert && utils.showAlert('QR scanning is disabled in this deployment', 'info');
        return;
    }

    stopScanning() {
        // No-op for disabled scanner
        this.scanning = false;
        return;
    }

    scanQRCode() {
        // scanner removed
        return;
    }

    processQRCode(qrData) {
        console.log('QR Code detected:', qrData);

        // Handle different QR code types
        if (qrData.startsWith('SESSION_')) {
            this.markAttendanceFromSession(qrData);
        } else if (qrData.startsWith('STUDENT_')) {
            this.markStudentAttendance(qrData);
        } else {
            alert('Invalid QR code format');
        }
    }

    markAttendanceFromSession(sessionQR) {
        const sessions = JSON.parse(localStorage.getItem('sessions')) || [];
        const session = sessions.find(s => s.qrCode === sessionQR);

        if (!session) {
            alert('Session not found or expired');
            return;
        }

        // Show session details and allow manual attendance marking
        this.showSessionAttendance(session);
    }

    markStudentAttendance(studentQR) {
        const parts = studentQR.split('_');
        if (parts.length < 3) {
            alert('Invalid student QR code');
            return;
        }

        const studentId = parts[1];
        const student = JSON.parse(localStorage.getItem('students')) || []
            .find(s => s.id == studentId);

        if (!student) {
            alert('Student not found');
            return;
        }

        // Find active session (this would need to be improved in a real app)
        const sessions = JSON.parse(localStorage.getItem('sessions')) || [];
        const today = new Date().toISOString().split('T')[0];
        const activeSession = sessions.find(s => s.date === today && s.facultyId === auth.getCurrentUser().id);

        if (!activeSession) {
            alert('No active session found for today');
            return;
        }

        // Mark attendance
        if (!activeSession.attendance) activeSession.attendance = {};
        activeSession.attendance[studentId] = 'present';

        // Update localStorage
        localStorage.setItem('sessions', JSON.stringify(sessions));

        alert(`Attendance marked for ${student.name}`);
        this.loadAttendanceData();
    }

    showSessionAttendance(session) {
        const attendanceTable = document.getElementById('attendanceTable');
        if (!attendanceTable) return;

        const students = JSON.parse(localStorage.getItem('students')) || [];
        const tbody = attendanceTable.querySelector('tbody');

        tbody.innerHTML = students.map(student => {
            const status = session.attendance && session.attendance[student.id] ? session.attendance[student.id] : 'absent';
            return `
                <tr>
                    <td>${student.studentId}</td>
                    <td>${student.name}</td>
                    <td>${student.class}</td>
                    <td>
                        <select class="form-select attendance-select" data-student-id="${student.id}">
                            <option value="present" ${status === 'present' ? 'selected' : ''}>Present</option>
                            <option value="absent" ${status === 'absent' ? 'selected' : ''}>Absent</option>
                            <option value="late" ${status === 'late' ? 'selected' : ''}>Late</option>
                        </select>
                    </td>
                </tr>
            `;
        }).join('');

        // Add event listeners for attendance changes
        document.querySelectorAll('.attendance-select').forEach(select => {
            select.addEventListener('change', (e) => {
                this.updateAttendance(session.id, e.target.dataset.studentId, e.target.value);
            });
        });
    }

    updateAttendance(sessionId, studentId, status) {
        const sessions = JSON.parse(localStorage.getItem('sessions')) || [];
        const session = sessions.find(s => s.id === sessionId);

        if (session) {
            if (!session.attendance) session.attendance = {};
            session.attendance[studentId] = status;
            localStorage.setItem('sessions', JSON.stringify(sessions));
        }
    }

    loadAttendanceData() {
        const sessions = JSON.parse(localStorage.getItem('sessions')) || [];
        const currentUser = auth.getCurrentUser();

        if (currentUser.role === 'faculty') {
            const facultySessions = sessions.filter(s => s.facultyId === currentUser.id);
            this.displayFacultySessions(facultySessions);
        }
    }

    displayFacultySessions(sessions) {
        const sessionsList = document.getElementById('facultySessionsList');
        if (!sessionsList) return;

        sessionsList.innerHTML = sessions.map(session => {
            const attendance = session.attendance || {};
            const present = Object.values(attendance).filter(status => status === 'present').length;
            const total = Object.keys(attendance).length;

            return `
                <tr>
                    <td>${session.subject}</td>
                    <td>${new Date(session.date).toLocaleDateString()}</td>
                    <td>${session.startTime} - ${session.endTime}</td>
                    <td>${present}/${total}</td>
                    <td><span class="badge bg-success">${total > 0 ? Math.round((present/total)*100) : 0}%</span></td>
                    <td>
                        <button class="btn btn-sm btn-primary" onclick="attendanceManager.showSessionAttendanceModal(${session.id})">View</button>
                    </td>
                </tr>
            `;
        }).join('');
    }

    showSessionAttendanceModal(sessionId) {
        const sessions = JSON.parse(localStorage.getItem('sessions')) || [];
        const session = sessions.find(s => s.id === sessionId);

        if (session) {
            // This would open a modal to show/edit attendance
            alert(`Viewing attendance for ${session.subject} on ${session.date}`);
        }
    }

    createSession(sessionData) {
        const sessions = JSON.parse(localStorage.getItem('sessions')) || [];
        const currentUser = auth.getCurrentUser();

        const newSession = {
            id: Date.now(),
            subject: sessionData.subject,
            class: sessionData.class || sessionData.className || '',
            mode: sessionData.mode || '',
            facultyId: currentUser.id,
            facultyName: currentUser.name,
            date: sessionData.date,
            startTime: sessionData.startTime,
            endTime: sessionData.endTime,
            qrCode: `SESSION_${Date.now()}_QR`,
            attendance: {}
        };

        sessions.push(newSession);
        localStorage.setItem('sessions', JSON.stringify(sessions));

        // Generate QR code for the session
        this.generateSessionQR(newSession);

        return newSession;
    }

    generateSessionQR(session) {
        // Support multiple container IDs used across pages
        const containerIds = ['sessionQRCode', 'sessionQrcode', 'qrcode', 'qrcodeContainer'];
        let qrContainer = null;
        for (const id of containerIds) {
            const el = document.getElementById(id);
            if (el) { qrContainer = el; break; }
        }

        // If a full session card (faculty dashboard) exists, populate its fields
        try {
            const subjEl = document.getElementById('qrSubject'); if (subjEl) subjEl.textContent = session.subject || '';
            const classEl = document.getElementById('qrClass'); if (classEl) classEl.textContent = session.class || '';
            const modeEl = document.getElementById('qrMode'); if (modeEl) modeEl.textContent = session.mode || '';
            const dateEl = document.getElementById('qrDate'); if (dateEl) dateEl.textContent = session.date || '';
            const idEl = document.getElementById('qrSessionId'); if (idEl) idEl.textContent = session.id || '';
            const qrCard = document.getElementById('qrCard'); if (qrCard) qrCard.style.display = 'block';
        } catch (e) { console.error('Error populating session fields', e); }

        if (!qrContainer) {
            // nothing to render into
            return;
        }

        // If container is not the element to render into directly, clear and create inner holder
        let renderTarget = qrContainer;
        if (qrContainer.id === 'qrcode' || qrContainer.id === 'sessionQrcode' || qrContainer.id === 'qrcodeContainer') {
            // use it directly
            renderTarget.innerHTML = '';
        } else {
            renderTarget.innerHTML = '';
        }

        const qrText = session.qrCode || (`SESSION_${session.id}`);

        // If QRCode lib available, render into a fresh div inside the container
        if (typeof QRCode !== 'undefined') {
            // create a target element to host QR
            const hostId = (qrContainer.id === 'sessionQrcode' || qrContainer.id === 'qrcode') ? qrContainer.id : (qrContainer.id + '_host');
            let host = document.getElementById(hostId);
            if (!host) {
                host = document.createElement('div'); host.id = hostId; qrContainer.appendChild(host);
            } else {
                host.innerHTML = '';
            }
            try {
                new QRCode(host, { text: qrText, width: 200, height: 200 });
            } catch (err) {
                console.error('QRCode render error', err);
                host.textContent = qrText;
            }
        } else {
            // fallback to plain text
            qrContainer.textContent = qrText;
        }
    }
}

// Global attendance instance
const attendanceManager = new AttendanceManager();