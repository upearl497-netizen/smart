// nav.js - inserts an "All Pages" dropdown at top-right of the navbar
(function(){
    const pages = [
        {name: 'Home', href: 'index.html'},
        {name: 'Dashboard', href: 'dashboard.html'},
        {name: 'Admin Dashboard', href: 'admin-dashboard.html'},
        {name: 'Faculty Dashboard', href: 'faculty-dashboard.html'},
        {name: 'Student Dashboard', href: 'student-dashboard.html'},
        {name: 'Reports', href: 'reports.html'},
        {name: 'Alerts', href: 'alerts.html'},
        {name: 'Attendance Marking', href: 'attendance-marking.html'},
        {name: 'Hybrid Report', href: 'hybrid-report.html'},
        {name: 'Login', href: 'login.html'},
        {name: 'Register', href: 'register.html'}
    ];

    function buildMenu(){
        const navbars = document.querySelectorAll('.navbar .container');
        navbars.forEach(container => {
            // create wrapper if not exists
            if (container.querySelector('.all-pages-menu')) return;

            const wrap = document.createElement('div');
            wrap.className = 'all-pages-menu ms-auto';
            wrap.style.marginLeft = '12px';

            const dropdown = document.createElement('div');
            dropdown.className = 'dropdown';
            dropdown.innerHTML = `
                <button class="btn btn-sm btn-outline-light dropdown-toggle" type="button" id="allPagesDropdown" data-bs-toggle="dropdown" aria-expanded="false">
                    All Pages
                </button>
                <ul class="dropdown-menu dropdown-menu-end" aria-labelledby="allPagesDropdown"></ul>
            `;

            wrap.appendChild(dropdown);
            container.appendChild(wrap);

            const list = dropdown.querySelector('.dropdown-menu');
            pages.forEach(p => {
                const li = document.createElement('li');
                li.innerHTML = `<a class="dropdown-item" href="${p.href}">${p.name}</a>`;
                list.appendChild(li);
            });
        });
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', buildMenu);
    else buildMenu();
})();
