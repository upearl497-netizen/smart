/* app-attendance.js
   Shared logic for Student Attendance Management System
   - uses localStorage as the primary store
   - functions: markAttendance, calculateAttendance, generateReport, checkLowAttendance
*/
(function(window){
  const LS_STUDENTS = 'attend_students';
  const LS_SESSIONS = 'attend_sessions';
  const LS_USERS = 'attend_users';

  // initialize demo data if missing
  function ensureData(){
    if(!localStorage.getItem(LS_USERS)){
      const users = [
        {id:1,name:'Admin',email:'admin@sys.com',password:'admin1234',role:'admin'},
        {id:2,name:'Riya',email:'riya@college.com',password:'12345678',role:'faculty'},
        {id:100,name:'Tej Kumar',email:'tej@student.com',password:'12345678',role:'student',studentId:'STU101'},
        {id:101,name:'Pearl Roy',email:'pearl@student.com',password:'12345678',role:'student',studentId:'STU102'},
        {id:102,name:'Jiya Singh',email:'jiya@student.com',password:'12345678',role:'student',studentId:'STU103'}
      ];
      localStorage.setItem(LS_USERS, JSON.stringify(users));
    }
    if(!localStorage.getItem(LS_STUDENTS)){
      const students = [
        {id:100, studentId:'STU101', name:'Tej Kumar', email:'tej@student.com', class:'BCA 1', mobile:'9876501111', gender:'Male'},
        {id:101, studentId:'STU102', name:'Pearl Roy', email:'pearl@student.com', class:'BCA 1', mobile:'9876502222', gender:'Female'},
        {id:102, studentId:'STU103', name:'Jiya Singh', email:'jiya@student.com', class:'BCA 2', mobile:'9876503333', gender:'Female'}
      ];
      localStorage.setItem(LS_STUDENTS, JSON.stringify(students));
    }
    if(!localStorage.getItem(LS_SESSIONS)){
      localStorage.setItem(LS_SESSIONS, JSON.stringify([]));
    }
  }

  // get and save helpers
  function getStudents(){ return JSON.parse(localStorage.getItem(LS_STUDENTS)) || []; }
  function saveStudents(arr){ localStorage.setItem(LS_STUDENTS, JSON.stringify(arr)); }
  function getSessions(){ return JSON.parse(localStorage.getItem(LS_SESSIONS)) || []; }
  function saveSessions(arr){ localStorage.setItem(LS_SESSIONS, JSON.stringify(arr)); }

  // markAttendance(studentId, dateISO, present)
  function markAttendance(studentId, dateISO, present){
    const sessions = getSessions();
    let session = sessions.find(s=>s.date===dateISO);
    if(!session){ session = { id:Date.now(), date:dateISO, attendance:{} }; sessions.push(session); }
    session.attendance[String(studentId)] = present ? 'present' : 'absent';
    saveSessions(sessions);
    return session;
  }

  // calculateAttendance(studentId) => { total, present, rate }
  function calculateAttendance(studentId){
    const sessions = getSessions();
    let total=0,present=0;
    sessions.forEach(s=>{ if(s.attendance && s.attendance[String(studentId)]){ total++; if(s.attendance[String(studentId)]==='present') present++; } });
    const rate = total? Math.round(present/total*100):100;
    return { total,present,rate };
  }

  // generateReport(period) period: 'daily'|'weekly'|'monthly'
  function generateReport(period){
    const sessions = getSessions();
    const byDate = {};
    sessions.forEach(s=>{ byDate[s.date]=s; });
    // daily => today counts, weekly => last 7, monthly => last 30
    const now = new Date();
    const days = period==='weekly'?7:(period==='monthly'?30:1);
    const dates = [];
    for(let i=days-1;i>=0;i--){ const d=new Date(); d.setDate(now.getDate()-i); dates.push(d.toISOString().split('T')[0]); }
    const students = getStudents();
    const report = students.map(s => {
      let present=0,total=0;
      dates.forEach(d=>{ const ses = byDate[d]; if(ses && ses.attendance){ total++; if(ses.attendance[String(s.id)]==='present') present++; } });
      return { studentId:s.studentId||s.id, name:s.name, class:s.class, present, total, rate: total?Math.round(present/total*100):0 };
    });
    return { dates, report };
  }

  // checkLowAttendance(threshold)
  function checkLowAttendance(threshold){
    const students = getStudents();
    return students.map(s=>{ const stats=calculateAttendance(s.id); return Object.assign({},s,stats); }).filter(s=>s.rate < threshold);
  }

  // export CSV
  function exportCSV(rows, filename='report.csv'){
    const csv = [Object.keys(rows[0]||{}).join(',')].concat(rows.map(r=>Object.values(r).map(v=>String(v).replace(/,/g,' ')).join(','))).join('\n');
    const url = 'data:text/csv;charset=utf-8,' + encodeURIComponent(csv);
    const a = document.createElement('a'); a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
  }

  // public API
  window.AttendApp = {
    ensureData, getStudents, saveStudents, getSessions, saveSessions,
    markAttendance, calculateAttendance, generateReport, checkLowAttendance, exportCSV
  };

  // ensure on load
  ensureData();

})(window);
