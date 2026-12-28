// Small changes to the TV page that can be flipped while it runs. "on" and "off" run inside the page.
// Add an idea here, run "node bench/run.js switch <idea>", and merge it only if the verdict is ACCEPT.
const css = c => ({ on: `var s=document.createElement('style');s.id='idea';s.textContent=${JSON.stringify(c)};document.head.appendChild(s);`, off: `var s=document.getElementById('idea');if(s)s.remove();` });
export const ideas = {
  bare: css('#bar{display:none!important}'), // no top bar at all: the most any change to it could save
  frozen: { on: `window.bar0=window.bar;window.bar=function(){};`, off: `window.bar=window.bar0;` }, // shown but never repainted
};
