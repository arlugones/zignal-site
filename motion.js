/* ==========================================================================
   ZIGNAL NEXORA — THEME 1: SIGNAL CINEMA CONTROLLER
   WebGL Shader · Condensing Nav · Pinned Scroll Narrative · Form & i18n
   ========================================================================== */
(function () {
  'use strict';

  const root = document.documentElement;
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* 1. THEME & LANGUAGE */
  const savedTheme = localStorage.getItem('zn-theme');
  root.setAttribute('data-theme', savedTheme === 'light' ? 'light' : 'dark');

  function toggleTheme() {
    const next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
    root.setAttribute('data-theme', next);
    localStorage.setItem('zn-theme', next);
  }
  ['theme-toggle', 'theme-toggle-footer'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('click', toggleTheme);
  });

  function applyLanguage(lang) {
    root.setAttribute('data-lang', lang);
    root.setAttribute('lang', lang);
    localStorage.setItem('zn-lang', lang);
    const label = lang === 'es' ? 'EN' : 'ES';
    ['lang-toggle', 'lang-toggle-footer'].forEach((id) => {
      const btn = document.getElementById(id);
      if (btn) btn.textContent = label;
    });
    document.querySelectorAll('[data-es-ph]').forEach((el) => {
      const ph = lang === 'en' ? el.getAttribute('data-en-ph') : el.getAttribute('data-es-ph');
      if (ph) el.setAttribute('placeholder', ph);
    });
  }
  const savedLang = localStorage.getItem('zn-lang');
  if (!root.hasAttribute('data-lang-fixed') && (savedLang === 'en' || savedLang === 'es')) applyLanguage(savedLang);

  ['lang-toggle', 'lang-toggle-footer'].forEach((id) => {
    const btn = document.getElementById(id);
    if (btn) btn.addEventListener('click', () => applyLanguage(root.getAttribute('data-lang') === 'en' ? 'es' : 'en'));
  });

  /* 2. CONDENSING NAVBAR & MOBILE DRAWER */
  const navWrap = document.getElementById('navbar');
  const activeLabel = document.getElementById('nav-active-label');
  const menuBtn = document.getElementById('menu-toggle');
  const mobileNav = document.getElementById('mobile-nav');

  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', (e) => {
      const href = anchor.getAttribute('href');
      const target = href === '#top' ? document.body : document.querySelector(href);
      if (!target) return;
      e.preventDefault();
      if (href === '#top') { window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
      const top = target.getBoundingClientRect().top + window.pageYOffset - 76;
      window.scrollTo({ top, behavior: 'smooth' });
    });
  });
  if (menuBtn && mobileNav) {
    menuBtn.addEventListener('click', () => {
      const open = mobileNav.classList.toggle('is-open');
      menuBtn.setAttribute('aria-expanded', String(open));
    });
    mobileNav.querySelectorAll('a').forEach((a) =>
      a.addEventListener('click', () => {
        mobileNav.classList.remove('is-open');
        menuBtn.setAttribute('aria-expanded', 'false');
      })
    );
  }

  const sectionNames = {
    top: 'ZIGNAL NEXORA',
    enfoque: 'NARRATIVA · FLUJO',
    productos: 'SERVICIOS · 05',
    proceso: 'PROCESO · 03',
    contacto: 'DIAGNÓSTICO',
  };
  const trackedSections = ['top', 'enfoque', 'productos', 'proceso', 'contacto']
    .map((id) => document.getElementById(id))
    .filter(Boolean);

  function updateNavOnScroll() {
    if (!navWrap) return;
    navWrap.classList.toggle('is-scrolled', window.scrollY > 80);
    let currentId = 'top';
    for (const sec of trackedSections) {
      if (sec.getBoundingClientRect().top <= window.innerHeight * 0.42) currentId = sec.id;
    }
    if (activeLabel) activeLabel.textContent = sectionNames[currentId] || 'ZIGNAL NEXORA';
  }
  window.addEventListener('scroll', updateNavOnScroll, { passive: true });
  updateNavOnScroll();

  /* 3. NATIVE WEBGL FRAGMENT SHADER (AUTO-PAUSED OFF-SCREEN) */
  const canvas = document.getElementById('signal-shader');
  if (canvas && !prefersReducedMotion) {
    try {
      const gl = canvas.getContext('webgl', { alpha: false, antialias: false });
      if (gl) {
        const vsSrc = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
        const fsSrc = `
          precision mediump float;
          uniform vec2 u_res;
          uniform float u_time;
          uniform vec2 u_mouse;
          float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453123);}
          float noise(vec2 p){
            vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
            return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
          }
          void main(){
            vec2 uv=gl_FragCoord.xy/u_res.xy;
            vec2 m=(u_mouse-.5)*.18;
            float t=u_time*.18;
            float w1=noise(uv*2.6+vec2(t,-t*.5)+m);
            float w2=noise(uv*4.2-vec2(t*.7,t*.4)-m);
            float ribbon=smoothstep(.25,.75,sin(uv.x*4.5+w1*3.1+t)*.5+.5);
            vec3 obs=vec3(0.027,0.031,0.047);
            vec3 amber=vec3(0.96,0.62,0.04);
            vec3 cyan=vec3(0.22,0.74,0.97);
            vec3 col=obs;
            col+=amber*smoothstep(.7,.0,length(uv-vec2(.16,.55)+m*.5))*.32*(.5+.5*w2);
            col+=cyan*smoothstep(.8,.0,length(uv-vec2(.82,.48)-m*.6))*.36*ribbon;
            col+=cyan*pow(ribbon,4.)*.14;
            col+=(hash(gl_FragCoord.xy+fract(u_time))-.5)*.032;
            gl_FragColor=vec4(col,1.);
          }`;
        const compile = (type, src) => {
          const s = gl.createShader(type);
          gl.shaderSource(s, src);
          gl.compileShader(s);
          return s;
        };
        const prog = gl.createProgram();
        gl.attachShader(prog, compile(gl.VERTEX_SHADER, vsSrc));
        gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, fsSrc));
        gl.linkProgram(prog);
        gl.useProgram(prog);
        const buf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
        const loc = gl.getAttribLocation(prog, 'p');
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

        const uRes = gl.getUniformLocation(prog, 'u_res');
        const uTime = gl.getUniformLocation(prog, 'u_time');
        const uMouse = gl.getUniformLocation(prog, 'u_mouse');
        let mx = 0.5, my = 0.5, visible = true, raf = 0;
        const resize = () => {
          const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
          canvas.width = Math.floor(canvas.clientWidth * dpr);
          canvas.height = Math.floor(canvas.clientHeight * dpr);
          gl.viewport(0, 0, canvas.width, canvas.height);
        };
        resize();
        window.addEventListener('resize', resize);
        window.addEventListener('pointermove', (e) => {
          mx = e.clientX / window.innerWidth;
          my = 1 - e.clientY / window.innerHeight;
        }, { passive: true });

        const io = new IntersectionObserver((entries) => {
          visible = entries[0].isIntersecting;
          if (visible && !raf) loop(performance.now());
        }, { threshold: 0.01 });
        io.observe(canvas);

        function loop(now) {
          if (!visible) { raf = 0; return; }
          gl.uniform2f(uRes, canvas.width, canvas.height);
          gl.uniform1f(uTime, now * 0.001);
          gl.uniform2f(uMouse, mx, my);
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
          raf = requestAnimationFrame(loop);
        }
        raf = requestAnimationFrame(loop);
      }
    } catch (_) { /* CSS fallback stays active */ }
  }

  /* 4. PINNED SCROLL NARRATIVE CHAPTERS */
  const narrativeWrap = document.getElementById('enfoque');
  const narrativeStage = document.getElementById('narrative-stage');
  const chapterBtns = Array.from(document.querySelectorAll('.chapter-btn'));
  const stageLabel = document.getElementById('stage-state-label');
  const stagePct = document.getElementById('stage-progress-pct');
  const stageFill = document.getElementById('stage-progress-fill');
  const kpiResp = document.getElementById('kpi-response');
  const kpiMan = document.getElementById('kpi-manual');
  const kpiPriv = document.getElementById('kpi-privacy');
  const nodeWa = document.getElementById('node-wa-stat');
  const nodeCore = document.getElementById('node-core-stat');
  const nodeErp = document.getElementById('node-erp-stat');

  const STATES = [
    {
      label: 'ESTADO 01 · FRICCIÓN MANUAL',
      pct: 18,
      resp: '~3h 40m',
      manual: '18 h/sem',
      priv: 'Disperso',
      wa: ['Espera manual', 'Manual wait'],
      core: ['Sin conexión', 'Disconnected'],
      erp: ['CSV manual', 'Manual CSV'],
    },
    {
      label: 'ESTADO 02 · ORQUESTACIÓN ACTIVA',
      pct: 62,
      resp: '< 12 seg',
      manual: '2 h/sem',
      priv: 'En tránsito',
      wa: ['Bot 24/7', '24/7 Bot'],
      core: ['Flujos n8n', 'n8n Flows'],
      erp: ['API Directa', 'Direct API'],
    },
    {
      label: 'ESTADO 03 · CONTROL SOBERANO',
      pct: 100,
      resp: '< 5 seg',
      manual: '0 h/sem',
      priv: '100% Red Local',
      wa: ['Cierre ágil', 'Fast close'],
      core: ['Sync 24/7', '24/7 Sync'],
      erp: ['BI Tiempo Real', 'Live BI'],
    },
  ];

  let activeChapter = 0;
  function setNarrativeState(idx) {
    const s = STATES[idx] || STATES[0];
    activeChapter = idx;
    if (narrativeStage) narrativeStage.setAttribute('data-state', String(idx));
    chapterBtns.forEach((b, i) => b.classList.toggle('is-active', i === idx));
    if (stageLabel) stageLabel.textContent = s.label;
    if (stagePct) stagePct.textContent = `${s.pct}%`;
    if (stageFill) stageFill.style.width = `${s.pct}%`;
    if (kpiResp) kpiResp.textContent = s.resp;
    if (kpiMan) kpiMan.textContent = s.manual;
    if (kpiPriv) kpiPriv.textContent = s.priv;
    const isEn = root.getAttribute('data-lang') === 'en';
    if (nodeWa) nodeWa.textContent = s.wa[isEn ? 1 : 0];
    if (nodeCore) nodeCore.textContent = s.core[isEn ? 1 : 0];
    if (nodeErp) nodeErp.textContent = s.erp[isEn ? 1 : 0];
  }

  chapterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = parseInt(btn.getAttribute('data-chapter'), 10);
      if (!Number.isNaN(idx)) setNarrativeState(idx);
    });
  });

  if (narrativeWrap) {
    let ticking = false;
    window.addEventListener('scroll', () => {
      if (ticking || window.innerWidth <= 960) return;
      ticking = true;
      requestAnimationFrame(() => {
        const rect = narrativeWrap.getBoundingClientRect();
        const total = Math.max(1, narrativeWrap.offsetHeight - window.innerHeight);
        const progress = Math.min(1, Math.max(0, -rect.top / total));
        const nextIdx = progress < 0.34 ? 0 : progress < 0.72 ? 1 : 2;
        if (nextIdx !== activeChapter) setNarrativeState(nextIdx);
        ticking = false;
      });
    }, { passive: true });
  }

  /* 5. SPOTLIGHT POINTER CARDS & SERVICE PRE-SELECT */
  document.querySelectorAll('[data-spotlight]').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${e.clientX - r.left}px`);
      card.style.setProperty('--my', `${e.clientY - r.top}px`);
    });
  });

  const productSelect = document.getElementById('product-select');
  document.querySelectorAll('[data-product-select]').forEach((link) => {
    link.addEventListener('click', () => {
      const idx = parseInt(link.getAttribute('data-product-select'), 10);
      if (productSelect && !Number.isNaN(idx) && productSelect.options[idx]) {
        productSelect.selectedIndex = idx;
      }
    });
  });

  /* 6. COUNTRY CODE PICKER & FORMSPREE FORM */
  const COUNTRIES = [
    { iso: 'EC', code: '+593', name: 'Ecuador' },
    { iso: 'CO', code: '+57', name: 'Colombia' },
    { iso: 'PE', code: '+51', name: 'Perú' },
    { iso: 'MX', code: '+52', name: 'México' },
    { iso: 'CL', code: '+56', name: 'Chile' },
    { iso: 'AR', code: '+54', name: 'Argentina' },
    { iso: 'PA', code: '+507', name: 'Panamá' },
    { iso: 'CR', code: '+506', name: 'Costa Rica' },
    { iso: 'ES', code: '+34', name: 'España' },
    { iso: 'US', code: '+1', name: 'USA / Canadá' },
  ];
  const countryBtn = document.getElementById('phone-country-btn');
  const countryList = document.getElementById('phone-country-list');
  const countryVal = document.getElementById('phone-country-value');
  const countryCur = document.getElementById('phone-country-current');
  if (countryBtn && countryList && countryVal && countryCur) {
    COUNTRIES.forEach((c) => {
      const li = document.createElement('li');
      li.setAttribute('role', 'option');
      li.innerHTML = `<span><span class="iso-pill">${c.iso}</span> ${c.name}</span><span class="mono">${c.code}</span>`;
      li.addEventListener('click', () => {
        countryVal.value = c.code;
        countryCur.innerHTML = `<span class="iso-pill">${c.iso}</span> ${c.code}`;
        countryList.hidden = true;
        countryBtn.setAttribute('aria-expanded', 'false');
      });
      countryList.appendChild(li);
    });
    countryBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = countryList.hidden;
      countryList.hidden = !willOpen;
      countryBtn.setAttribute('aria-expanded', String(willOpen));
    });
    document.addEventListener('click', () => {
      if (!countryList.hidden) {
        countryList.hidden = true;
        countryBtn.setAttribute('aria-expanded', 'false');
      }
    });
  }

  const form = document.getElementById('lead-form');
  const captchaQ = document.getElementById('captcha-question');
  const captchaIn = document.getElementById('captcha-input');
  const captchaErr = document.getElementById('captcha-error');
  const emailIn = document.getElementById('email-input');
  const emailErr = document.getElementById('email-error');
  const statusEl = document.getElementById('form-status');
  const submitBtn = document.getElementById('submit-btn');

  let captchaAnswer = 0;
  function generateCaptcha() {
    const a = Math.floor(Math.random() * 7) + 2;
    const b = Math.floor(Math.random() * 7) + 2;
    captchaAnswer = a + b;
    if (captchaQ) captchaQ.textContent = `${a} + ${b} = ?`;
    if (captchaIn) captchaIn.value = '';
  }
  generateCaptcha();

  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const isEn = root.getAttribute('data-lang') === 'en';
      if (emailErr) emailErr.textContent = '';
      if (captchaErr) captchaErr.textContent = '';
      if (statusEl) { statusEl.textContent = ''; statusEl.className = 'form-status'; }

      const emailVal = emailIn ? emailIn.value.trim() : '';
      if (!emailVal || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailVal)) {
        if (emailErr) emailErr.textContent = isEn ? 'Valid email required' : 'Ingresa un email válido';
        if (emailIn) emailIn.focus();
        return;
      }
      const userAns = captchaIn ? parseInt(captchaIn.value, 10) : NaN;
      if (userAns !== captchaAnswer) {
        if (captchaErr) captchaErr.textContent = isEn ? 'Incorrect result' : 'Resultado incorrecto';
        if (captchaIn) captchaIn.focus();
        return;
      }

      if (submitBtn) submitBtn.disabled = true;
      if (statusEl) statusEl.textContent = isEn ? 'Sending…' : 'Enviando…';
      try {
        const res = await fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } });
        if (!res.ok) throw new Error('Submission failed');
        form.reset();
        generateCaptcha();
        if (statusEl) {
          statusEl.textContent = isEn ? 'Thank you. An advisor will contact you shortly.' : 'Gracias. Un asesor te contactará muy pronto.';
          statusEl.className = 'form-status is-success';
        }
      } catch (_) {
        if (statusEl) {
          statusEl.textContent = isEn ? 'Could not send right now. Write to contact@zignalnexora.com' : 'No se pudo enviar. Escríbenos a contact@zignalnexora.com';
          statusEl.className = 'form-status is-error';
        }
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    });
  }
})();
