// auth.js - Authentication and user management functions

class AuthManager {
    constructor() {
        this.currentUser = null;
        this.init();
    }

    init() {
        this.currentUser = JSON.parse(localStorage.getItem('currentUser'));
        this.initializeDummyData();
    }

    initializeDummyData() {
        // Initialize dummy users if not exists
        if (!localStorage.getItem('users')) {
            const dummyUsers = [
                {
                    id: 1,
                    name: 'Admin User',
                    email: 'admin@demo.com',
                    password: 'admin123',
                    role: 'admin'
                },
                {
                    id: 2,
                    name: 'Dr. John Smith',
                    email: 'faculty@demo.com',
                    password: 'faculty123',
                    role: 'faculty',
                    subject: 'Computer Science'
                },
                {
                    id: 3,
                    name: 'Alice Johnson',
                    email: 'student@demo.com',
                    password: 'student123',
                    role: 'student',
                    class: 'BCA 1',
                    studentId: 'STU001'
                }
            ];
            localStorage.setItem('users', JSON.stringify(dummyUsers));
        }

        // Initialize dummy students
        if (!localStorage.getItem('students')) {
            const dummyStudents = [
                {
                    id: 1,
                    name: 'Alice Johnson',
                    email: 'student@demo.com',
                    class: 'BCA 1',
                    studentId: 'STU001',
                    mobile: '9876543210',
                    gender: 'Female'
                },
                {
                    id: 2,
                    name: 'Bob Wilson',
                    email: 'bob@student.com',
                    class: 'BCA 1',
                    studentId: 'STU002',
                    mobile: '9876543211',
                    gender: 'Male'
                },
                {
                    id: 3,
                    name: 'Charlie Brown',
                    email: 'charlie@student.com',
                    class: 'BCA 2',
                    studentId: 'STU003',
                    mobile: '9876543212',
                    gender: 'Male'
                }
            ];
            localStorage.setItem('students', JSON.stringify(dummyStudents));
        }

        // Initialize dummy sessions
        if (!localStorage.getItem('sessions')) {
            const dummySessions = [
                {
                    id: 1,
                    subject: 'Data Structures',
                    facultyId: 2,
                    facultyName: 'Dr. John Smith',
                    date: '2025-12-17',
                    startTime: '10:00',
                    endTime: '11:00',
                    qrCode: 'SESSION_1_QR',
                    attendance: {
                        1: 'present',
                        2: 'present',
                        3: 'absent'
                    }
                },
                {
                    id: 2,
                    subject: 'Web Development',
                    facultyId: 2,
                    facultyName: 'Dr. John Smith',
                    date: '2025-12-16',
                    startTime: '14:00',
                    endTime: '15:30',
                    qrCode: 'SESSION_2_QR',
                    attendance: {
                        1: 'present',
                        2: 'absent',
                        3: 'present'
                    }
                }
            ];
            localStorage.setItem('sessions', JSON.stringify(dummySessions));
        }
    }

    async login(email, password, role) {
        // Try backend login first
        try {
            if (window.utils && typeof utils.apiFetch === 'function') {
                const res = await utils.apiFetch('/login', { method: 'POST', body: JSON.stringify({ email, password, role }) });
                if (res && res.user) {
                    this.currentUser = res.user;
                    localStorage.setItem('currentUser', JSON.stringify(res.user));
                    return { success: true, user: res.user };
                }
            }
        } catch (e) {
            console.warn('Backend login failed, falling back to localStorage');
        }

        const users = JSON.parse(localStorage.getItem('users')) || [];
        const user = users.find(u => u.email === email && u.password === password && u.role === role);

        if (user) {
            this.currentUser = user;
            localStorage.setItem('currentUser', JSON.stringify(user));
            return { success: true, user: user };
        }
        return { success: false, message: 'Invalid credentials' };
    }

    register(userData) {
        const users = JSON.parse(localStorage.getItem('users')) || [];
        const students = JSON.parse(localStorage.getItem('students')) || [];

        // Check if user already exists
        if (users.find(u => u.email === userData.email)) {
            return { success: false, message: 'User already exists' };
        }

        // Create new user
        const newUser = {
            id: Date.now(),
            name: userData.name,
            email: userData.email,
            password: userData.password,
            role: userData.role
        };

        if (userData.role === 'student') {
            newUser.class = userData.class;
            newUser.studentId = `STU${String(students.length + 1).padStart(3, '0')}`;

            // Add to students list
            const newStudent = {
                id: newUser.id,
                name: userData.name,
                email: userData.email,
                class: userData.class,
                studentId: newUser.studentId,
                mobile: userData.mobile,
                gender: userData.gender
            };
            students.push(newStudent);
            localStorage.setItem('students', JSON.stringify(students));
        }

        users.push(newUser);
        localStorage.setItem('users', JSON.stringify(users));

        return { success: true, user: newUser };
    }

    logout() {
        this.currentUser = null;
        localStorage.removeItem('currentUser');
        window.location.href = 'index.html';
    }

    isLoggedIn() {
        return this.currentUser !== null;
    }

    getCurrentUser() {
        return this.currentUser;
    }

    requireAuth(requiredRole = null) {
        if (!this.isLoggedIn()) {
            window.location.href = 'login.html';
            return false;
        }

        if (requiredRole && this.currentUser.role !== requiredRole) {
            alert('Access denied. Insufficient permissions.');
            window.location.href = 'index.html';
            return false;
        }

        return true;
    }

    forgotPassword() {
        alert('Password reset functionality would be implemented here. For demo purposes, use the dummy credentials shown below the login form.');
    }
}

// Global auth instance
const auth = new AuthManager();

// Expose a global logout helper so inline `onclick="logout()"` works
window.logout = function() {
    auth.logout();
};