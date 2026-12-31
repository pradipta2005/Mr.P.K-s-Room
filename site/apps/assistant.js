// PK XP: PK Assistant — Recruiter-ready Windows XP Companion with smooth streaming output.
// 100% text-only (zero mic/voice APIs), strictly zero phone numbers.
// Stem/substring intent router supporting English, বাংলা, and Romanized Bengali.

function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'text') el.textContent = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  for (const c of kids.flat()) {
    if (c == null || c === false) continue;
    el.append(typeof c === 'string' ? document.createTextNode(c) : c);
  }
  return el;
}

const BOT_ICON = `<svg viewBox="0 0 32 32" width="28" height="28" aria-hidden="true">
  <defs><linearGradient id="pkag" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#88c2ff"/><stop offset="1" stop-color="#1e62d0"/></linearGradient></defs>
  <rect x="4" y="6" width="24" height="20" rx="5" fill="url(#pkag)" stroke="#0e3a8a" stroke-width="1.4"/>
  <rect x="8" y="10" width="16" height="10" rx="2.5" fill="#e8f3ff"/>
  <circle cx="12.5" cy="15" r="1.9" fill="#0e3a8a"/>
  <circle cx="19.5" cy="15" r="1.9" fill="#0e3a8a"/>
  <path d="M12.5 22.8h7" stroke="#fff" stroke-width="1.7" stroke-linecap="round"/>
  <circle cx="16" cy="3.5" r="1.8" fill="#ffd23a" stroke="#9b7000" stroke-width=".9"/>
</svg>`;

function detectLang(q) {
  if (/[\u0980-\u09FF]/.test(q)) return 'bn';
  if (/\b(kemon|tumi|amar|tomar|tar|koro|kothay|bhalo|bangla|gaan|chalao|shono|bol|bolo|dekhaw|kache|ache|somporke|porichoy|dorkar|kaj)\b/i.test(q)) {
    return 'bn-roman';
  }
  return 'en';
}

function sendRadio(action, station) {
  if (typeof window.pkRadio === 'function') window.pkRadio(action, station);
  else {
    try { window.parent.postMessage({ kz: 'radio', action, station }, location.origin); } catch (_) { /* ignore */ }
  }
}

// Stem/substring intent keywords (catches singular, plural, and common typos cleanly)
const INTENT_KEYWORDS = [
  {
    id: 'certs',
    stems: ['cert', 'certif', 'certificate', 'certificates', 'certification', 'certifications', 'badge', 'badges', 'credential', 'credentials', 'achiev', 'hackathon', 'nasa', 'deloitte', 'ibm', 'award', 'awards', 'forage'],
  },
  {
    id: 'skills',
    stems: ['skill', 'tech', 'stack', 'tool', 'language', 'know', 'good at', 'expertise', 'competenc', 'proficien', 'python', 'sql', 'power bi', 'powerbi', 'tableau', 'dax', 'duckdb', 'postgres', 'mysql', 'databricks', 'rag', 'llm', 'দক্ষতা', 'স্কিল'],
  },
  {
    id: 'experience',
    stems: ['experience', 'exp', 'intern', 'internship', 'zidio', 'worked', 'job', 'role', 'company', 'career', 'employment', 'trainee', 'অভিজ্ঞতা'],
  },
  {
    id: 'projects',
    stems: ['project', 'build', 'built', 'portfolio', 'warehouse', 'etl', 'aws', 'payment', 'car price', 'quarry', 'vektor', 'samadhan', 'plotiva', 'lego', 'dashboard', 'প্রজেক্ট', 'প্রোজেক্ট'],
  },
  {
    id: 'contact',
    stems: ['contact', 'email', 'mail', 'hire', 'hiring', 'reach', 'linkedin', 'github', 'resume', 'cv', 'phone', 'number', 'call', 'whatsapp', 'mobile', 'link', 'যোগাযোগ'],
  },
  {
    id: 'about',
    stems: ['who', 'about', 'bio', 'intro', 'profile', 'education', 'college', 'degree', 'cgpa', 'study', 'studied', 'school', 'graduate', 'background', 'nshm', 'makaut', 'howrah', 'motto', 'pradipta', 'somporke', 'porichoy', 'পরিচয়', 'সম্পর্কে'],
  },
];

