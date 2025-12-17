// classes.js - populate standard class lists across pages
(function(){
    const classes = [
        '', 'BCA 1','BCA 2','MCA 1','MCA 2','BBA 1','BBA 2','BBA 3','MBA 1','MBA 2','DIT','BCOM','MCOM','BTECH','BSCIT','MTECH'
    ];

    function populateSelect(sel){
        if (!sel) return;
        // clear existing
        sel.innerHTML = '';
        // first is placeholder
        const placeholder = document.createElement('option');
        placeholder.value = '';
        placeholder.textContent = 'Select Class';
        sel.appendChild(placeholder);

        for(let i=1;i<classes.length;i++){
            const opt = document.createElement('option');
            opt.value = classes[i];
            opt.textContent = classes[i];
            sel.appendChild(opt);
        }
    }

    function apply(){
        const selectors = ['select#class','select#classFilter','select#regClass','select[data-fill="classes"]'];
        const elems = document.querySelectorAll(selectors.join(','));
        elems.forEach(populateSelect);
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', apply);
    else apply();
})();
