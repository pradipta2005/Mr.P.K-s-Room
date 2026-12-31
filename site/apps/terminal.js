// PK XP: Command Prompt (cmd.exe) — authentic XP-style terminal with history, tab complete,
// project/skills commands, room FM radio bridge, matrix rain overlay, and BSOD parody trigger.
const PROMPT = 'C:\\Users\\Pradipta>';
const COMMANDS = ['help', 'guide', 'whoami', 'skills', 'projects', 'ask', 'pk', 'play', 'motto', 'date', 'time', 'clear', 'cls', 'matrix', 'bsod', 'exit'];

function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'text') el.textContent = v;
    else if (k === 'html') el.innerHTML = v;
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  for (const c of kids.flat()) {
    if (c == null || c === false) continue;
    el.append(typeof c === 'string' ? document.createTextNode(c) : c);
  }
  return el;
}

export default {
  id: 'terminal',
  title: 'Command Prompt',
  icon: 'folder',
  size: [680, 440],
  minSize: [380, 260],
  single: true,
  resizable: true,
  mount(root, ctx) {
    root.className = 'app-terminal';
    let cssLink = document.querySelector('link[data-pk-term-css]');
    if (!cssLink) {
      cssLink = h('link', { rel: 'stylesheet', href: new URL('./terminal.css?v=24', import.meta.url).href, 'data-pk-term-css': '1' });
      document.head.appendChild(cssLink);
    }

    const out = h('div', { class: 'tm-out', role: 'log', 'aria-live': 'polite' });
    const input = h('input', {
      class: 'tm-in',
      type: 'text',
      autocomplete: 'off',
      autocapitalize: 'off',
      spellcheck: 'false',
      'aria-label': 'Command Prompt input',
    });
    const form = h('form', { class: 'tm-prompt-row' }, h('span', { class: 'tm-ps', text: PROMPT }), input);
    const screen = h('div', { class: 'tm-screen xp-scroll' }, out, form);
    const matrixCanvas = h('canvas', { class: 'tm-matrix', hidden: true, 'aria-hidden': 'true' });
    const guideBtn = h('button', {
      type: 'button',
      class: 'tm-guide-btn',
      text: '? Guide',
      title: 'Open interactive Command Guide',
    });
    guideBtn.addEventListener('click', () => ctx.openApp('guide', { tab: 'cmd' }));
    guideBtn.style.cssText = 'position:absolute;top:6px;right:8px;z-index:3;padding:2px 7px;font:bold 11px Tahoma,sans-serif;cursor:pointer;color:#d6e6ff;background:#183d8a;border:1px solid #5d8ae0;border-radius:3px;opacity:.9;';
    root.style.position = 'relative';
    root.append(screen, guideBtn, matrixCanvas);

    const history = [];
    let hIdx = 0;
    let matrixTimer = 0;
    let matrixOn = false;

    const scrollEnd = () => { screen.scrollTop = screen.scrollHeight; };
    const print = (text, cls = '') => {
      out.append(h('div', { class: 'tm-line' + (cls ? ' ' + cls : ''), text }));
      scrollEnd();
    };
    const printNode = (node, cls = '') => {
      out.append(h('div', { class: 'tm-line' + (cls ? ' ' + cls : '') }, node));
      scrollEnd();
    };
    const printLink = (label, href, note = '') => {
      const row = h('div', {},
        h('span', { text: '  ' + label + ' — ' }),
        h('a', { class: 'tm-link', href, target: '_blank', rel: 'noopener noreferrer', text: href.replace(/^https?:\/\//, '') }),
        note ? h('span', { class: 'tm-dim', text: '  ' + note }) : null);
      printNode(row);
    };

    function stopMatrix() {
      if (!matrixOn) return;
      matrixOn = false;
      clearInterval(matrixTimer);
      matrixTimer = 0;
      matrixCanvas.hidden = true;
      input.focus({ preventScroll: true });
    }

    function startMatrix() {
      matrixOn = true;
      matrixCanvas.hidden = false;
      const w = Math.max(200, root.clientWidth);
      const ht = Math.max(150, root.clientHeight);
      matrixCanvas.width = w;
      matrixCanvas.height = ht;
      const g = matrixCanvas.getContext('2d');
      const cols = Math.floor(w / 14);
      const drops = Array(cols).fill(1);
      const chars = '01PKXPDATAISQLPYTHONAWSBEHAPPYKINDঅআইঈউঊকখগঘ';
      g.fillStyle = '#000';
      g.fillRect(0, 0, w, ht);
      matrixTimer = setInterval(() => {
        g.fillStyle = 'rgba(0, 0, 0, 0.08)';
        g.fillRect(0, 0, w, ht);
        g.fillStyle = '#33ff66';
        g.font = '13px Consolas, "Courier New", monospace';
        for (let i = 0; i < drops.length; i++) {
          const ch = chars[Math.floor(Math.random() * chars.length)];
          g.fillText(ch, i * 14, drops[i] * 14);
          if (drops[i] * 14 > ht && Math.random() > 0.975) drops[i] = 0;
          drops[i]++;
        }
      }, 48);
    }

    function toggleMatrix() {
      if (matrixOn) stopMatrix();
      else startMatrix();
    }

    function sendRadio(action, station) {
      if (typeof window.pkRadio === 'function') window.pkRadio(action, station);
      else {
        try { window.parent.postMessage({ kz: 'radio', action, station }, location.origin); } catch (_) { /* ignore */ }
      }
    }

    function run(raw) {
      const line = String(raw || '').trim();
      print(`${PROMPT} ${line}`, 'tm-echo');
      if (!line) return;
      history.push(line);
      hIdx = history.length;

      const lower = line.toLowerCase();
      const [cmd, ...rest] = lower.split(/\s+/);
      const arg = line.slice(cmd.length).trim();

      if (cmd === 'help' || cmd === '?') {
        print('Available commands:', 'tm-accent');
        const rows = [
          ['help', 'Show this command list'],
          ['guide', 'Open interactive Command Guide window'],
          ['whoami', 'About Pradipta Khan (PK)'],
          ['skills', 'Core technical stack'],
          ['projects', 'Flagship Data & AI builds'],
          ['ask <q>', 'Open PK Assistant (pre-fill question)'],
          ['pk', 'Open PK Assistant'],
          ['play <st>', 'Play room FM: bengali | hindi | english'],
          ['radio', 'Toggle room FM radio ON/OFF'],
          ['music', 'Open My Music (PK\'s Late-Night Desk)'],
          ['resume', 'Open Resume window'],
          ['motto', 'Print the motto box'],
          ['date / time', 'Show system date & time'],
          ['matrix', 'Toggle falling matrix rain'],
          ['bsod', 'Harmless XP Blue Screen parody'],
          ['clear / cls', 'Clear terminal output'],
          ['exit', 'Close Command Prompt'],
        ];
        rows.forEach(([c, d]) => print(`  ${c.padEnd(14)} ${d}`));
      } else if (cmd === 'guide') {
        print('Opening Command Guide...', 'tm-accent');
        ctx.openApp('guide', { tab: 'cmd' });
      } else if (cmd === 'whoami') {
        print('Pradipta Khan (PK) — B.Tech CSE (Data Science), Howrah, West Bengal', 'tm-accent');
        print('Motto: "Be Happy & Kind"');
      } else if (cmd === 'skills') {
        print('Core Stack:', 'tm-accent');
        print('  Languages   : Python, SQL (DuckDB / PostgreSQL / MySQL), TypeScript');
        print('  Analytics   : Power BI, Tableau, EDA, Star Schema, Medallion DWH');
        print('  Cloud & Eng : AWS (S3, Lambda, Glue, Athena), FastAPI, Next.js 14, Docker');
        print('  ML & AI     : Scikit-learn, PyTorch, Gemini Flash, Multilingual NLP');
      } else if (cmd === 'projects') {
        print('Flagship Projects:', 'tm-accent');
        printLink('Quarry', 'https://github.com/pradipta2005/vektor-studio', '(Lakehouse & AI Workbench)');
        printLink('Samadhan Setu', 'https://samadhan-setu-topaz.vercel.app', '(Multilingual Civic Portal)');
        printLink('Plotiva', 'https://plotiva-v2.streamlit.app', '(No-code AutoML)');
        printLink('LEGO Set Explorer', 'https://github.com/pradipta2005/LEGO-Set-Explorer', '(MySQL + Power BI)');
        printLink('AWS Serverless ETL', 'https://github.com/pradipta2005/AWS-ETL-Pipeline', '(S3 · Lambda · Glue · Athena)');
      } else if (cmd === 'ask' || cmd === 'pk' || cmd === 'assistant') {
        print('Opening PK Assistant...', 'tm-accent');
        ctx.openApp('assistant', arg ? { prompt: arg } : undefined);
      } else if (cmd === 'play') {
        const st = (rest[0] || '').toLowerCase();
        if (['bengali', 'hindi', 'english'].includes(st)) {
          print(`Tuning room FM boombox to ${st.toUpperCase()}...`, 'tm-accent');
          sendRadio('play', st);
        } else {
          print('Usage: play bengali | play hindi | play english', 'tm-dim');
        }
      } else if (cmd === 'radio') {
        sendRadio('toggle');
        print('Toggled 3D Room FM Boombox Radio.', 'tm-accent');
      } else if (cmd === 'music') {
        ctx.openApp('music');
        print("Opened My Music (PK's Late-Night Desk).", 'tm-accent');
      } else if (cmd === 'resume' || cmd === 'cv') {
        ctx.openApp('resume');
        print('Opened Resume window.', 'tm-accent');
      } else if (cmd === 'motto') {
        print('+-----------------------+', 'tm-accent');
        print('|   Be Happy & Kind     |', 'tm-accent');
        print('+-----------------------+', 'tm-accent');
      } else if (cmd === 'date') {
        print(new Date().toLocaleDateString([], { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }));
      } else if (cmd === 'time') {
        print(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
      } else if (cmd === 'clear' || cmd === 'cls') {
        out.textContent = '';
      } else if (cmd === 'matrix') {
        toggleMatrix();
      } else if (cmd === 'bsod') {
        if (typeof window.pkTriggerBSOD === 'function') window.pkTriggerBSOD();
        else print('BSOD module unavailable.', 'tm-dim');
      } else if (cmd === 'exit') {
        ctx.close();
      } else {
        print(`'${line.slice(0, 48)}' is not recognized as an internal or external command.`, 'tm-err');
        print("Type 'help' to see available commands.", 'tm-dim');
      }
    }

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const v = input.value;
      input.value = '';
      run(v);
    });

    input.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (hIdx > 0) { hIdx--; input.value = history[hIdx]; }
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (hIdx < history.length - 1) { hIdx++; input.value = history[hIdx]; }
        else { hIdx = history.length; input.value = ''; }
      } else if (e.key === 'Tab') {
        e.preventDefault();
        const cur = input.value.trim().toLowerCase();
        if (!cur) return;
        const m = COMMANDS.find((c) => c.startsWith(cur));
        if (m) input.value = m + ' ';
      }
    });

    const onMatrixKey = (e) => {
      if (matrixOn) { e.preventDefault(); stopMatrix(); }
    };
    const onMatrixClick = () => { if (matrixOn) stopMatrix(); };
    addEventListener('keydown', onMatrixKey, true);
    matrixCanvas.addEventListener('click', onMatrixClick);
    screen.addEventListener('click', (e) => {
      if (e.target.tagName !== 'A') input.focus({ preventScroll: true });
    });

    // Boot banner
    print('PK XP Command Prompt [Version 5.1.2600]');
    print('(C) Copyright 2026 Pradipta Khan — Be Happy & Kind');
    print("Type 'help' to see available commands.\n", 'tm-dim');

    if (ctx.args && ctx.args.cmd) {
      setTimeout(() => run(ctx.args.cmd), 80);
    }
    setTimeout(() => input.focus({ preventScroll: true }), 80);

    return {
      unmount() {
        stopMatrix();
        removeEventListener('keydown', onMatrixKey, true);
      },
      onArgs(a) {
        if (a && a.cmd) run(a.cmd);
      },
      onFocus() {
        input.focus({ preventScroll: true });
      },
    };
  },
};