function scoreIntent(text) {
  const clean = String(text || '').toLowerCase().replace(/[?!.,;:'"()\[\]{}]+/g, ' ').replace(/\s+/g, ' ').trim();
  const words = clean.split(' ');
  let best = { id: null, score: 0 };
  for (const intent of INTENT_KEYWORDS) {
    let score = 0;
    for (const stem of intent.stems) {
      if (stem.includes(' ') || /[\u0980-\u09FF]/.test(stem)) {
        if (clean.includes(stem)) score += 2;
      } else if (stem.length <= 3) {
        if (words.includes(stem)) score += 1;
      } else if (clean.includes(stem)) {
        score += 1;
      }
    }
    if (score > best.score) best = { id: intent.id, score };
  }
  if (!best.id && /\bpk\b/.test(clean)) return 'about';
  return best.id;
}

// Structured message helpers (declarative so the streaming engine can reveal text safely with zero tag flicker)
const T = (s) => ({ t: 'text', v: s });
const B = (s) => ({ t: 'b', v: s });
const L = (label, href) => ({ t: 'a', label, href });

function card(title, sections) {
  return { title, sections };
}

export default {
  id: 'assistant',
  title: 'PK Assistant',
  icon: 'about',
  size: [510, 550],
  minSize: [340, 360],
  single: true,
  resizable: true,
  mount(root, ctx) {
    root.className = 'app-assistant';
    let cssLink = document.querySelector('link[data-pk-asst-css]');
    if (!cssLink) {
      cssLink = h('link', { rel: 'stylesheet', href: new URL('./assistant.css?v=24', import.meta.url).href, 'data-pk-asst-css': '1' });
      document.head.appendChild(cssLink);
    }

    let expanded = false;
    let activeStream = null;

    const expandBtn = h('button', {
      class: 'xp-btn pa-exp-btn',
      type: 'button',
      title: 'Expand / restore chat view',
      text: 'Expand ⤢',
      onclick: () => {
        expanded = !expanded;
        root.classList.toggle('is-expanded', expanded);
        expandBtn.textContent = expanded ? 'Compact ⤡' : 'Expand ⤢';
      },
    });

    const head = h('header', { class: 'pa-head' },
      h('span', { class: 'pa-avatar', html: BOT_ICON }),
      h('div', { class: 'pa-head-txt' },
        h('div', { class: 'pa-title', text: 'PK Assistant' }),
        h('div', { class: 'pa-sub', text: 'English · বাংলা · Banglish · Text-only companion' })),
      expandBtn);

    const chips = h('div', { class: 'pa-chips', role: 'group', 'aria-label': 'Quick prompts' });
    const log = h('div', { class: 'pa-log xp-scroll', role: 'log', 'aria-live': 'polite' });
    const input = h('input', {
      class: 'xp-input pa-input',
      type: 'text',
      placeholder: 'Ask about PK, skills, certificates, projects, or "play radio"…',
      maxlength: '300',
      'aria-label': 'Ask PK Assistant',
    });
    const sendBtn = h('button', { class: 'xp-btn default pa-send', type: 'submit', text: 'Send' });
    const form = h('form', { class: 'pa-compose' }, input, sendBtn);

    root.append(head, chips, log, form);

    function smartScroll() {
      const dist = log.scrollHeight - log.scrollTop - log.clientHeight;
      if (dist < 110) log.scrollTop = log.scrollHeight;
    }

    function addUserMsg(text) {
      log.append(h('div', { class: 'pa-msg pa-user' }, h('div', { class: 'pa-bubble', text })));
      log.scrollTop = log.scrollHeight;
    }

    function finishActiveStream() {
      if (activeStream) {
        activeStream.finish();
        activeStream = null;
      }
    }

    // Stream structured card safely: creates real DOM nodes and reveals text word-by-word with a blinking cursor
    function streamBotCard(spec) {
      finishActiveStream();
      const body = h('div', { class: 'pa-bubble' });
      const msg = h('div', { class: 'pa-msg pa-bot' }, body);
      log.append(msg);
      log.scrollTop = log.scrollHeight;

      const cursor = h('span', { class: 'pa-cursor', 'aria-hidden': 'true', text: '▌' });
      // Animated typing dots first (~180 ms)
      const dots = h('span', { class: 'pa-dots', 'aria-label': 'Typing' }, h('i'), h('i'), h('i'));
      body.append(dots);

      // Build reveal queue of { parent, token }
      const ops = [];
      const pushInline = (parent, parts) => {
        for (const p of (Array.isArray(parts) ? parts : [parts])) {
          if (typeof p === 'string') {
            p.split(/(\s+)/).filter(Boolean).forEach((w) => ops.push(() => parent.append(document.createTextNode(w))));
          } else if (p && p.t === 'text') {
            p.v.split(/(\s+)/).filter(Boolean).forEach((w) => ops.push(() => parent.append(document.createTextNode(w))));
          } else if (p && p.t === 'b') {
            const b = h('b');
            ops.push(() => parent.append(b));
            p.v.split(/(\s+)/).filter(Boolean).forEach((w) => ops.push(() => b.append(document.createTextNode(w))));
          } else if (p && p.t === 'a') {
            const a = h('a', { class: 'pa-link', href: p.href, target: '_blank', rel: 'noopener noreferrer', text: p.label });
            ops.push(() => parent.append(a));
          }
        }
      };

      const startTimer = setTimeout(() => {
        dots.remove();
        if (spec.title) {
          const headEl = h('div', { class: 'pa-lead' });
          body.append(headEl);
          pushInline(headEl, [T(spec.title)]);
        }
        for (const sec of (spec.sections || [])) {
          if (sec.note) {
            const n = h('div', { class: 'pa-note' });
            ops.push(() => body.append(n));
            pushInline(n, [T(sec.note)]);
          }
          if (sec.text) {
            const p = h('div', { class: 'pa-p' });
            ops.push(() => body.append(p));
            pushInline(p, sec.text);
          }
          if (sec.heading || sec.items) {
            const secEl = h('div', { class: 'pa-sec' });
            ops.push(() => body.append(secEl));
            if (sec.heading) {
              const sh = h('div', { class: 'pa-sec-h' });
              ops.push(() => secEl.append(sh));
              pushInline(sh, [T(sec.heading)]);
            }
            if (sec.items && sec.items.length) {
              const ul = h('ul', { class: 'pa-ul' });
              ops.push(() => secEl.append(ul));
              for (const item of sec.items) {
                const li = h('li');
                ops.push(() => ul.append(li));
                pushInline(li, item);
              }
            }
          }
        }

        let i = 0;
        let done = false;
        const tick = setInterval(() => {
          if (done) return;
          // Emit 2 word-ops per 20ms tick for crisp, natural speed
          for (let step = 0; step < 2 && i < ops.length; step++) {
            ops[i++]();
          }
          cursor.remove();
          body.append(cursor);
          smartScroll();
          if (i >= ops.length) {
            done = true;
            clearInterval(tick);
            cursor.remove();
            if (activeStream === ctrl) activeStream = null;
          }
        }, 20);

        ctrl._tick = tick;
        ctrl._runRest = () => {
          done = true;
          clearInterval(tick);
          while (i < ops.length) ops[i++]();
          cursor.remove();
        };
      }, 180);

      const ctrl = {
        _tick: 0,
        _runRest: null,
        finish() {
          clearTimeout(startTimer);
          if (ctrl._runRest) ctrl._runRest();
          else { dots.remove(); cursor.remove(); }
        },
      };
      activeStream = ctrl;
    }

    function buildReply(raw) {
      const q = String(raw || '').trim();
      const lower = q.toLowerCase();
      const lang = detectLang(q);

      // Direct XP room & radio actions
      if (/\bstop\s+radio\b|\bradio\s+off\b|\bturn\s+off\s+radio\b/.test(lower)) {
        sendRadio('toggle');
        return card('', [{ text: [T('Toggled the 3D Room FM Boombox Radio.')] }]);
      }
      if (/bengali\s*(radio|fm|song|music)|bangla\s*(radio|fm|gaan)/.test(lower)) {
        sendRadio('play', 'bengali');
        return card('', [{
          text: [T(lang === 'bn' ? 'বাংলা FM রেডিও চালু করে দিয়েছি। আরাম করে শুনুন!' : lang === 'bn-roman' ? 'Bangla FM radio chalu kore diyechi! Enjoy koro.' : 'Tuned the 3D Room Boombox to Bengali FM (Sangeet Bangla nostalgia).')],
        }]);
      }
      if (/hindi\s*(radio|fm|song|music)/.test(lower)) {
        sendRadio('play', 'hindi');
        return card('', [{ text: [T('Tuned the 3D Room Boombox to Hindi FM (90s Nostalgia · Saloon & Driving Classics).')] }]);
      }
      if (/english\s*(radio|fm|song|music)/.test(lower)) {
        sendRadio('play', 'english');
        return card('', [{ text: [T('Tuned the 3D Room Boombox to English FM.')] }]);
      }
      if (/\b(play\s+radio|turn\s+on\s+radio|open\s+radio|radio)\b/.test(lower)) {
        sendRadio('toggle');
        return card('', [{
          text: [T(lang === 'bn-roman' ? 'Room er FM radio toggle kore diyechi! Niche pill bar theke station change koro.' : 'Toggled the 3D Room FM Boombox Radio. Switch Bengali, Hindi, or English on the tuner bar.')],
        }]);
      }
      if (/open\s+(my\s+)?music|play\s+music|late.?night\s+desk/.test(lower)) {
        ctx.openApp('music');
        return card('', [{ text: [T("Opened My Music (PK's Late-Night Desk) — 22 songs organized by folder.")] }]);
      }
      if (/open\s+(terminal|cmd|command\s+prompt)/.test(lower)) {
        ctx.openApp('terminal');
        return card('', [{ text: [T('Opened Command Prompt (C:\\Users\\Pradipta>). Try typing "help" or "matrix".')] }]);
      }
      if (/open\s+(resume|cv)/.test(lower)) {
        ctx.openApp('resume');
        return card('', [{ text: [T("Opened Pradipta's Resume window.")] }]);
      }

      const intent = scoreIntent(q);

      if (intent === 'certs') {
        return card('Certifications & Achievements', [{
          items: [
            [B('Data Analytics Job Simulation'), T(' — Deloitte (Forage), Jul 2025')],
            [B('Global Hackathon Participant'), T(' — NASA International Space Apps Challenge, Oct 2024')],
            [B('AWS Academy Graduate'), T(' — Data Engineering Training, Feb 2024')],
            [B('Python for Data Science'), T(' — IBM, Oct 2023')],
          ],
        }]);
      }

      if (intent === 'skills') {
        const title = lang === 'bn' ? 'প্রদীপ্ত খানের স্কিল ও টেক স্ট্যাক' : lang === 'bn-roman' ? 'Pradipta-r Core Skills & Stack' : 'Technical Skills';
        return card(title, [
          { heading: 'Data Analytics & BI', items: [[T('SQL, Power BI (DAX, Power Query), Tableau, Excel (Pivot Tables, XLOOKUP), KPI Reporting, Data Visualization')]] },
          { heading: 'Python & ML', items: [[T('Python (Pandas, NumPy, Scikit-learn, Plotly), Data Cleaning, EDA, Statistical Analysis, Regression, Decision Trees, Predictive Modeling')]] },
          { heading: 'Databases & Modeling', items: [[T('SQL Server, MySQL, PostgreSQL, Joins, CTEs, Window Functions, Stored Procedures, Star Schema, Dimensional & ER Modeling, Normalization')]] },
          { heading: 'Cloud & Data Engineering', items: [[T('AWS (S3, Lambda, Glue, Athena, EC2), Databricks, ETL Pipelines, Medallion Architecture (Bronze, Silver, Gold)')]] },
          { heading: 'AI & LLM Technologies', items: [[T('LLMs, Prompt Engineering, RAG, Agentic AI Workflows')]] },
        ]);
      }

      if (intent === 'experience') {
        return card('Experience', [{
          heading: 'Data Science & Analytics Intern — ZIDIO Development (Aug 2024 – Nov 2024)',
          items: [
            [T('Cleaned and preprocessed '), B('5,000+ structured records'), T(' with Python (Pandas, NumPy), driving a '), B('23% improvement'), T(' in downstream data quality metrics.')],
            [T('Built a '), B('Scikit-learn Linear Regression'), T(' model backed by statistical EDA, achieving a '), B('0.91 R² score'), T(' on validation data.')],
          ],
        }]);
      }

      if (intent === 'projects') {
        return card('Selected Projects', [
          {
            heading: 'Data Engineering & Analytics',
            items: [
              [B('End-to-End SQL Data Warehousing & Analytics'), T(' — SQL Server, T-SQL, Medallion Architecture ('), B('250,000+ CRM/ERP records'), T(', star schema, 13+ scripts).')],
              [B('AWS ETL Pipeline'), T(' — Event-driven serverless pipeline using S3, Lambda, Glue, Athena, and IAM.')],
              [B('Payment Failure Diagnostics Dashboard'), T(' — SQL & Power BI (6 SQL scripts across 4 financial-service categories).')],
              [B('Car Price Predictor'), T(' — Python, Scikit-learn, Flask REST API on Render (10,000+ records).')],
            ],
          },
          {
            heading: 'Web & AI Builds',
            items: [
              [L('Quarry (vektor-studio)', 'https://github.com/pradipta2005/vektor-studio'), T(' — Lakehouse & AI Workbench')],
              [L('Samadhan Setu', 'https://samadhan-setu-topaz.vercel.app'), T(' — Multilingual Civic Portal')],
              [L('Plotiva', 'https://plotiva-v2.streamlit.app'), T(' — No-code AutoML Platform')],
              [L('LEGO Set Explorer', 'https://github.com/pradipta2005/LEGO-Set-Explorer'), T(' — MySQL + Power BI')],
            ],
          },
        ]);
      }

      if (intent === 'contact') {
        const phoneAsked = /\b(phone|number|mobile|call|whatsapp)\b/i.test(q);
        return card('Contact & Links', [{
          note: phoneAsked ? 'For privacy, no personal phone number is shared here. Please reach out via email or the links below:' : undefined,
          items: [
            [T('Email: '), L('pradiptakhan005@gmail.com', 'mailto:pradiptakhan005@gmail.com')],
            [T('GitHub: '), L('github.com/pradipta2005', 'https://github.com/pradipta2005')],
            [T('LinkedIn: '), L('linkedin.com/in/pradipta-khan', 'https://linkedin.com/in/pradipta-khan')],
            [T('Portfolio: '), L('pradiptakhan.engineer', 'https://pradiptakhan.engineer')],
          ],
        }]);
      }

      if (intent === 'about') {
        const intro = lang === 'bn'
          ? 'প্রদীপ্ত খান (PK) — হাওড়া, পশ্চিমবঙ্গ থেকে B.Tech CSE (Data Science)। মূল মন্ত্র: "Be Happy & Kind"।'
          : lang === 'bn-roman'
            ? 'Pradipta Khan (PK) — Howrah, West Bengal theke B.Tech CSE (Data Science). Motto: "Be Happy & Kind".'
            : 'Pradipta Khan (PK) — Data Science & Engineering graduate based in Howrah, West Bengal, India. Motto: "Be Happy & Kind".';
        return card('About Pradipta Khan', [
          { text: [T(intro)] },
          {
            heading: 'Education',
            items: [
              [B('B.Tech CSE (Data Science)'), T(' — NSHM Knowledge Campus, Durgapur (MAKAUT), 2022–2026 | '), B('CGPA: 7.91')],
              [B('Higher Secondary (Class XII, WBCHSE, 2022):'), T(' 92.6%')],
              [B('Secondary (Class X, WBBSE, 2020):'), T(' 84.45%')],
            ],
          },
        ]);
      }

      if (lang === 'bn') {
        return card('', [{ text: [T('আপনি প্রদীপ্তর স্কিল, প্রোজেক্ট, অভিজ্ঞতা, সার্টিফিকেট বা যোগাযোগ সম্পর্কে জানতে পারেন — অথবা লিখুন "play Bengali radio" / "open terminal"।')] }]);
      }
      if (lang === 'bn-roman') {
        return card('', [{ text: [T('Tumi Pradipta-r skills, projects, experience, certificates ba contact jiggesh korte paro — ba likhte paro "play Bengali radio" / "open music".')] }]);
      }
      return card('', [{ text: [T('I can share Pradipta\'s skills, experience, projects, certificates, or contact links. You can also try "play Bengali radio", "open music", "open terminal", or "open resume".')] }]);
    }

    function send(text) {
      const q = String(text || '').trim();
      if (!q) return;
      finishActiveStream();
      addUserMsg(q);
      streamBotCard(buildReply(q));
    }

    [
      ['Skills', 'What are the skills he has?'],
      ['Projects', 'Show me his projects'],
      ['Experience', 'Tell me about his experience'],
      ['Certificates', 'Show certificates'],
      ['About PK', 'Tell me about Pradipta'],
      ['Play Radio', 'Play radio'],
    ].forEach(([label, prompt]) => {
      chips.append(h('button', { class: 'pa-chip', type: 'button', text: label, onclick: () => send(prompt) }));
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const v = input.value;
      input.value = '';
      send(v);
    });

    streamBotCard(card('', [{
      text: [T('Hi, I\'m '), B('PK Assistant'), T('. Ask me about Pradipta Khan\'s skills, ZIDIO internship, projects, certificates, or contact links — in English, বাংলা, or Banglish.')],
    }]));

    if (ctx.args && ctx.args.prompt) {
      setTimeout(() => send(ctx.args.prompt), 260);
    }
    setTimeout(() => input.focus({ preventScroll: true }), 80);

    return {
      unmount() { finishActiveStream(); },
      onArgs(a) {
        if (a && a.prompt) send(a.prompt);
      },
      onFocus() {
        input.focus({ preventScroll: true });
      },
    };
  },
};
