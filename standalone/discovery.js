(function (global) {
    "use strict";
    var providers = {netflix:8,primevideo:"9|119",disneyplus:337,appletv:350,crave:230,
        paramountplus:531,crunchyroll:283,tubi:73,plutotv:300};
    function read(key) {
        try { return localStorage.getItem(key); } catch (e) { return null; }
    }
    function token() { return read("dusk.tmdb"); }
    function request(url,headers) {
        var ctrl = new AbortController();
        var timer = setTimeout(function () { ctrl.abort(); },10000);
        return fetch(url,{credentials:"omit",headers:headers,signal:ctrl.signal}).then(function (r) {
            if (!r.ok) throw new Error("Unavailable");
            return r.text();
        }).finally(function () { clearTimeout(timer); });
    }
    function tmdb(path,key) {
        return request("https://api.themoviedb.org/3/" + path,{Authorization:"Bearer " + key}).then(JSON.parse);
    }
    function discover(service,kind) {
        var query = "?watch_region=CA&language=en-CA&include_adult=false&sort_by=popularity.desc" +
            "&with_watch_monetization_types=flatrate%7Cfree%7Cads&with_watch_providers=" + encodeURIComponent(providers[service]);
        return tmdb("discover/" + kind + query,token()).then(function (data) {
            return data.results.filter(function (x) { return x.backdrop_path && !x.adult; }).slice(0,8).map(function (x) {
                var year = (x.release_date || x.first_air_date || "").slice(0,4);
                return [x.title || x.name,service,{id:kind + "-" + x.id,art:"https://image.tmdb.org/t/p/w780" + x.backdrop_path,
                    info:[kind === "movie" ? "Movie" : "Series",year].filter(Boolean).join(" · "),overview:x.overview}];
            });
        });
    }
    function netflix(series) {
        var path = "https://www.netflix.com/tudum/top10/canada" + (series ? "/tv" : "");
        return request(path,{}).then(function (text) {
            var items = [];
            text.split('data-uia="top10-card"').slice(1,11).forEach(function (block,i) {
                var art = block.match(/background-image:url\((https:\/\/dnm\.nflximg\.net\/[^)]+)\)/);
                var title = block.match(/<img [^>]*alt="([^"]+)"/);
                var video = block.match(/netflix\.com\/watch\/(\d+)/);
                if (!art || !title || !video) return;
                var name = title[1].replace(/&#x27;/g,"'").replace(/&amp;/g,"&").replace(/&quot;/g,'"');
                items.push([name,"netflix",{id:"nf-"+video[1],art:art[1],info:(series?"Series":"Movie")+" · Canada #"+(i+1)}]);
            });
            return items;
        });
    }
    function mix(groups) {
        var items = [], seen = Object.create(null);
        for (var i=0;i<10;i++) groups.forEach(function (group) {
            var item = group[i];
            if (!item || seen[item[2].id]) return;
            seen[item[2].id] = true;
            items.push(item);
        });
        return items;
    }
    var last = "", next = 0, revision = 0;
    function refresh(keys,show) {
        keys = keys.filter(function (k) { return Object.prototype.hasOwnProperty.call(providers,k); });
        var signature = (token() ? "tmdb:" : "chart:") + keys.join(",");
        if (last === signature && Date.now() < next) return;
        last = signature;
        next = Date.now()+3600000;
        var epoch = ++revision, cache;
        try { cache = JSON.parse(read("dusk.charts")); } catch (e) {}
        if (cache && cache.signature === signature && Array.isArray(cache.items)) {
            show(cache.items,cache.source);
            if (Date.now()-cache.at < 21600000) return;
        } else show(global.DUSK_CHART,"Netflix Canada · Offline chart");
        var tasks = [];
        if (token()) keys.forEach(function (key) {
            tasks.push(discover(key,"movie"),discover(key,"tv"));
        });
        else if (keys.indexOf("netflix") >= 0 && global.tizen) tasks.push(netflix(false),netflix(true));
        Promise.all(tasks.map(function (p) { return p.catch(function () { return []; }); })).then(function (groups) {
            var items = mix(groups);
            if (epoch !== revision || !items.length) return;
            var source = token() ? "Canada · TMDB & JustWatch" : "Netflix Canada · Top 10";
            try { localStorage.setItem("dusk.charts",JSON.stringify({signature:signature,items:items,source:source,at:Date.now()})); } catch (e) {}
            show(items,source);
        });
    }
    global.DuskDiscovery = {
        refresh:refresh,
        enabled:function () { return !!token(); },
        connect:function (value) {
            return (value ? tmdb("configuration",value) : Promise.resolve()).then(function () {
                if (value) localStorage.setItem("dusk.tmdb",value);
                else localStorage.removeItem("dusk.tmdb");
                localStorage.removeItem("dusk.charts");
                last = "";
            });
        }
    };
})(window);
