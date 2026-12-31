/* 天空主题（2026-12 · 大气散射天空模拟器）
   从单文件「天空」实验页搬进来：WebGL 天空 + 云 / 太阳炫光 / 星星 + 雨雪 / 闪电，
   全屏 fixed 背景，无滚动视差；设置存 localStorage（zdyz.sky），主题页可实时调节。
   事件：page-nav.js 先写好 data-fx / data-fx-mode=sky；系统减少动态效果时不启动。 */
(function () {
    'use strict';

    var cfg = window.zdyzFxNow || (window.zdyzFxRead && window.zdyzFxRead()) || null;
    if (!cfg || !cfg.on || cfg.mode !== 'sky') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (window.__zdyzSky) return;
    window.__zdyzSky = true;

    var root = document.documentElement;
    root.setAttribute('data-fx', 'on');
    root.setAttribute('data-fx-mode', 'sky');

    /* ---------- 设置 ---------- */
    var SKEY = 'zdyz.sky';
    var WXKEY = 'zdyz.sky.wx';
    var WX_TTL = 30 * 60 * 1000;
    /* 曾都一中（青年西路）：与首页天气同一套坐标 / 和风配置 */
    var LOC = {
        lat: 31.7195, lon: 113.3443,
        qwHost: 'm665nrfr74.re.qweatherapi.com',
        qwKey: '47c628984a5e437f8ae8999b6cfe2cb0',
        qwLoc: '113.3443,31.7195'
    };
    function nowMinutes() {
        var d = new Date();
        return d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60;
    }
    function dayKey(d) { return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); }

    var W = {
        '晴': [1, 0, '6d8fbf b8cde0 6d6f8c d99a72 1d2a4a 3d4a68 070a12 10141f'],
        '雨后': [.25, 0, '4f86c6 bcd6ee 5a6a9a e0a27a 172750 35466e 050914 0d1320'],
        '雾霾': [9, .22, '9aa8b5 c9c6bc 77717f c08a6c 2a303f 4a4850 0d0e13 1c1a1d'],
        '雾': [6, .92, 'b9c0c4 cdd1d2 8f8b93 c2a79a 3a424f 4f5661 12151a 1c1f25'],
        '阴': [2, .97, '8e99a6 b9c0c7 5f6273 8d8188 252d3c 3b4352 0b0e14 161a22'],
        '雨': [3, 1, '56636f 8a949c 3b4152 605a66 171e2b 2a3240 080b10 12161d'],
        '雷暴': [3, 1, '2b3440 66726f 232634 5a4a4c 0d121c 1e2632 04060a 0c1014'],
        '雪': [3, .95, 'aab4c2 d8dce1 7d7d94 bfaab0 333c55 5a5f76 1c1b24 3a333a'],
        '沙尘': [8, .93, 'a98a62 cfae7c 6e4b3c a8653c 2f2529 4c332b 100c0c 231712']
    };
    var X = {
        '晴': [.3, 0, 0, 0], '雨后': [.46, 0, 0, .7], '雾霾': [.16, 0, 0, 0], '雾': [0, 0, 0, 0],
        '阴': [.85, 0, 0, 0], '雨': [.88, .65, 0, .75], '雷暴': [1, 1, 0, 1],
        '雪': [.82, 0, 1, 0], '沙尘': [0, 0, 0, 0]
    };
    var hex = function (h) { return [0, 2, 4].map(function (i) { return parseInt(h.substr(i, 2), 16) / 255; }); };
    var P = {};
    Object.keys(W).forEach(function (k) {
        var m = W[k][0], o = W[k][1], s = W[k][2];
        P[k] = [m, o].concat(s.split(' ').flatMap(hex), X[k]);
    });

    var state = { time: nowMinutes(), weather: '晴', yaw: .1, level: 2, auto: true };
    try {
        var saved = JSON.parse(localStorage.getItem(SKEY) || 'null');
        if (saved) {
            /* auto 是时间与天气共用的单个开关，默认开启；
               旧数据里 autoTime / autoWeather 都关掉过则视为手动 */
            var legacyManual = saved.auto === undefined && saved.autoTime === false && saved.autoWeather === false;
            if (saved.auto === false || legacyManual) {
                state.auto = false;
                if (typeof saved.time === 'number' && isFinite(saved.time)) {
                    state.time = ((saved.time % 1440) + 1440) % 1440;
                }
            }
            if (P[saved.weather]) state.weather = saved.weather;
            if (typeof saved.yaw === 'number' && isFinite(saved.yaw)) state.yaw = saved.yaw;
            if (saved.level >= 1 && saved.level <= 4) state.level = Math.round(saved.level);
        }
    } catch (e) { }

    var wxInfo = { t: 0, temp: null, text: '', weather: '' };
    function readWxCache() {
        try {
            var c = JSON.parse(localStorage.getItem(WXKEY) || 'null');
            if (c && P[c.weather]) return c;
        } catch (e) { }
        return null;
    }
    var wxCache = readWxCache();
    if (wxCache) {
        wxInfo = wxCache;
        if (state.auto) state.weather = wxCache.weather;
    }

    var weather = state.weather, cur = P[weather].slice(), yawOff = state.yaw, yawCur = yawOff;
    var level = state.level, time = state.time, dirty = true;
    var auto = state.auto;

    function save() {
        try {
            localStorage.setItem(SKEY, JSON.stringify({
                time: time, weather: weather, yaw: yawOff, level: level, auto: auto
            }));
        } catch (e) { }
    }

    /* ---------- WebGL ---------- */
    var cv = document.createElement('canvas');
    var gl = cv.getContext('webgl', { premultipliedAlpha: false });
    if (!gl) { window.__zdyzSky = false; return; }
    cv.setAttribute('aria-hidden', 'true');

    /* 样式随脚本动态挂上；关键定位先写内联，CSS 到之前不闪烁 */
    if (!document.querySelector('link[data-sky-css]')) {
        var link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = '/assets/css/sky.css?v=20261231a';
        link.setAttribute('data-sky-css', '');
        document.head.appendChild(link);
    }

    var wrap = document.createElement('div');
    wrap.className = 'sky';
    wrap.setAttribute('aria-hidden', 'true');
    wrap.style.cssText = 'position:fixed;inset:0;z-index:0;overflow:hidden;pointer-events:none;' +
        'background:linear-gradient(#02040b,#0a1020)';
    var back = document.createElement('canvas'), front = document.createElement('canvas');
    [cv, back].forEach(function (c) {
        c.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;display:block;pointer-events:none';
    });
    wrap.appendChild(cv);
    wrap.appendChild(back);
    document.body.insertBefore(wrap, document.body.firstChild);
    /* 前景雨雪独立 fixed 在内容之上（z-index 44，和原雪景的六层结构一致），
       信息盒子 / 底部导航会被近景、超近景雨雪盖住，主题页的 .ui-sheet（z230）仍在它上面 */
    front.className = 'sky-front';
    front.setAttribute('aria-hidden', 'true');
    front.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:44;display:block;pointer-events:none';
    document.body.appendChild(front);

    var vs = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
    var fs = 'precision highp float;\n' +
        'uniform vec2 res;uniform vec3 sun,top,bot;uniform float mie,expo,mixv,yaw;\n' +
        'const float R=6360.,A=6460.,PI=3.14159265;\n' +
        'const vec3 BR=vec3(.005802,.013558,.0331),BO=vec3(.00065,.001881,.000085);\n' +
        'float sph(vec3 o,vec3 d,float r){float b=dot(o,d);return -b+sqrt(max(b*b-dot(o,o)+r*r,0.));}\n' +
        'vec3 dens(float h){h=max(h,0.);return vec3(exp(-h/8.),exp(-h/1.2),max(0.,1.-abs(h-25.)/15.));}\n' +
        'vec3 ext(vec3 d){return BR*d.x+vec3(.00444*mie*d.y)+BO*d.z;}\n' +
        'vec3 trans(vec3 p){\n' +
        ' float b=dot(p,sun),vis=1.;\n' +
        ' if(b<0.)vis=smoothstep(-4.,6.,length(p-sun*b)-R);\n' +
        ' float ds=sph(p,sun,A)/10.;vec3 od=vec3(0.);\n' +
        ' for(int i=0;i<10;i++){od+=dens(length(p+sun*ds*(float(i)+.5))-R)*ds;}\n' +
        ' return exp(-ext(od))*vis;}\n' +
        'void main(){\n' +
        ' vec2 uv=gl_FragCoord.xy/res;\n' +
        ' float el=radians(.6+pow(uv.y,1.25)*68.);\n' +
        ' float az=yaw+(uv.x-.5)*min(res.x/res.y,1.8)*.9;\n' +
        ' vec3 d=vec3(cos(el)*sin(az),sin(el),cos(el)*cos(az)),o=vec3(0.,R+.2,0.);\n' +
        ' float len=sph(o,d,A),mu=dot(d,sun),g=.78;\n' +
        ' float pr=3./(16.*PI)*(1.+mu*mu);\n' +
        ' float pm=3./(8.*PI)*(1.-g*g)*(1.+mu*mu)/((2.+g*g)*pow(1.+g*g-2.*g*mu,1.5));\n' +
        ' vec3 L=vec3(0.),od=vec3(0.);float prev=0.;\n' +
        ' for(int i=0;i<24;i++){\n' +
        '  float f=(float(i)+1.)/24.,s=len*f*f,ds=s-prev;\n' +
        '  vec3 p=o+d*(prev+ds*.5);prev=s;\n' +
        '  vec3 n=dens(length(p)-R)*ds;\n' +
        '  vec3 T=exp(-ext(od+n*.5));od+=n;\n' +
        '  vec3 sr=BR*n.x,sm=vec3(.003996*mie*n.y);\n' +
        '  float up=dot(normalize(p),sun);\n' +
        '  vec3 ms=vec3(.55,.72,1.)*.11*smoothstep(-.2,.35,up)/(4.*PI);\n' +
        '  L+=T*(trans(p)*(sr*pr+sm*pm)+(sr+sm)*ms);\n' +
        ' }\n' +
        ' L*=20.;\n' +
        ' L+=mix(vec3(.0016,.0024,.0050),vec3(.0004,.0008,.0024),sqrt(uv.y))/max(expo*.2,1.);\n' +
        ' vec3 c=pow(1.-exp(-L*expo),vec3(1./2.2));\n' +
        ' vec3 ov=mix(bot,top,pow(uv.y,.6));\n' +
        ' ov*=1.+.035*cos(az-atan(sun.x,sun.z))*(1.-uv.y);\n' +
        ' c=mix(c,ov,mixv);\n' +
        ' float n=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);\n' +
        ' gl_FragColor=vec4(c+(n-.5)/255.,1.);\n' +
        '}';
    var fs2 = 'precision highp float;\n' +
        'uniform sampler2D sky;uniform vec2 res,sunP;uniform vec3 sun,sunCol;\n' +
        'uniform float t,px,yaw,fov,el,over,cover,rain,snow,wet,flash,hdr,br,sat;uniform vec2 fpos;\n' +
        'float H(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}\n' +
        'float N(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(H(i),H(i+vec2(1,0)),f.x),mix(H(i+vec2(0,1)),H(i+1.),f.x),f.y);}\n' +
        'float F(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*N(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.1;a*=.5;}return v;}\n' +
        'vec2 cloud(vec3 d){\n' +
        ' vec2 p=d.xz/(max(d.y,0.)+.14)*1.5+vec2(t*.008,t*.002);\n' +
        ' float n=F(p+1.3*vec2(F(p*.6),F(p*.6+5.2))+vec2(t*.003,0.));\n' +
        ' return vec2(smoothstep(.8-cover*.62,1.04-cover*.55,n)*step(.01,cover),n);}\n' +
        'void main(){\n' +
        ' vec2 uv=gl_FragCoord.xy/res,c0=gl_FragCoord.xy/px,size=res/px;\n' +
        ' float a=yaw+(uv.x-.5)*fov,e=radians(.6+pow(clamp(uv.y,0.,1.),1.25)*68.);\n' +
        ' vec3 d=vec3(cos(e)*sin(a),sin(e),cos(e)*cos(a));\n' +
        ' vec3 base=texture2D(sky,uv).rgb,c=base;\n' +
        ' float night=smoothstep(-3.,-11.,el),day=smoothstep(-6.,7.,el);\n' +
        ' vec2 cl=cloud(d);\n' +
        ' vec2 sg=(c0+vec2(yaw*40.,0.))/9.,id=floor(sg);float h=H(id);\n' +
        ' if(h>.9&&night>0.){\n' +
        '  float m=pow(H(id+2.),5.),dist=length((fract(sg)-.2-.6*vec2(H(id+4.),H(id+6.)))*9.);\n' +
        '  float tw=.8+.2*sin(t*(2.+5.*h)+h*90.);\n' +
        '  c+=mix(vec3(.75,.84,1.),vec3(1.,.9,.76),H(id+7.))*exp(-dist*dist*(2.6-m*1.7))*(.2+m)*tw*night*(1.-over)*(1.-cl.x)*smoothstep(0.,.25,uv.y);\n' +
        ' }\n' +
        ' if(cl.x>0.){\n' +
        '  float shade=1.-.8*cloud(normalize(d+sun*.09)).x*cl.x;\n' +
        '  vec3 amb=texture2D(sky,vec2(uv.x,.85)).rgb;\n' +
        '  vec3 cc=amb*(.72+.3*shade)+vec3(.015)+sunCol*day*(.12+.48*shade);\n' +
        '  cc+=sunCol*day*pow(max(dot(d,sun),0.),24.)*(1.-cl.x*.8)*.6;\n' +
        '  cc=mix(cc,base*(.62+.75*cl.y*(.6+.4*shade)),over);\n' +
        '  c=mix(c,cc,cl.x*.94*smoothstep(-.02,.22,uv.y));\n' +
        ' }\n' +
        ' float hi=0.;\n' +
        ' float vis=smoothstep(-.8,1.2,el)*(1.-over)*(1.-cloud(sun).x*.85);\n' +
        ' if(vis>0.){\n' +
        '  vec2 asp=vec2(res.x/res.y,1.),v=(uv-sunP)*asp;float r=length(v);vec2 u=v/max(r,1e-4);\n' +
        '  vec3 warm=sunCol*vec3(1.,.97,.92),hot=mix(sunCol,vec3(1.),.65);\n' +
        '  vec3 fl=hot*(exp(-r*r/.00016)*1.6+exp(-r*r/.0014)*.55);\n' +
        '  fl+=warm*(.0011/(r*r+.0028)+exp(-r*5.)*.09);\n' +
        '  float ray=pow(N(u*11.+3.),5.)*.5+pow(N(u*27.),7.)*.35;\n' +
        '  fl+=warm*ray*exp(-r*13.)*smoothstep(.012,.04,r);\n' +
        '  vec2 ax=vec2(.5)-sunP;\n' +
        '  for(int i=0;i<3;i++){\n' +
        '   float fi=float(i);\n' +
        '   float q=length((uv-sunP-ax*(.7+fi*.45))*asp)/(.025+.022*fi);\n' +
        '   fl+=mix(vec3(.5,.8,.7),vec3(.8,.65,.9),fi*.5)*sunCol*smoothstep(1.,.55,q)*.018;\n' +
        '  }\n' +
        '  c=1.-(1.-c)*(1.-clamp(fl*vis,0.,1.));\n' +
        '  hi=vis*exp(-r*r/.0009);\n' +
        ' }\n' +
        ' float lg=flash*(.16+.95*exp(-3.5*length((uv-fpos)*vec2(res.x/res.y,1.))))*(.3+1.4*smoothstep(.3,.8,cl.y))*smoothstep(-.05,.35,uv.y);\n' +
        ' c+=lg*vec3(.66,.7,.92);hi+=lg*.9;\n' +
        ' c=mix(vec3(dot(c,vec3(.213,.715,.072))),c,sat)*br;\n' +
        ' gl_FragColor=vec4(c+(H(gl_FragCoord.xy)-.5)/255.,1.);\n' +
        '}';

    function prog(src, names) {
        var p = gl.createProgram();
        [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, src]].forEach(function (pair) {
            var h = gl.createShader(pair[0]);
            gl.shaderSource(h, pair[1]); gl.compileShader(h); gl.attachShader(p, h);
        });
        gl.linkProgram(p);
        var u = { p: p };
        names.split(' ').forEach(function (n) { u[n] = gl.getUniformLocation(p, n); });
        return u;
    }

    var A, B, tex, fb, skyDirty = true, flash = 0, nextFlash = 5, strike = -9, fpos = [.5, .7];
    var TW = 128, TH = 384;
    function init() {
        A = prog(fs, 'res sun top bot mie expo mixv yaw');
        B = prog(fs2, 'res sunP sun sunCol t px yaw fov el over cover rain snow wet flash hdr fpos br sat');
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
        gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
        tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, TW, TH, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(function (n) { gl.texParameteri(gl.TEXTURE_2D, n, gl.CLAMP_TO_EDGE); });
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
        skyDirty = true;
    }

    /* ---------- 日出日落（按当地经纬度 / 时区实时计算，昼夜长短随日期变化） ---------- */
    var solar = null, solarDay = 0;
    function solarInfo(d) {
        var start = new Date(d.getFullYear(), 0, 0);
        var doy = Math.floor((d - start) / 864e5);
        var g = 2 * Math.PI / 365 * (doy - 1 + .5);
        var eq = 229.18 * (.000075 + .001868 * Math.cos(g) - .032077 * Math.sin(g) -
            .014615 * Math.cos(2 * g) - .040849 * Math.sin(2 * g));
        var decl = .006918 - .399912 * Math.cos(g) + .070257 * Math.sin(g) -
            .006758 * Math.cos(2 * g) + .000907 * Math.sin(2 * g) -
            .002697 * Math.cos(3 * g) + .00148 * Math.sin(3 * g);
        var tz = -d.getTimezoneOffset();
        var noon = 720 - 4 * LOC.lon - eq + tz;
        var lat = LOC.lat * Math.PI / 180;
        var cosH = Math.cos(90.833 * Math.PI / 180) / (Math.cos(lat) * Math.cos(decl)) -
            Math.tan(lat) * Math.tan(decl);
        var out = { decl: decl, noon: noon, sunrise: null, sunset: null };
        if (cosH > -1 && cosH < 1) {
            var H = Math.acos(cosH) * 180 / Math.PI;
            out.sunrise = noon - 4 * H;
            out.sunset = noon + 4 * H;
        } else if (cosH <= -1) {
            out.sunrise = 0; out.sunset = 1440;
        }
        return out;
    }
    function ensureSolar(d) {
        var k = dayKey(d);
        if (!solar || k !== solarDay) {
            solar = solarInfo(d);
            solarDay = k;
            dirty = true;
        }
    }
    ensureSolar(new Date());

    /* 亮暗按日出日落判定（不跟系统 prefers-color-scheme）：白天浅色玻璃、夜晚深色玻璃 */
    function isDaytime() {
        return !!(solar && solar.sunrise != null && solar.sunset != null &&
            time >= solar.sunrise && time < solar.sunset);
    }
    function syncPhase() {
        var v = isDaytime() ? '1' : '0';
        if (root.getAttribute('data-sky-day') !== v) root.setAttribute('data-sky-day', v);
    }

    function sunAt(m) {
        var H = (m - solar.noon) * Math.PI / 720;
        var dec = solar.decl, lat = LOC.lat * Math.PI / 180;
        return [-Math.cos(dec) * Math.sin(H), Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(H),
            Math.sin(lat) * Math.cos(dec) * Math.cos(H) - Math.cos(lat) * Math.sin(dec)];
    }
    function step(a, b, x) { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }

    /* ---------- 当地天气（和风优先，Open-Meteo 兜底） ---------- */
    function mapQWeather(icon, text) {
        var n = Number(icon), s = String(text || '');
        if (s.indexOf('雷') >= 0) return '雷暴';
        if (s.indexOf('雪') >= 0 || s.indexOf('冰雹') >= 0) return '雪';
        if (s.indexOf('雨') >= 0) return '雨';
        if (s.indexOf('雾') >= 0) return '雾';
        if (s.indexOf('霾') >= 0) return '雾霾';
        if (s.indexOf('沙') >= 0 || s.indexOf('尘') >= 0) return '沙尘';
        if (s.indexOf('阴') >= 0) return '阴';
        if (s.indexOf('晴') >= 0 || s.indexOf('云') >= 0) return '晴';
        if (n === 100 || n === 150) return '晴';
        if (n === 104) return '阴';
        if (n >= 101 && n <= 103) return '晴';
        if (n >= 300 && n <= 399) return '雨';
        if (n >= 400 && n <= 499) return '雪';
        if (n >= 503 && n <= 508) return '沙尘';
        if (n >= 511 && n <= 513) return '雾霾';
        if (n >= 500 && n <= 515) return '雾';
        return '晴';
    }
    function mapWmo(code) {
        code = Number(code);
        if (code === 0 || code === 1 || code === 2) return '晴';
        if (code === 3) return '阴';
        if (code === 45 || code === 48) return '雾';
        if (code >= 51 && code <= 67) return '雨';
        if (code >= 71 && code <= 77) return '雪';
        if (code >= 80 && code <= 82) return '雨';
        if (code >= 85 && code <= 86) return '雪';
        if (code >= 95) return '雷暴';
        if (code >= 30 && code <= 35) return '沙尘';
        return '晴';
    }
    function fetchJson(url, ms) {
        return new Promise(function (resolve, reject) {
            var ctl = window.AbortController ? new AbortController() : null;
            var timer = setTimeout(function () {
                if (ctl) ctl.abort();
                reject(new Error('timeout'));
            }, ms || 8000);
            fetch(url, { cache: 'no-store', signal: ctl ? ctl.signal : undefined })
                .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
                .then(function (j) { clearTimeout(timer); resolve(j); },
                    function (e) { clearTimeout(timer); reject(e); });
        });
    }
    function applyWeather(w) {
        if (!P[w]) return;
        state.weather = w;
        if (weather === w) return;
        weather = w;
        dirty = true;
    }
    function refreshWeather(force) {
        if (!auto) return;
        if (!force && wxInfo.t && Date.now() - wxInfo.t < WX_TTL) {
            if (P[wxInfo.weather]) applyWeather(wxInfo.weather);
            return;
        }
        var qw = 'https://' + LOC.qwHost + '/v7/weather/now?location=' + LOC.qwLoc + '&key=' + LOC.qwKey;
        fetchJson(qw, 6000).then(function (j) {
            if (!j || String(j.code) !== '200' || !j.now) throw new Error('qweather');
            return {
                t: Date.now(), weather: mapQWeather(j.now.icon, j.now.text),
                temp: Math.round(Number(j.now.temp)), text: j.now.text || '', src: 'qweather'
            };
        }).catch(function () {
            var om = 'https://api.open-meteo.com/v1/forecast?latitude=' + LOC.lat +
                '&longitude=' + LOC.lon + '&current=weather_code,temperature_2m&timezone=Asia%2FShanghai';
            return fetchJson(om, 8000).then(function (j) {
                if (!j || !j.current) throw new Error('open-meteo');
                var w = mapWmo(j.current.weather_code);
                return {
                    t: Date.now(), weather: w, temp: Math.round(Number(j.current.temperature_2m)),
                    text: w, src: 'open-meteo'
                };
            });
        }).then(function (info) {
            if (!P[info.weather]) info.weather = '晴';
            wxInfo = info;
            try { localStorage.setItem(WXKEY, JSON.stringify(info)); } catch (e) { }
            if (auto) applyWeather(info.weather);
            notify();
        }).catch(function () { });
    }

    function draw(t) {
        var k = Math.min(window.devicePixelRatio || 1, 2, 900 / innerWidth);
        var w = Math.round(innerWidth * k), h = Math.round(innerHeight * k);
        if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; skyDirty = true; }
        var s = sunAt(time), el = Math.asin(s[1]) * 180 / Math.PI;
        var yaw = Math.atan2(s[0], s[2]) + yawCur, fov = Math.min(w / h, 1.8) * .9;

        if (skyDirty) {
            var keys = [-14, -5, 2, 18];
            var col = function (off) {
                var seq = [3, 2, 1, 0].map(function (i) { return cur.slice(2 + i * 6 + off, 5 + i * 6 + off); });
                var i = 0;
                while (i < 2 && el > keys[i + 1]) i++;
                var f = step(keys[i], keys[i + 1], el);
                return seq[i].map(function (v, j) { return v + (seq[i + 1][j] - v) * f; });
            };
            gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, TW, TH); gl.useProgram(A.p);
            gl.uniform2f(A.res, TW, TH); gl.uniform3fv(A.sun, s);
            gl.uniform3fv(A.top, col(0)); gl.uniform3fv(A.bot, col(3));
            gl.uniform1f(A.mie, cur[0]); gl.uniform1f(A.mixv, cur[1]);
            gl.uniform1f(A.expo, 1.1 + 9 * (1 - step(-9, 14, el)));
            gl.uniform1f(A.yaw, yaw);
            gl.drawArrays(gl.TRIANGLES, 0, 3);
            skyDirty = false;
        }

        gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); gl.useProgram(B.p);
        var am = 1 / (Math.max(s[1], 0) + .05);
        var rel = Math.atan2(Math.sin(-yawCur), Math.cos(-yawCur));
        var v = {
            t: t, px: w / innerWidth, yaw: yaw, fov: fov, el: el,
            over: cur[1], cover: cur[26], rain: cur[27], snow: cur[28], wet: cur[29],
            flash: flash, hdr: 0, br: 1 - (1 - FILT[level][0]) * wetness(),
            sat: 1 - (1 - FILT[level][1]) * wetness()
        };
        gl.uniform2f(B.res, w, h);
        gl.uniform2f(B.sunP, .5 + rel / fov, Math.pow(Math.max(el - .6, 0) / 68, .8));
        gl.uniform3fv(B.sun, s);
        gl.uniform3f(B.sunCol, ...[.06, .125, .28].map(function (q) { return Math.pow(Math.exp(-q * am), .45); }));
        gl.uniform2f(B.fpos, fpos[0], fpos[1]);
        for (var n in v) gl.uniform1f(B[n], v[n]);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    /* ---------- 雨雪粒子（四档深度，预模糊贴图） ---------- */
    var FILT = { 1: [1, 1], 2: [.98, .94], 3: [.92, .8], 4: [.78, .55] };
    var PROF = { 1: [.35, .72, .55, .9], 2: [1, 1, 1, 1], 3: [1.9, 1.38, 1.9, 1.12], 4: [3.4, 1.9, 3.1, 1.3] };
    var wetness = function () { return Math.min(1, Math.max(cur[27], cur[28])); };
    /* 四档深度（数量 / z 范围 / 速度 px/s / 尺寸 / 虚化概率）；配合前后两张画布就是原雪景的六层：
       天空背景 → 远、中（back，内容后）→ 内容 → 近、超近（front，内容前 z44） */
    var TIER = {
        snow: [
            [100, .05, .35, 18, 38, 1.8, 3.2, .15],
            [52, .35, .6, 40, 70, 2.8, 4.8, .35],
            [18, .6, .85, 78, 130, 5, 8, .72],
            [6, .85, 1, 140, 210, 11, 18, .9]
        ],
        rain: [
            [320, .05, .32, 300, 420, .8, 1.5, .08],
            [170, .32, .58, 440, 620, 1.2, 2.2, .18],
            [56, .58, .84, 620, 860, 1.8, 3.0, .38],
            [10, .84, 1, 820, 1120, 2.4, 3.8, .55]
        ]
    };
    var sprite = function (w, h, drawFn) {
        var c = document.createElement('canvas'); c.width = w; c.height = h; drawFn(c.getContext('2d')); return c;
    };
    var DOT = [.18, .5, .82].map(function (soft) {
        return sprite(64, 64, function (g) {
            var r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
            r.addColorStop(0, 'rgba(255,255,255,1)');
            r.addColorStop(.5, 'rgba(255,255,255,' + (0.94 - soft * .25) + ')');
            r.addColorStop(.82, 'rgba(255,255,255,' + (0.38 * (1 - soft)) + ')');
            r.addColorStop(1, 'rgba(255,255,255,0)');
            g.fillStyle = r; g.fillRect(0, 0, 64, 64);
        });
    });
    var LINE = [.15, .5, .95].map(function (soft) {
        return sprite(16, 128, function (g) {
            var v = g.createLinearGradient(0, 0, 0, 128);
            v.addColorStop(0, 'rgba(225,235,250,0)'); v.addColorStop(.75, 'rgba(225,235,250,.9)'); v.addColorStop(1, 'rgba(225,235,250,0)');
            g.fillStyle = v;
            for (var x = 0; x < 16; x++) {
                g.globalAlpha = Math.pow(Math.max(0, 1 - Math.abs(x - 7.5) / 8), .3 + soft * 2.5);
                g.fillRect(x, 0, 1, 128);
            }
        });
    });
    var R = function (a, b) { return a + Math.random() * (b - a); };
    var make = function (kind) {
        return TIER[kind].map(function (t) {
            var n = t[0], z0 = t[1], z1 = t[2], v0 = t[3], v1 = t[4], s0 = t[5], s1 = t[6], blur = t[7];
            return {
                n: n, r: [v0, v1, s0, s1],
                list: Array.from({ length: Math.ceil(n * 3.4) }, function () {
                    return {
                        x: Math.random(), y: Math.random(), z: R(z0, z1), v: R(v0, v1), s: R(s0, s1),
                        p: R(0, 6.3), vx: R(-6, 6), b: Math.random() < blur ? (Math.random() < .5 ? 2 : 1) : 0
                    };
                })
            };
        });
    };
    var PART = { snow: make('snow'), rain: make('rain') };
    var bctx = back.getContext('2d'), fctx = front.getContext('2d');
    /* 每一层的扰动都不同：远层几乎直落 / 轻轻摆，越近风摆、阵风、倾角变化越大 */
    var SNOW_WIND = [.35, .6, .85, 1.08];       // 基础横移随风倍率
    var SNOW_SWAY = [2.5, 6, 13, 22];           // 横摆幅度 px/s
    var SNOW_SWAY_T = [2800, 2200, 1800, 2400]; // 横摆周期 ms
    var SNOW_GUST = [8, 14, 24, 34];            // 暴雪阵风幅度
    var SNOW_STRETCH = [0, .08, .16, .28];      // 近处下落拉长
    var RAIN_SLOPE = [.018, .03, .046, .064];   // 各层风向倾角系数
    var RAIN_SLOPE_SW = [.004, .008, .014, .022]; // 各层倾角扰动幅度
    var RAIN_SLOPE_T = [3800, 3000, 2400, 1800]; // 各层倾角扰动周期 ms
    var RAIN_SPEED_WOBBLE = [.02, .035, .055, .035];

    function particles(now, dt) {
        var dpr = Math.min(window.devicePixelRatio || 1, 2), Wd = innerWidth, Hd = innerHeight;
        var ctx = [bctx, fctx];
        [back, front].forEach(function (c, i) {
            if (c.width !== Math.round(Wd * dpr) || c.height !== Math.round(Hd * dpr)) {
                c.width = Math.round(Wd * dpr); c.height = Math.round(Hd * dpr);
            }
            ctx[i].setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx[i].clearRect(0, 0, Wd, Hd);
        });
        var num = PROF[level][0], spd = PROF[level][1], wind = PROF[level][2], size = PROF[level][3];
        /* 窄屏（手机）按视口宽度缩小粒子：360–430px 约为桌面 64%–70%，≥900px 保持原尺寸 */
        var fit = Math.min(1, .45 + .55 * Math.min(1, Wd / 900));
        /* 白天 / 夜里都让雨雪保持一点点亮度，夜里不至于完全看不见 */
        var light = .42 + .58 * step(-6, 8, Math.asin(sunAt(time)[1]) * 180 / Math.PI);
        ['rain', 'snow'].forEach(function (kind) {
            var amt = kind === 'rain' ? cur[27] : cur[28];
            if (amt < .02) return;
            PART[kind].forEach(function (tier, i) {
                var g = ctx[i < 2 ? 0 : 1], count = Math.min(tier.list.length, Math.round(tier.n * num * amt));
                for (var j = 0; j < count; j++) {
                    var q = tier.list[j];
                    if (kind === 'rain') { fall(g, q, now, dt, Wd, Hd, spd, wind, size, light, i, fit); continue; }
                    /* 雪花：远处小而实、几乎直落；越近越大越虚，横摆 / 阵风 / 拉长逐层加强 */
                    var gust = wind > 2 ? Math.sin(now / (620 + i * 90) + q.p * .3) * SNOW_GUST[i] * (wind - 1) : 0;
                    var sway = Math.sin(now / SNOW_SWAY_T[i] + q.p) * SNOW_SWAY[i] * wind +
                        Math.sin(now / (SNOW_SWAY_T[i] * .43) + q.p * 1.7) * SNOW_SWAY[i] * .35 * wind;
                    q.y += q.v * (.35 + q.z) * spd * dt / Hd;
                    q.x += (q.vx * wind * SNOW_WIND[i] + sway + gust * (.35 + i * .22)) * dt / Wd;
                    if (q.y > 1.08) { q.y = -.12; q.x = Math.random(); }
                    q.x = ((q.x + .05) % 1.1 + 1.1) % 1.1 - .05;
                    var d = q.s * size * fit * [1, 1.35, 2.1][q.b], a = [.95, .8, .52][q.b];
                    if (d > 40) { a *= Math.pow(40 / d, 1.2); d = 40; }
                    /* 近处大雪花稍微拉长一点，像下落时的运动模糊（越近拉得越长） */
                    var tall = 1 + Math.min(SNOW_STRETCH[i], (q.v * spd / Hd) * .06);
                    g.globalAlpha = Math.min(1, a * light);
                    g.drawImage(DOT[q.b], q.x * Wd - d / 2, q.y * Hd - d * tall / 2, d, d * tall);
                }
            });
        });
    }
    function spawn(q, first) {
        q.d = .6 + Math.pow(Math.random(), 2) * 2.6; q.k = R(.82, 1.18); q.x = Math.random();
        q.y = first ? R(-.1, 1.1) : R(-.7, -.08);
    }
    function fall(g, q, now, dt, Wd, Hd, spd, wind, size, light, ti, fit) {
        if (!q.d) spawn(q, true);
        /* 雨丝：速度比之前慢；每一层有自己的倾角、倾角扰动（风向摆）速度，远层近直、近层斜得明显 */
        var wob = 1 + RAIN_SPEED_WOBBLE[ti] * Math.sin(now / (1000 + ti * 180) + q.p);
        var v = q.v * q.k * (.82 + .18 * spd) * wob;
        var slope = RAIN_SLOPE[ti] * wind +
            RAIN_SLOPE_SW[ti] * Math.sin(now / RAIN_SLOPE_T[ti] + q.p * 1.4) +
            RAIN_SLOPE_SW[ti] * .35 * Math.sin(now / (RAIN_SLOPE_T[ti] * .41) + q.p * 2.3);
        q.y += v * dt / Hd; q.x += v * slope * dt / Wd;
        if (q.y > 1.08) spawn(q, false);
        q.x = ((q.x + .05) % 1.1 + 1.1) % 1.1 - .05;
        var len = Math.min(56, v * .075 * (.55 + .45 * size) * fit);
        var w = Math.min(4.5, q.s * size * fit * [1, 1.25, 1.7][q.b]);
        var curtain = .72 + .28 * Math.sin(q.x * 7 + now / (1900 + ti * 260)) *
            Math.sin(q.x * 3.1 - q.y * 2 - now / (2900 + ti * 300));
        g.save(); g.translate(q.x * Wd, q.y * Hd); g.rotate(-Math.atan(slope));
        g.globalAlpha = Math.min(1, (.4 + q.z * .42) * [1, .82, .62][q.b] * curtain * Math.max(light, .72));
        g.drawImage(LINE[q.b], -w / 2, -len / 2, w, len); g.restore();
    }

    /* ---------- 主循环 ---------- */
    var last = performance.now(), raf = 0;
    function loop(ts) {
        var dt = Math.min(.1, (ts - last) / 1000); last = ts;
        var today = new Date();
        ensureSolar(today);
        syncPhase();
        if (auto) {
            var nm = nowMinutes();
            var minuteChanged = Math.floor(nm) !== Math.floor(time);
            var jump = Math.abs(nm - time);
            if (jump > .02) {
                time = nm;
                state.time = time;
                if (jump > .15) dirty = true;
                if (minuteChanged) notify();
            }
        }
        var a = 1 - Math.exp(-dt * 3), diff = Math.abs(yawOff - yawCur);
        for (var i = 0; i < cur.length; i++) {
            var e = P[weather][i] - cur[i];
            diff += Math.abs(e);
            cur[i] += e * a;
        }
        yawCur += (yawOff - yawCur) * a;
        if (dirty || diff > .004) { skyDirty = true; dirty = false; }
        var t = (ts / 1000) % 3600;
        var now = ts / 1000;
        if (weather === '雷暴' && now > nextFlash) {
            strike = now; fpos = [.15 + .7 * Math.random(), .4 + .5 * Math.random()];
            nextFlash = now + 4 + Math.random() * 7;
        }
        flash = 0;
        if (weather === '雷暴') {
            [[0, .7], [.14, 1], [.45, .55]].forEach(function (pair) {
                var x = now - strike - pair[0];
                if (x >= 0) flash = Math.max(flash, pair[1] * Math.exp(-x * 11));
            });
        }
        draw(t);
        particles(ts, Math.min(dt, .05));
        raf = requestAnimationFrame(loop);
    }

    window.addEventListener('resize', function () { dirty = true; }, { passive: true });
    document.addEventListener('visibilitychange', function () {
        if (document.hidden) { cancelAnimationFrame(raf); raf = 0; }
        else if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); refreshWeather(); }
    });
    cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); });
    cv.addEventListener('webglcontextrestored', function () { init(); dirty = true; });

    function snapshot() {
        var day = solar && solar.sunrise != null && solar.sunset != null;
        return {
            time: time, weather: weather, yaw: yawOff, level: level,
            auto: auto, autoTime: auto, autoWeather: auto,
            day: isDaytime(),
            sunrise: solar ? solar.sunrise : null,
            sunset: solar ? solar.sunset : null,
            dayMinutes: day ? solar.sunset - solar.sunrise : null,
            temp: wxInfo.temp == null ? null : wxInfo.temp,
            wxText: wxInfo.text || '', now: nowMinutes()
        };
    }
    function notify() {
        try {
            window.dispatchEvent(new CustomEvent('zdyz:sky', { detail: snapshot() }));
        } catch (e) { }
    }

    function setAuto(on) {
        auto = !!on; state.auto = auto;
        if (auto) {
            time = nowMinutes(); state.time = time; dirty = true;
            if (P[wxInfo.weather]) applyWeather(wxInfo.weather);
            refreshWeather(true);
        }
        syncPhase(); save(); notify();
    }

    window.zdyzSky = {
        setTime: function (v) {
            v = Number(v); if (!isFinite(v)) return;
            auto = false; state.auto = false;
            time = ((v % 1440) + 1440) % 1440; state.time = time;
            dirty = true; syncPhase(); save(); notify();
        },
        setAuto: setAuto,
        /* 旧接口保留作为别名：合并后都切同一个自动开关 */
        setAutoTime: setAuto,
        setAutoWeather: setAuto,
        setWeather: function (w) {
            if (!P[w]) return;
            auto = false; state.auto = false;
            applyWeather(w); save(); notify();
        },
        setYaw: function (v) {
            v = Number(v); if (!isFinite(v)) return;
            yawOff = v; save(); notify();
        },
        setLevel: function (v) {
            v = Math.min(4, Math.max(1, Math.round(Number(v) || 2)));
            level = v; save(); notify();
        },
        refreshWeather: function () { refreshWeather(true); },
        save: save,
        getState: snapshot
    };

    syncPhase();
    init();
    raf = requestAnimationFrame(loop);
    refreshWeather();
    setInterval(function () { if (!document.hidden) refreshWeather(); }, 15 * 60 * 1000);
    notify();
})();
