(()=>{
 let theme='dark';try{theme=localStorage.getItem('forever-theme')||'dark';}catch{}
 if(!['dark','light'].includes(theme))theme='dark';
 document.documentElement.dataset.theme=theme;
 function ready(){const button=document.querySelector('#theme-toggle');if(!button)return;
  const paint=()=>{const dark=document.documentElement.dataset.theme==='dark';button.textContent=dark?'Light mode':'Dark mode';button.setAttribute('aria-label',dark?'Switch to light mode':'Switch to dark mode');button.setAttribute('aria-pressed',String(dark));};
  button.addEventListener('click',()=>{const next=document.documentElement.dataset.theme==='dark'?'light':'dark';document.documentElement.dataset.theme=next;try{localStorage.setItem('forever-theme',next);}catch{}paint();});paint();
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready);else ready();
})();
