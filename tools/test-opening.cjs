const assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs");
let elapsed=0,sleep=0,plays=0,paused=true,timeout;
const listeners={};
const audio={play(){assert.equal(this.currentTime,0);plays++;paused=false;},pause(){paused=true;}};
const document={hidden:false,getElementById:()=>audio,addEventListener:(k,f)=>listeners[k]=f};
const w={document,tizen:{},performance:{now:()=>elapsed},Date:{now:()=>elapsed+sleep},
setTimeout(fn){timeout=fn;},clearTimeout(){timeout=null;}};
w.window=w;
vm.runInNewContext(fs.readFileSync(__dirname+"/../standalone/opening.js","utf8"),w);
assert.equal(plays,1);
timeout();
assert.ok(paused);
function cycle(gap){
document.hidden=true;listeners.visibilitychange();assert.ok(paused);
elapsed+=60000;sleep+=gap;document.hidden=false;
listeners.visibilitychange();listeners.visibilitychange();
}
cycle(0);assert.equal(plays,1);
cycle(15000);assert.equal(plays,2);
listeners["dusk-launch"]();assert.ok(paused);
cycle(15000);assert.equal(plays,2);
listeners["dusk-launch"]();listeners["dusk-launch-failed"]();
cycle(15000);assert.equal(plays,3);
assert.ok(!listeners.keydown && !listeners.click);
console.log("Music startup, wake, timeout and app-return checks passed");
