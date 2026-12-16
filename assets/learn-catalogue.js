(() => {
'use strict';
const ui=id=>document.getElementById(id);
function route(moveFocus){
    const hash=location.hash;
    if(hash==='#main') return;
    const course=hash==='#az-500';
    ui('ld-home').hidden=course;
    ui('ld-course').hidden=!course;
    const atHome=!course&&hash!=='#courses';
    document.querySelectorAll('.top-nav [aria-current]').forEach(n=>n.removeAttribute('aria-current'));
    document.querySelector(atHome?'.nav-home':'.nav-courses').setAttribute('aria-current','page');
    document.title=(course?'AZ‑500 | ':'')+'Learn DeTLeng';
    if(hash==='#courses'){
        const target=ui('courses').querySelector('h2');
        target.tabIndex=-1;
        if(moveFocus) target.focus({preventScroll:true});
        ui('courses').scrollIntoView();
    }else{
        if(moveFocus) ui('main').focus({preventScroll:true});
        window.scrollTo(0,0);
    }
}
window.addEventListener('hashchange',()=>route(true));
route(false);
})();
