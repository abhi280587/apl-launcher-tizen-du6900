(function (global) {
    "use strict";
    var audio=document.getElementById("theme");
    var active=false, timeout, hiddenAt=null, leavingUntil=0, generation=0;
    function offset() { return Date.now()-performance.now(); }
    function stop() {
        generation++;
        active=false;
        clearTimeout(timeout);
        audio.pause();
    }
    function play() {
        if(active || document.hidden)return;
        active=true;
        var attempt=++generation;
        audio.currentTime=0;
        timeout=setTimeout(stop,10000);
        var result=audio.play();
        if(result)result.catch(function () { if(attempt===generation)stop(); });
    }
    document.addEventListener("visibilitychange",function () {
        if(document.hidden) {
            if(hiddenAt!==null)return;
            hiddenAt=performance.now()<leavingUntil ? false : offset();
            leavingUntil=0;
            stop();
        } else {
            var previous=hiddenAt;
            hiddenAt=null;
            if(typeof previous==="number" && offset()-previous>=3000)play();
        }
    });
    document.addEventListener("dusk-launch",function () {
        leavingUntil=performance.now()+10000;
        stop();
    });
    document.addEventListener("dusk-launch-failed",function () { leavingUntil=0; });
    // Browser previews require a user gesture for audio playback.
    if(global.tizen)play();
    else {
        function begin() {
            document.removeEventListener("click",begin);
            document.removeEventListener("keydown",begin);
            play();
        }
        document.addEventListener("click",begin);
        document.addEventListener("keydown",begin);
    }
})(window);
