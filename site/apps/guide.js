// PK XP: Command Guide — authentic Windows XP Help and Support Center reference
// with interactive "Try" buttons for Run, Command Prompt, PK Assistant, and Easter Eggs.

function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'text') el.textContent = v;
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  for (const c of kids.flat()) {
    if (c == null || c === false) continue;
    el.append(typeof c === 'string' ? document.createTextNode(c) : c);
  }
  return el;
}

function sendRadio(action, station) {
  if (typeof window.pkRadio === 'function') window.pkRadio(action, station);
  else {
    try { window.parent.postMessage({ kz: 'radio', action, station }, location.origin); } catch (_) { /* ignore */ }
  }
}

export default {
  id: 'guide',
  title: 'Command Guide — Help & Support',
  icon: 'about',
  size: [600, 470],
  minSize: [360, 320],
  single: true,
  resizable: true,
  mount(root, ctx) {
    root.className = 'app-guide';
    if (!document.querySelector('link[data-pk-guide-css]')) {
      document.head.appendChild(h('link', {
        rel: 'stylesheet',
        href: new URL('./guide.css?v=24', import.meta.url).href,
        'data-pk-guide-css': '1',
      }));
    }

    const runCmd = (c) => {
      if (typeof window.pkRun === 'function') window.pkRun(c);
      else ctx.openApp('run');
    };
    const termCmd = (c) => ctx.openApp('terminal', { cmd: c });
    const askPk = (q) => ctx.openApp('assistant', { prompt: q });
    const openExt = (u) => window.open(u, '_blank', 'noopener,noreferrer');
    const bsod = () => {
      if (typeof window.pkTriggerBSOD === 'function') window.pkTriggerBSOD();
      else termCmd('bsod');
    };

    const TABS = [
      {
        id: 'run',
        label: 'Run Dialog',
        intro: 'Open Start → Run… and type any command below, or click Try to launch it right away.',
        rows: [
          { cmd: 'cmd', desc: 'Open Command Prompt (C:\\Users\\Pradipta>).', go: () => runCmd('cmd') },
          { cmd: 'pk / agent', desc: 'Open PK Assistant companion chat.', go: () => runCmd('pk') },
          { cmd: 'radio', desc: 'Toggle the 3D Room FM boombox radio ON/OFF.', go: () => runCmd('radio') },
          { cmd: 'music', desc: "Open My Music (PK's Late-Night Desk, 22 tracks).", go: () => runCmd('music') },
          { cmd: 'resume', desc: 'Open My Resume with downloadable PDF.', go: () => runCmd('resume') },
          { cmd: 'github', desc: 'Open github.com/pradipta2005 in a new tab.', go: () => openExt('https://github.com/pradipta2005') },
          { cmd: 'linkedin', desc: 'Open LinkedIn profile in a new tab.', go: () => openExt('https://www.linkedin.com/in/pradipta-khan') },
          { cmd: 'portfolio', desc: 'Open pradiptakhan.engineer in a new tab.', go: () => openExt('https://pradiptakhan.engineer') },
          { cmd: 'matrix', desc: 'Launch Command Prompt with matrix rain.', go: () => runCmd('matrix') },
          { cmd: 'bsod', desc: 'Harmless Windows XP Blue Screen parody (Esc or click closes).', go: bsod },
        ],
      },
      {
        id: 'cmd',
        label: 'Command Prompt',
        intro: 'Authentic XP terminal commands with ↑ / ↓ history and Tab autocomplete.',
        rows: [
          { cmd: 'help', desc: 'Print the two-column command reference table.', go: () => termCmd('help') },
          { cmd: 'whoami', desc: 'Show Pradipta Khan (PK) bio & motto.', go: () => termCmd('whoami') },
          { cmd: 'skills', desc: 'Display Python, SQL, BI, AWS & AI tech stack.', go: () => termCmd('skills') },
          { cmd: 'projects', desc: 'List flagship Data & AI builds with clickable links.', go: () => termCmd('projects') },
          { cmd: 'ask <question>', desc: 'Open PK Assistant and send your question automatically.', go: () => termCmd('ask What are the skills he has') },
          { cmd: 'play bengali', desc: 'Switch the 3D Room FM radio to Bengali nostalgia.', go: () => sendRadio('play', 'bengali') },
          { cmd: 'play hindi', desc: 'Switch the 3D Room FM radio to 90s Hindi classics.', go: () => sendRadio('play', 'hindi') },
          { cmd: 'play english', desc: 'Switch the 3D Room FM radio to English favorites.', go: () => sendRadio('play', 'english') },
          { cmd: 'motto', desc: 'Print "Be Happy & Kind" inside an ASCII box.', go: () => termCmd('motto') },
          { cmd: 'date', desc: 'Display the current system date.', go: () => termCmd('date') },
          { cmd: 'clear', desc: 'Clear terminal output history.', go: () => termCmd('clear') },
          { cmd: 'exit', desc: 'Close the Command Prompt window.', go: () => ctx.openApp('terminal') },
        ],
      },
      {
        id: 'assistant',
        label: 'PK Assistant',
        intro: 'Text-only bilingual companion (English, বাংলা, and Banglish). Click Try to send a prompt.',
        rows: [
          { cmd: '"What are the skills he has"', desc: 'Categorized Analytics, Python/ML, SQL, Cloud & AI stack.', go: () => askPk('What are the skills he has') },
          { cmd: '"certificates"', desc: 'Deloitte, NASA Space Apps, AWS Academy & IBM highlights.', go: () => askPk('certificates') },
          { cmd: '"ZIDIO experience"', desc: 'Data Science & Analytics Internship impact metrics.', go: () => askPk('ZIDIO experience') },
          { cmd: '"show projects"', desc: 'Data warehouse, ETL, Payment BI, Car Price & AI builds.', go: () => askPk('show projects') },
          { cmd: '"play Hindi radio"', desc: 'Triggers the 3D Room FM boombox directly from chat.', go: () => askPk('play Hindi radio') },
          { cmd: '"tar skill ki?"', desc: 'Romanized Bengali (Banglish) auto-detection example.', go: () => askPk('tar skill ki?') },
        ],
      },
      {
        id: 'eggs',
        label: 'Easter Eggs',
        intro: 'Small hidden touches tucked around the desktop and taskbar.',
        rows: [
          { cmd: 'matrix', desc: 'Toggle green falling-character rain inside Command Prompt.', go: () => termCmd('matrix') },
          { cmd: 'bsod', desc: 'ERROR_LATE_NIGHT_COFFEE_EMPTY — harmless XP parody screen.', go: bsod },
          { cmd: '↑ ↑ ↓ ↓ ← → ← → B A', desc: 'Konami code anywhere on the desktop for a taskbar sparkle & balloon.', go: () => ctx.openApp('welcome') },
          { cmd: 'Dbl-click Clock', desc: 'Shows a late-night status reminder from Howrah in the system tray.', go: () => { const c = document.querySelector('#taskbar .clock'); if (c) c.dispatchEvent(new MouseEvent('dblclick', { bubbles: true })); } },
          { cmd: 'Dbl-click Start', desc: 'Shows a hidden PK XP motto balloon tip.', go: () => { const s = document.getElementById('start'); if (s) s.dispatchEvent(new MouseEvent('dblclick', { bubbles: true })); } },
        ],
      },
    ];

    let activeId = (ctx.args && TABS.some((t) => t.id === ctx.args.tab)) ? ctx.args.tab : 'run';

    const head = h('header', { class: 'gd-head' },
      h('span', { class: 'gd-badge', 'aria-hidden': 'true', text: '?' }),
      h('div', {},
        h('div', { class: 'gd-title', text: 'PK XP Command Guide' }),
        h('div', { class: 'gd-sub', text: 'Shortcuts, terminal commands, PK Assistant prompts & hidden Easter eggs' })));

    const tabBar = h('nav', { class: 'gd-tabs', role: 'tablist', 'aria-label': 'Command Guide sections' });
    const body = h('div', { class: 'gd-body xp-scroll', role: 'tabpanel' });
    const foot = h('footer', { class: 'gd-foot' },
      h('span', { text: 'Tip: Run → guide or CMD → guide opens this window anytime.' }),
      h('span', { text: 'Be Happy & Kind' }));

    function render() {
      tabBar.textContent = '';
      body.textContent = '';
      const tab = TABS.find((t) => t.id === activeId) || TABS[0];
      for (const t of TABS) {
        const btn = h('button', {
          type: 'button',
          role: 'tab',
          class: 'gd-tab' + (t.id === tab.id ? ' active' : ''),
          'aria-selected': String(t.id === tab.id),
          text: t.label,
          onclick: () => { activeId = t.id; ctx.sound('click'); render(); },
        });
        tabBar.append(btn);
      }
      body.append(h('p', { class: 'gd-intro', text: tab.intro }));
      const list = h('div', { class: 'gd-list' });
      for (const r of tab.rows) {
        list.append(h('div', { class: 'gd-row' },
          h('code', { class: 'gd-cmd', text: r.cmd }),
          h('span', { class: 'gd-desc', text: r.desc }),
          h('button', {
            type: 'button',
            class: 'xp-btn gd-try',
            text: 'Try',
            onclick: () => { ctx.sound('click'); r.go(); },
          })));
      }
      body.append(list);
    }

    root.append(head, tabBar, body, foot);
    render();
    return {};
  },
};
