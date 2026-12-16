(() => {
'use strict';
const ui=id=>document.getElementById(id);
const toggle = ui('toggle-nav');
function closeMenu() {
  ui('top-nav').classList.remove('open');
  toggle.setAttribute('aria-expanded','false');
}
toggle.addEventListener('click', () => {
  const open = ui('top-nav').classList.toggle('open');
  toggle.setAttribute('aria-expanded', String(open));
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
    closeMenu();
    toggle.focus();
  }
});

ui('top-nav').addEventListener('click', event => {if(event.target.closest('a')) closeMenu();});
window.LearnShell = {closeMenu};
})();
