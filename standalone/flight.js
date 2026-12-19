(function (global) {
    "use strict";
    var sin = Math.sin, cos = Math.cos, tau = 2*Math.PI;
    function ease(v) { v = Math.max(0,Math.min(1,v)); return v*v*(3-2*v); }

    // World axes are forward, down and starboard. Bank the wings around the spine.
    function owl(c, pose) {
        var yaw = pose.yaw, roll = pose.roll, beat = pose.beat, flap = pose.flap;
        var front = sin(yaw), side = cos(yaw), bank = sin(roll), level = cos(roll);
        function project(x,y,z) {
            var lateral = z*level + y*bank;
            return [x*side-lateral*front, y*level-z*bank, x*front+lateral*side];
        }
        function ellipse(x,y,w,h,fill,angle) {
            c.beginPath();
            c.ellipse(x,y,w,h,angle||0,0,tau);
            c.fillStyle=fill; c.fill();
        }
        function wash(x,y,r,a,b,d) {
            var g=c.createRadialGradient(x,y,0,x,y,r);
            g.addColorStop(0,a); g.addColorStop(.7,b); g.addColorStop(1,d);
            return g;
        }
        function feather(a,b,width,tint,mark) {
            var dx=b[0]-a[0],dy=b[1]-a[1], len=Math.sqrt(dx*dx+dy*dy);
            if (len < 1) return;
            c.save(); c.translate(a[0],a[1]); c.rotate(Math.atan2(dy,dx));
            var g=c.createLinearGradient(0,-width,0,width);
            g.addColorStop(0,tint); g.addColorStop(.58,"#dbe5f6"); g.addColorStop(1,"#8999b8");
            c.beginPath(); c.moveTo(0,0);
            c.bezierCurveTo(len*.28,-width,len*.83,-width*1.2,len,0);
            c.bezierCurveTo(len*.95,width*.88,len*.51,width*1.22,0,0);
            c.fillStyle=g; c.fill();
            c.strokeStyle="rgba(76,89,119,.28)"; c.lineWidth=.48; c.stroke();
            c.beginPath(); c.moveTo(0,0); c.quadraticCurveTo(len*.56,-width*.22,len*.96,0);
            c.strokeStyle="#ffffffaa"; c.stroke();
            if (mark) {
                for(var j=0;j<mark;j++) {
                    var x=len*(.78-j*.19);
                    c.beginPath(); c.moveTo(x-1,-width*.72); c.lineTo(x+1.6,-width*.08);
                    c.lineTo(x-1,width*.4); c.lineTo(x+3,width*.14); c.lineTo(x+2,-width*.56);
                    c.fillStyle="rgba(46,55,83,.68)"; c.fill();
                }
            }
            c.restore();
        }
        function wing(sign) {
            var stroke = (.12+.63*sin(beat)*flap);
            var wrist = .05+.89*sin(beat-.62)*flap;
            var recovery = Math.max(0,cos(beat))*flap;
            function point(u,v) {
                var inner = Math.min(1,u/.49), outer = Math.max(0,(u-.49)/.51);
                var span = 9+inner*64*cos(stroke)+outer*77*cos(wrist);
                var height = -6-inner*64*sin(stroke)-outer*77*sin(wrist);
                var edge = 19+12*inner-22*outer*outer-24*outer*recovery;
                var chord = 55+9*inner-53*Math.pow(outer,2);
                return project(edge-v*chord,height+v*(10+7*recovery)-5*sin(v*Math.PI),sign*span);
            }
            var i,u,p;
            c.beginPath();
            for(i=0;i<=20;i++) { p=point(i/20,0); if(i)c.lineTo(p[0],p[1]);else c.moveTo(p[0],p[1]); }
            for(i=20;i>=0;i--) { p=point(i/20,.84); c.lineTo(p[0],p[1]); }
            c.closePath(); c.fillStyle="#b7c7df"; c.fill();
            var w = .52+.48*Math.abs(front);
            for(i=0;i<11;i++) {
                u=i/10;
                feather(point(.38+u*.25,.17),point(.69+.31*u,1-u*.93),w*9.4,"#f1f6ff",i%3===1?2:1);
            }
            for(i=13;i>=0;i--) {
                u=i/20;
                feather(point(u,.08),point(u+.07,1.07-.07*cos(i)),w*8.7,"#fcfdff",i%4===2?1:0);
            }
            for(var layer=0;layer<2;layer++) {
                for(i=16;i>=0;i--) {
                    u=i*.047;
                    feather(point(u,0),point(u+.102,.68-layer*.28+.026*sin(i)),w*7.3,"#ffffff",((i*7+layer)%5)<2?1:0);
                }
            }
            c.beginPath();
            for(i=0;i<=20;i++) { p=point(i/20,0); if(i)c.lineTo(p[0],p[1]);else c.moveTo(p[0],p[1]); }
            c.strokeStyle="#f2f6ff"; c.lineWidth=2; c.stroke();
        }
        function tail() {
            for (var i=-4;i<=4;i++) {
                feather(project(-20,1,i*1.4),project(-72+i*i*.42,8+i*roll,i*5.1),6.8,"#eef5ff",2);
            }
        }
        function body() {
            var b=project(-8,0,0);
            ellipse(b[0],b[1],23+22*Math.abs(side),20,wash(b[0]+6,-12,41,"#fff","#d0daee","#7785a3"));
            for(var i=0;i<14;i++) {
                var p=project(-32+i*3,7+sin(i*8)*7,Math.sign(side)*14);
                ellipse(p[0],p[1],2.1,.95,"#53587188",-.3*side);
            }
        }
        function head() {
            var h=project(26,-6,0), look = yaw + .29*side;
            var f=sin(look), s=cos(look);
            c.save(); c.translate(h[0],h[1]); c.rotate(-pose.pitch*.76-roll*front*.22);
            ellipse(0,0,19.6,19.1,wash(-5,-10,31,"#ffffff","#e0eaf8","#8597b6"));
            if(f>-.22) {
                var x=s*11, spread=8*Math.max(0,f);
                for(var k=-1;k<=1;k+=2) {
                    if(k*s>0 && f<.5)continue;
                    var ex=x+k*spread;
                    ellipse(ex,1,8.8,11.5,wash(ex,0,12,"#f8f9fc","#fbfcff","#cad6e7"));
                    ellipse(ex,-2,4.3,3.5,"#4a3830");
                    ellipse(ex,-2,3.7,3.1,"#efac36");
                    ellipse(ex+.55*s,-2,2.3,2.7,"#141520");
                    ellipse(ex-.75,-3.1,.83,.83,"white");
                    ellipse(ex,-5.85,6,1.8,"#fff",-.16*k);
                }
                c.translate(s*17,1);
                c.beginPath(); c.moveTo(-3,1); c.quadraticCurveTo(0,-4,3,1);
                c.quadraticCurveTo(3+3*s,6,1+s,9); c.lineTo(-3,1);
                c.fillStyle="#192336"; c.fill();
            }
            c.restore();
        }
        c.save(); c.translate(pose.x,pose.y); c.rotate(pose.pitch); c.scale(pose.scale,pose.scale);
        var near = side>=0 ? 1 : -1;
        wing(-near);
        if(front<-.1)head();
        if(front>=0)tail();
        body();
        if(front<0)tail();
        if(front>=-.1 && front<.42)head();
        wing(near);
        if(front>=.42)head();
        c.restore();
    }

    // Two horizontal orbits, projected as ellipses. The near arc grows toward the viewer.
    function flight(t) {
        var x,y,z,roll,yaw,pitch,flap=.8, beat=t*tau*2.13+.34*sin(3*t);
        function orbit(start,cx,cy,duration,radius) {
            var v=(t-start)/duration, a=tau*v;
            x=cx+radius*sin(a); y=cy+radius*.62*(1-cos(a));
            z=.88-.17*cos(a);
            yaw=a; roll=-.81*ease(v*7)*ease((1-v)*7);
            pitch=.15*sin(a)*cos(a);
            flap=.27+.42*Math.pow(cos(a),4);
        }
        var u;
        if(t<2.5) {
            u=t/2.5;
            x=-172+792*u; y=-110+374*(1-Math.pow(1-u,2));
            z=1.52-.81*ease(u); yaw=.55*(1-u); pitch=.76*(1-u); roll=-.32*sin(Math.PI*u);
        } else if(t<4.7) orbit(2.5,620,264,2.2,141);
        else if(t<6.1) {
            u=(t-4.7)/1.4; x=620+606*u; y=264+82*ease(u);
            z=.71+.23*sin(Math.PI*u); yaw=.3*sin(tau*u); roll=.22*sin(tau*u); pitch=.2*sin(Math.PI*u);
        } else if(t<8.25) orbit(6.1,1226,346,2.15,144);
        else {
            u=(t-8.25)/1.75; x=1226+790*u+228*u*u;
            y=346+870*u*u; z=.71+1.52*ease(u);
            yaw=.77*ease(u); pitch=Math.atan2(1740*u,790+456*u); roll=.49*sin(Math.PI*u);
            flap=.7-.52*ease(u);
        }
        return {x:x,y:y+4*sin(beat-.8)*flap,scale:z,yaw:yaw,pitch:pitch,roll:roll,beat:beat,flap:flap};
    }
    global.DuskFlight={draw:owl,pose:flight};
})(window);
