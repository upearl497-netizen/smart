// Simple QR helper using QRious (loads CDN if needed)
function renderQRCode(containerSelector, text, size = 160) {
    const container = document.querySelector(containerSelector);
    if (!container) return;
    container.innerHTML = '';
    const canvas = document.createElement('canvas');
    container.appendChild(canvas);

    function _render() {
        if (window.QRious) {
            new QRious({ element: canvas, value: text, size });
        } else {
            const s = document.createElement('script');
            s.src = 'https://cdnjs.cloudflare.com/ajax/libs/qrious/4.0.2/qrious.min.js';
            s.onload = () => new QRious({ element: canvas, value: text, size });
            document.head.appendChild(s);
        }
    }

    _render();
}

function renderStudentQRCodeFor(student, containerSelector, size) {
    const payload = student && student.qrData ? JSON.stringify(student.qrData) : (student ? student.studentId || student.id : '');
    renderQRCode(containerSelector, payload, size);
}
