(function () {
    "use strict";
    function el(id) { return document.getElementById(id); }
    var api = window.tizen && window.tizen.application;
    var rails = [el("dock"), el("picks")], menu = el("menu"), gear = el("gear"), fromGear = false;
    var catalog = window.APL_CATALOG, favorites = ["netflix","primevideo","disneyplus","appletv","youtube","spotify"];
    var order = favorites.map(function (key) { return "catalog:" + key; });
    var draft = null, moving = null, beforeMove = null;
    try {
        var stored = JSON.parse(localStorage.getItem("dusk.dock"));
        if (Array.isArray(stored) && stored.every(function (id) { return typeof id === "string"; })) {
            order = stored.filter(function (id,i) { return stored.indexOf(id) === i; });
        }
    } catch (e) {}
    var row = 0, positions = [0,0], apps = [], store, serial = 0, timer;
    var discovery = window.DuskDiscovery, titles = window.DUSK_CHART, gridIndex = 0;
    var chartSource = "Netflix Canada · Offline chart";
    function clock() {
        var now = new Date();
        document.querySelector("time").textContent = now.toLocaleTimeString("en-US",{hour:"numeric",minute:"2-digit"});
        el("date").textContent = now.toLocaleDateString("en-US",{weekday:"long",month:"long",day:"numeric"});
    }
    clock();
    setInterval(clock, 15000);

    [[905,805],[937,799],[1036,792],[1071,788],[1106,782],[1035,850],[1068,846],[1103,844],
     [1070,610],[1250,664],[1321,644],[1348,704],[1320,740],[1245,853],[1317,848],[1331,920],
     [1635,860],[1674,894],[1738,920],[1850,915],[1866,910],[1909,901],[1932,895],[1972,846],
     [2025,845],[1996,744],[2044,646],[2186,912],[2231,1427],[2256,1550]].forEach(function (point,i) {
        var light = document.createElement("i"), size = i % 3 === 0 ? 64 : 46;
        light.style.left = (point[0]-size/2)/30 + "%";
        light.style.top = (point[1]-size*.7)/16.88 + "%";
        light.style.width = size/30 + "%";
        light.style.height = size*1.4/16.88 + "%";
        light.style.setProperty("--period", ((3.6 + (i * 7 % 11) * .15) / .6) + "s");
        light.style.setProperty("--phase", (-8 + point[0]/340 + (i * 5 % 7) * .19) + "s");
        el("castle").appendChild(light);
    });

    function message(text) { el("status").textContent = text; }
    function focus(r,index) {
        var rail = rails[r], n = rail.children.length;
        if (!n) return;
        row = r;
        positions[r] = Math.max(0,Math.min(n-1,index));
        document.body.classList.toggle("browse",r > 0);
        var b = rail.children[positions[r]];
        b.focus({preventScroll:true});
        rail.scrollLeft = Math.max(0,b.offsetLeft - (rail.clientWidth-b.offsetWidth)/2);
        var label = b.getAttribute("aria-label");
        if (moving) label += "   ·   ← → Move   ·   OK Place   ·   ↓ Remove from dock   ·   Back Undo";
        else if (draft) label += "   ·   OK " + (b.dataset.id === "all" ? "Choose apps" : b.dataset.id === "edit" ? "Save" : "Pick up") + "   ·   Back Cancel";
        message(r ? "" : label);
    }
    function button(parent,label,action) {
        var b = document.createElement("button");
        b.textContent = label;
        b.setAttribute("aria-label",label);
        b.onclick = function () {
            var r = rails.indexOf(parent);
            if (r >= 0) focus(r,Array.prototype.indexOf.call(parent.children,b));
            action();
        };
        parent.appendChild(b);
        return b;
    }
    function close() {
        menu.hidden = true;
        menu.textContent = "";
        menu.className = "";
        if (fromGear) { fromGear = false; gear.focus(); message("Settings"); return; }
        focus(row,positions[row]);
    }
    function dialog(title,detail) {
        menu.textContent = "";
        menu.className = "";
        menu.hidden = false;
        var h = document.createElement("h2"), p = document.createElement("p");
        h.textContent = title;
        p.textContent = detail;
        menu.appendChild(h);
        menu.appendChild(p);
    }
    function finish() {
        button(menu,"Back",close);
        menu.querySelector("button").focus();
    }
    function launch(app) {
        var isStore = !app || app === store;
        function failed() {
            document.dispatchEvent(new Event("dusk-launch-failed"));
            dialog(isStore ? "Samsung Apps" : app.name,isStore ? "Press Home on your Samsung remote, then choose Apps." : "Could not open this app. Return to Home to refresh.");
            finish();
        }
        if (!api) {
            dialog(isStore ? "Samsung Apps" : app.name,isStore ? "TV only · Browse and install apps through Samsung." : "Browser preview · This opens the app on your TV.");
            finish();
        } else if (!app) failed();
        else {
            document.dispatchEvent(new Event("dusk-launch"));
            var ids = app.ids || [app.id], index = 0;
            function attempt() {
                if (index >= ids.length) return failed();
                try { api.launch(ids[index++],function () {},attempt); } catch (e) { attempt(); }
            }
            attempt();
        }
    }
    function lookup(app) {
        return catalog.filter(function (c) {
            return c.ids.indexOf(app.id) >= 0 || c.match.some(function (re) { return new RegExp(re,"i").test(app.name); });
        })[0];
    }
    function rank(app) {
        var i = favorites.indexOf(app.key);
        return i < 0 ? favorites.length : i;
    }
    function render(list) {
        var previous = rails.map(function (rail,i) {
            var b = rail.children[positions[i]];
            return b && b.dataset.id;
        });
        var seen = Object.create(null), groups = Object.create(null);
        store = null;
        apps = [];
        list.forEach(function (a) {
            if (!a.id || a.id === "DuskHome01.Home" || seen[a.id] || /service/i.test(a.type)) return;
            if (/^com\.samsung\.[\w.]*\.store$|samsungapps|^org\.volt\.apps/i.test(a.id) || /^(samsung )?apps$|^app store$/i.test(a.name)) {
                seen[a.id] = true;
                if (!store) store = {ids:[]};
                if (a.id === "com.samsung.tv.store") store.ids.unshift(a.id);
                else store.ids.push(a.id);
                return;
            }
            if (a.show === false || !a.name || !a.name.trim()) return;
            seen[a.id] = true;
            var c = lookup(a), name = c ? c.name : a.name.trim();
            var identity = c ? "catalog:" + c.key : "name:" + name.toLowerCase().replace(/\s+/g," ");
            var group = groups[identity];
            if (!group) {
                group = groups[identity] = {identity:identity,ids:[],name:name,key:c && c.key,tile:c && c.tile};
                apps.push(group);
            }
            group.ids.push(a.id);
        });
        apps.forEach(function (app) {
            // Prefer Tizen launch IDs to numeric store IDs, independently of enumeration order.
            app.ids.sort(function (a,b) {
                return Number(/^\d+$/.test(a)) - Number(/^\d+$/.test(b)) || a.localeCompare(b);
            });
        });
        apps.sort(function (a,b) { return rank(a)-rank(b) || a.name.localeCompare(b.name); });
        if (moving && !findApp(moving)) moving = null;
        drawDock();
        shelves();
        updateCharts();
        if (menu.className === "library") grid();
        rails.forEach(function (rail,i) {
            Array.prototype.forEach.call(rail.children,function (b,j) {
                if (previous[i] && previous[i] === b.dataset.id) positions[i] = j;
            });
        });
        if (menu.hidden) focus(row,positions[row]);
    }

    function findApp(id) {
        return apps.filter(function (app) { return app.identity === id; })[0];
    }
    function drawDock() {
        var dock = rails[0];
        dock.textContent = "";
        dock.classList.toggle("editing",!!draft);
        (draft || order).forEach(function (id) {
            var app = findApp(id);
            if (!app) return;
            var b = tile(dock,app,function () {
                if (!draft) { launch(app); return; }
                if (moving) {
                    if (moving !== id) moveTo(id);
                    moving = null;
                } else {
                    moving = id;
                    beforeMove = draft.slice();
                }
                redraw(id);
            });
            if (id === moving) b.className = "moving";
        });
        var all = button(dock,draft ? "Add apps" : "All Apps",function () {
            if (moving) { moving = null; drawDock(); }
            gridIndex = 0;
            grid();
        });
        all.className = "store";
        all.dataset.id = "all";
        var edit = button(dock,draft ? "Done" : "Edit",function () {
            if (!draft) {
                draft = order.slice();
                drawDock();
                focus(0,0);
                return;
            }
            try { localStorage.setItem("dusk.dock",JSON.stringify(draft)); }
            catch (e) { message("Could not save. Try again or press Back to cancel."); return; }
            order = draft;
            draft = moving = null;
            redraw("edit");
        });
        edit.className = "edit";
        edit.dataset.id = "edit";
    }
    function redraw(id) {
        drawDock();
        var index = Array.prototype.findIndex.call(rails[0].children,function (b) { return b.dataset.id === id; });
        focus(0,index < 0 ? positions[0] : index);
    }
    function moveTo(target) {
        var index = draft.indexOf(target);
        if (index < 0) return;
        draft.splice(draft.indexOf(moving),1);
        draft.splice(index,0,moving);
    }
    function editKey(k,back) {
        if (back) {
            var id = moving || "edit";
            draft = moving ? beforeMove : null;
            moving = null;
            redraw(id);
        } else if (moving && (k === 37 || k === 39)) {
            var neighbor = rails[0].children[positions[0]+(k === 37 ? -1 : 1)];
            if (neighbor) moveTo(neighbor.dataset.id);
            redraw(moving);
        } else if (moving && k === 40) {
            draft.splice(draft.indexOf(moving),1);
            moving = null;
            redraw();
        } else return k === 38 || k === 40;
        return true;
    }
    function tile(parent,app,action) {
        var b = button(parent,app.name,action || function () { launch(app); });
        b.dataset.id = app.identity;
        if (app.tile) {
            var img = document.createElement("img");
            img.alt = app.name;
            img.onerror = function () { b.textContent = app.name; };
            img.src = app.tile;
            b.textContent = "";
            b.appendChild(img);
        }
        return b;
    }
    function grid() {
        var active = document.activeElement && document.activeElement.dataset.id;
        dialog(draft ? "Edit Dock" : "All Apps",draft ? "OK toggles a dock shortcut · Back returns to the dock" : "Select Samsung Apps to browse the store");
        menu.className = "library";
        var list = document.createElement("div");
        list.className = "grid";
        menu.appendChild(list);
        if (draft) {
            button(list,"Return to dock",close).dataset.id = "return";
        } else {
            var shop = button(list,"Samsung Apps",function () { launch(store); });
            shop.className = "store";
            shop.dataset.id = "store";
        }
        apps.forEach(function (app) {
            if (!draft) { tile(list,app); return; }
            var b = tile(list,app,function () {
                var i = draft.indexOf(app.identity);
                if (i < 0) draft.push(app.identity);
                else draft.splice(i,1);
                b.setAttribute("aria-pressed",String(i < 0));
                drawDock();
                positions[0] = rails[0].children.length-2;
            });
            b.setAttribute("aria-pressed",String(draft.indexOf(app.identity) >= 0));
        });
        Array.prototype.forEach.call(list.children,function (b,i) {
            if (b.dataset.id === active) gridIndex = i;
            b.onfocus = function () { gridIndex = i; };
        });
        list.children[Math.min(gridIndex,list.children.length-1)].focus();
    }
    function provider(app) {
        if (/^crave\b/i.test(app.name)) return "crave";
        if (/^tubi\b/i.test(app.name)) return "tubi";
        return app.key;
    }
    function updateCharts() {
        discovery.refresh(apps.map(provider),function (items,source) {
            var old = rails[1].children[positions[1]], id = old && old.dataset.id;
            titles = items;
            chartSource = source;
            shelves();
            Array.prototype.forEach.call(rails[1].children,function (b,i) {
                if (id && b.dataset.id === id) positions[1] = i;
            });
            if (menu.hidden) focus(row,positions[row]);
        });
    }
    function settings() {
        dialog("Settings", "This product uses the TMDB API but is not endorsed or certified by TMDB. Streaming availability by JustWatch.");
        button(menu,"TV memory",function () {
            dialog("TV memory","Reading available system memory…");
            try {
                var info=window.tizen && window.tizen.systeminfo;
                var total=info.getTotalMemory(), available=info.getAvailableMemory();
                menu.querySelector("p").textContent="Total RAM: "+Math.round(total/1048576)+" MiB · Available RAM: "+Math.round(available/1048576)+" MiB. System-wide reading, not Dusk Home usage. No pre-install baseline is available.";
            } catch(e) {
                menu.querySelector("p").textContent="Memory readings are unavailable on this device.";
            }
            finish();
        });
        var input = document.createElement("input");
        input.type = "password";
        input.autocomplete = "off";
        input.placeholder = "TMDB API Read Access Token";
        if (!discovery.enabled()) {
            menu.appendChild(input);
            var note = document.createElement("small");
            note.textContent = "Optional · Stored locally on this device. Only sent to TMDB.";
            menu.appendChild(note);
        }
        var action = button(menu,discovery.enabled() ? "Disconnect TMDB" : "Connect TMDB",function () {
            if (!discovery.enabled() && !input.value.trim()) { input.focus(); return; }
            action.disabled = true;
            discovery.connect(input.value.trim()).then(function () {
                if (menu.contains(action)) close();
                updateCharts();
            },function () {
                action.disabled = false;
                if (menu.contains(action)) menu.querySelector("p").textContent = "Connection failed. Check the token and network.";
            });
        });
        finish();
        if (!discovery.enabled()) input.focus();
    }
    function service(item) {
        return apps.filter(function (a) { return a.ids.indexOf(item[1]) >= 0 || provider(a) === item[1] || a.identity === item[1]; })[0];
    }
    function details(item) {
        var app = service(item);
        var meta = item[2] || {};
        dialog(item[0],(meta.info ? meta.info + " · " : "") + (app ? "Select the title inside " + app.name + "." : "This service is not installed."));
        if (meta.overview) {
            var synopsis = document.createElement("p");
            synopsis.textContent = meta.overview.slice(0,230);
            menu.appendChild(synopsis);
        }
        if (app) button(menu,"Open " + app.name,function () { close(); launch(service(item)); });
        else button(menu,"Samsung Apps",function () { close(); launch(store); });
        finish();
    }
    function card(item,i) {
        var app = service(item), b = button(rails[1],item[0],function () { details(item); });
        var meta = item[2] || {};
        b.dataset.id = meta.id || JSON.stringify(item);
        var label = document.createElement("span");
        label.textContent = item[0];
        b.textContent = "";
        b.appendChild(label);
        var sub = document.createElement("small");
        sub.textContent = (app ? app.name : "Find in Samsung Apps") + (meta.info ? " · " + meta.info : "");
        b.appendChild(sub);
        var colors = ["#298c97","#ad4740","#524699","#256ba4","#98552b"];
        b.style.background = "linear-gradient(155deg," + colors[i%5] + ",#091425)";
        if (meta.art && /^(charts\/nf-[0-9]+\.jpg$|https:\/\/(image\.tmdb\.org|dnm\.nflximg\.net)\/)/.test(meta.art)) {
            var image = document.createElement("img");
            image.alt = "";
            image.loading = "lazy";
            image.onerror = function () {
                image.onerror = null;
                var fallback = window.DUSK_CHART.filter(function (entry) { return entry[2].id === meta.id; })[0];
                if (fallback && fallback[2].art !== meta.art) image.src = fallback[2].art;
                else image.remove();
            };
            image.src = meta.art;
            b.appendChild(image);
            return;
        }
        var scene = '<svg viewBox="0 0 400 194" aria-hidden="true"><circle cx="'+(300+i%3*24)+'" cy="47" r="25" fill="#fff4ce"/>';
        for (var j=0;j<38;j++) scene += '<circle cx="'+((j*83+i*7)%400)+'" cy="'+((j*j*11+i*9)%110)+'" r="1.4" fill="#fff9"/>';
        scene += '<path d="M0 89L80 46 147 96 208 54 260 90 347 49 400 83V194H0" fill="#09162855"/>';
        for (j=0;j<13;j++) scene += '<path transform="translate('+(j*33)+' '+(95+(j*29+i*23)%52)+')" d="M0 -66l-15 31h7l-14 27h44L8 -35h7Z" fill="#07132799"/>';
        b.insertAdjacentHTML("afterbegin",scene + '<path d="M0 100Q140 68 400 110V194H0" fill="#06102499"/></svg>');
    }
    function shelves() {
        rails[1].textContent = "";
        titles.forEach(function (item,i) {
            if (service(item)) card(item,i);
        });
        el("source").textContent = rails[1].children.length ? chartSource : "No more matching picks";
        button(rails[1],"Recommendation settings",settings).dataset.id = "settings";
    }
    function refresh() {
        var request = ++serial;
        function fail() {
            if (request !== serial) return;
            if (!rails[0].children.length) render([]);
            message("App list unavailable · Press Home for Samsung Apps");
        }
        if (!api) {
            render(favorites.concat(["plex","twitch","dazn","crunchyroll"]).map(function (key) {
                var c = catalog.filter(function (item) { return item.key === key; })[0];
                return {name:c.name,id:"demo."+key};
            }));
        } else try { api.getAppsInfo(function (list) { if (request === serial) render(list); },fail); } catch (e) { fail(); }
    }
    function queue() {
        clearTimeout(timer);
        timer = setTimeout(refresh,500);
    }
    document.addEventListener("visibilitychange",function () { if (!document.hidden) queue(); });
    window.addEventListener("focus",queue);
    try {
        if (api && window.tizen.package) window.tizen.package.setPackageInfoEventListener({oninstalled:queue,onupdated:queue,onuninstalled:queue});
    } catch (e) {}
    document.addEventListener("keydown",function (e) {
        var k = e.keyCode, back = k === 10009 || k === 27;
        if (!menu.hidden) {
            if (back) { e.preventDefault(); close(); return; }
            var controls = menu.querySelectorAll("input,button"), n = Array.prototype.indexOf.call(controls,document.activeElement);
            if (menu.className === "library" && k >= 37 && k <= 40) {
                e.preventDefault();
                var target = n + ({37:-1,38:-5,39:1,40:5})[k];
                controls[Math.max(0,Math.min(controls.length-1,target))].focus();
            } else if (k === 38 || k === 40) {
                e.preventDefault();
                controls[(n+(k===38?-1:1)+controls.length)%controls.length].focus();
            } else if (k === 13 && e.target.tagName !== "BUTTON") {
                e.preventDefault();
                controls[n+1].focus();
            }
            return;
        }
        if (document.activeElement === gear) {
            if (back || k === 40) { e.preventDefault(); focus(0,positions[0]); }
            else if (k === 13) { e.preventDefault(); if (!e.repeat) gear.click(); }
            else if (k >= 37 && k <= 40) e.preventDefault();
            return;
        }
        if (draft && editKey(k,back)) { e.preventDefault(); return; }
        if (!draft && row === 0 && k === 38) { e.preventDefault(); gear.focus(); message("Settings"); return; }
        var rail = rails[row], count = rail.children.length;
        if (back) {
            e.preventDefault();
            if (row) focus(0,positions[0]);
            else if (api) api.getCurrentApplication().exit();
            else focus(0,0);
        } else if (count && k >= 37 && k <= 40) {
            e.preventDefault();
            if (k === 37 || k === 39) focus(row,(positions[row]+count+(k===37?-1:1))%count);
            else {
                var r = Math.max(0,Math.min(rails.length-1,row+(k===38?-1:1)));
                focus(r,positions[r]);
            }
        } else if (count && k === 13) {
            e.preventDefault();
            if (!e.repeat) rail.children[positions[row]].click();
        }
    });
    gear.onclick = function () { fromGear = true; settings(); };
    setInterval(function () { if (!document.hidden) updateCharts(); },3600000);
    refresh();
})();
