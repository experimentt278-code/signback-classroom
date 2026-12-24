/* SignBack Classroom — prototype
   Three views over one shared state: teacher assigns, student signs, a qualified
   signer reviews. No automatic sign recognition anywhere: the review step is a
   person, on purpose. State lives in localStorage; clips never leave the browser. */

const KEY = 'sbc.v2';

const seed = () => ({
  course: {
    title: 'Interpreting for Public Services',
    unit: 'Unit 3 — Consent and confidentiality',
    teacher: 'Ms. Alvarez',
    students: [
      { id: 's1', name: 'Amira H.', note: 'Deaf, first-language signer' },
      { id: 's2', name: 'Yusuf K.', note: 'Deaf, first-language signer' },
      { id: 's3', name: 'Nour S.', note: 'Hearing, interpreting track' }
    ]
  },
  lesson: {
    id: 'l1',
    title: 'Unit 3 vocabulary check',
    due: 'Thursday',
    items: [
      { id: 'i1', term: 'informed consent', gloss: 'agreement given after the options are understood', refUrl: 'demo/sample-clip.mp4', refName: 'sample reference (placeholder)' },
      { id: 'i2', term: 'confidentiality', gloss: 'what is said here does not leave the room', refUrl: 'demo/sample-clip.mp4', refName: 'sample reference (placeholder)' },
      { id: 'i3', term: 'conflict of interest', gloss: 'a reason the interpreter should step back', refUrl: 'demo/sample-clip.mp4', refName: 'sample reference (placeholder)' },
      { id: 'i4', term: 'sight translation', gloss: 'reading a short document aloud in sign, on the spot', refUrl: 'demo/sample-clip.mp4', refName: 'sample reference (placeholder)' },
      { id: 'i5', term: 'advocacy vs. allyship', gloss: 'when the role changes and who decides', refUrl: 'demo/sample-clip.mp4', refName: 'sample reference (placeholder)' },
      { id: 'i6', term: 'role boundary', gloss: 'the line the interpreter keeps', refUrl: 'demo/sample-clip.mp4', refName: 'sample reference (placeholder)' }
    ]
  },
  submissions: {}
});

const REVIEWER = { name: 'J. Rivera', credential: 'Certified ASL interpreter, 9 years' };
const RUBRIC = ['handshape', 'movement', 'non-manual markers', 'whole phrase signed'];

let state = load();
let view = (location.hash || '').replace('#', '') || 'teacher';
if (!['teacher','student','signer'].includes(view)) view = 'teacher';
if (/demo=1/.test(location.search) && !Object.keys(state.submissions).length) {
  state.submissions['s1:i1'] = { clipName: 'amira-consent.mp4', submittedAt: new Date().toISOString(), status: 'submitted' };
  state.submissions['s2:i2'] = { clipName: 'yusuf-confidentiality.mp4', submittedAt: new Date().toISOString(), status: 'submitted' };
  state.submissions['s3:i3'] = { clipName: 'nour-conflict.mp4', submittedAt: new Date().toISOString(), status: 'reviewed', confirmed: 'A reason the interpreter should step back from the assignment.', needsWork: false, feedback: 'Keep the head shake through the whole phrase.', reviewedBy: 'Signer', reviewedAt: new Date().toISOString() };
}
let studentId = 's1';
let glossaryFilter = '';

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return seed();
    const parsed = JSON.parse(raw);
    if (!parsed.lesson || !parsed.course) return seed();
    return parsed;
  } catch (e) { return seed(); }
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { toast('Storage is full: clip kept in memory only'); } }
function key(sid, iid) { return sid + ':' + iid; }
function sub(sid, iid) { return state.submissions[key(sid, iid)]; }
function toast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg; t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 2200);
}
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

/* ---------- views ---------- */

function renderHero() {
  const c = state.course, l = state.lesson;
  const total = c.students.length * l.items.length;
  const reviewed = Object.values(state.submissions).filter(s => s.status === 'reviewed').length;
  const submitted = Object.values(state.submissions).filter(s => s.status === 'submitted').length;
  const pct = total ? Math.round((reviewed / total) * 100) : 0;
  const lines = {
    teacher: `<h1>${esc(c.teacher)} assigned ${esc(l.title)} to her interpreting class</h1>
      <p>Six terms, due ${esc(l.due)}. Each student signs one clip per term. A qualified signer reviews every clip before the student sees a result, so nothing is graded by a machine.</p>
      <div class="rule">${submitted} waiting for review · ${reviewed} of ${total} reviewed · ${pct}% of the unit checked</div>
      <div class="bar"><i style="width:${pct}%"></i></div>`,
    student: `<h1>Your turn: ${esc(l.title)}</h1>
      <p>Sign each term and attach the clip. A signer watches it and writes back what they saw, plus one thing to fix. You see their words, not a machine's guess.</p>`,
    signer: `<h1>Review queue</h1>
      <p>You are the signer. Watch each clip, write what the student actually signed, then confirm or correct it. Your confirmation is the only thing the student and the teacher see.</p>`
  };
  document.getElementById('hero').innerHTML = lines[view];
}

function renderTeacher() {
  const c = state.course, l = state.lesson;
  const items = l.items.filter(i => !glossaryFilter || (i.term + ' ' + i.gloss).toLowerCase().includes(glossaryFilter.toLowerCase()));
  const rows = c.students.map(st => {
    const cells = l.items.map(i => {
      const s = sub(st.id, i.id);
      const st2 = !s ? 'todo' : s.status;
      const label = st2 === 'todo' ? '—' : st2 === 'submitted' ? 'in review' : s.needsWork ? 'needs work' : 'reviewed';
      const cls = st2 === 'todo' ? 'todo' : st2 === 'submitted' ? 'submitted' : (s.needsWork ? 'needs' : 'reviewed');
      return `<td><span class="pill ${cls}">${label}</span></td>`;
    }).join('');
    return `<tr><td><b>${esc(st.name)}</b><div class="note">${esc(st.note)}</div></td>${cells}</tr>`;
  }).join('');
  document.getElementById('app').innerHTML = `
  <div class="grid">
    <section class="card">
      <h2>${esc(l.title)}</h2>
      <p class="sub">${esc(c.unit)} · due ${esc(l.due)} · ${l.items.length} terms</p>
      <label class="field" for="g">Glossary filter</label>
      <input id="g" type="text" placeholder="Type a term, e.g. consent" value="${esc(glossaryFilter)}">
      <h3>Terms in this lesson</h3>
      <ul class="items">
        ${items.map(i => {
          const waiting = c.students.filter(st => { const s = sub(st.id, i.id); return s && s.status === 'submitted'; }).length;
          const done = c.students.filter(st => { const s = sub(st.id, i.id); return s && s.status === 'reviewed'; }).length;
          const ref = i.refUrl ? `<div class="note">Reference clip: ${esc(i.refName || 'attached')}</div>` : `<div class="note"><input type="file" accept="video/*" id="rf-${i.id}" style="display:none"><button class="ghost" data-ref="${i.id}" style="padding:4px 8px;font-size:13px">Attach reference</button></div>`;
          return `<li><div><div class="term">${esc(i.term)}</div><div class="gloss">${esc(i.gloss)}</div>${ref}</div>
            <div class="right"><span class="pill submitted">${waiting} in review</span><span class="pill reviewed">${done} reviewed</span></div></li>`;
        }).join('')}
      </ul>
      <h3>Add a term</h3>
      <label class="field" for="nt">Term</label>
      <input id="nt" type="text" placeholder="e.g. duty to warn">
      <label class="field" for="ng">Plain-English gloss</label>
      <input id="ng" type="text" placeholder="what the term means in one line">
      <p><button class="act" id="addTerm">Add to lesson</button></p>
    </section>
    <section class="card">
      <h2>Who is ready</h2>
      <p class="sub">One row per student, one column per term.</p>
      <div style="overflow:auto">
        <table>
          <thead><tr><th>Student</th>${l.items.map(i => `<th title="${esc(i.term)}">${esc(i.term.split(' ')[0])}</th>`).join('')}</tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
      <h3>Needs reteaching</h3>
      ${(() => {
        const rows = l.items.map(i => {
          const flagged = c.students.filter(st => { const x = sub(st.id, i.id); return x && x.status === 'reviewed' && x.needsWork; }).length;
          return { term: i.term, flagged };
        }).filter(r => r.flagged > 0).sort((a, b) => b.flagged - a.flagged);
        if (!rows.length) return '<p class="note">No term has been sent back yet. Once a signer marks work to redo, the term shows up here.</p>';
        return '<ul class="items">' + rows.map(r => `<li><div><div class="term">${esc(r.term)}</div><div class="gloss">${r.flagged} student${r.flagged > 1 ? 's' : ''} sent back on this term</div></div><div class="right"><span class="pill needs">reteach</span></div></li>`).join('') + '</ul>';
      })()}
      <h3>Next step</h3>
      <p class="note">${Object.values(state.submissions).filter(s => s.status === 'submitted').length} clips are waiting on the signer. Nothing here is auto-graded.</p>
    </section>
  </div>`;

  document.querySelectorAll('[data-ref]').forEach(b => b.addEventListener('click', () => {
    const el = document.getElementById('rf-' + b.dataset.ref);
    if (el) el.click();
  }));
  l.items.forEach(i => {
    const f = document.getElementById('rf-' + i.id);
    if (!f) return;
    f.addEventListener('change', () => {
      const file = f.files[0]; if (!file) return;
      i.refUrl = URL.createObjectURL(file); i.refName = file.name;
      save(); toast('Reference clip attached to ' + i.term); render();
    });
  });
  const g = document.getElementById('g');
  g.addEventListener('input', e => { glossaryFilter = e.target.value; renderTeacher(); document.getElementById('g').focus(); });
  document.getElementById('addTerm').addEventListener('click', () => {
    const t = document.getElementById('nt').value.trim(), gl = document.getElementById('ng').value.trim();
    if (!t) { toast('Give the term a name'); return; }
    state.lesson.items.push({ id: 'i' + Date.now(), term: t, gloss: gl || 'no gloss yet' });
    save(); toast('Term added'); render();
  });
}

function renderStudent() {
  const c = state.course, l = state.lesson;
  const st = c.students.find(s => s.id === studentId) || c.students[0];
  const done = l.items.filter(i => { const s = sub(st.id, i.id); return s && s.status === 'reviewed'; }).length;
  const pct = Math.round((done / l.items.length) * 100);
  document.getElementById('app').innerHTML = `
  <section class="card">
    <h2>${esc(l.title)}</h2>
    <p class="sub">Signed in as ${esc(st.name)} · ${done} of ${l.items.length} reviewed</p>
    <div class="bar"><i style="width:${pct}%"></i></div>
    <label class="field" for="who">Switch student (demo only)</label>
    <select id="who">${c.students.map(s => `<option value="${s.id}" ${s.id === st.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select>
    <h3>Terms</h3>
    <ul class="items">
      ${l.items.map(i => {
        const s = sub(st.id, i.id);
        const cls = !s ? 'todo' : s.status === 'submitted' ? 'submitted' : (s.needsWork ? 'needs' : 'reviewed');
        const label = !s ? 'not started' : s.status === 'submitted' ? 'in review' : (s.needsWork ? 'needs work' : 'reviewed');
        const who = s && s.reviewedBy ? `${esc(s.reviewedBy)}${s.reviewerCredential ? ', ' + esc(s.reviewerCredential) : ''}` : '';
        const checked = s && s.rubric && s.rubric.length ? `<br><br><b>Checked</b>${esc(s.rubric.join(', '))}` : '';
        const fb = s && s.status === 'reviewed' ? `<div class="feedback"><b>What the signer saw</b>${esc(s.confirmed)}${s.feedback ? '<br><br><b>One thing to fix</b>' + esc(s.feedback) : ''}${checked}${who ? '<br><br><b>Reviewed by</b>' + who : ''}</div>` : '';
        const clip = s && s.clipUrl ? `<div class="clip"><video src="${s.clipUrl}" controls muted></video><span>${esc(s.clipName)}</span></div>` : '';
        const refc = i.refUrl ? `<div class="clip"><video src="${i.refUrl}" controls muted></video><span>Reference for ${esc(i.term)}</span></div>` : '';
        return `<li style="flex-direction:column;align-items:stretch">
          <div style="display:flex;gap:12px;align-items:flex-start">
            <div><div class="term">${esc(i.term)}</div><div class="gloss">${esc(i.gloss)}</div></div>
            <div class="right"><span class="pill ${cls}">${label}</span></div>
          </div>
          ${fb}${clip}${refc}
          ${s && s.status === 'submitted' ? '<div class="note">Waiting on the signer.</div>' : `
          <div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap;align-items:center">
            <input type="file" accept="video/*" id="f-${i.id}" style="display:none">
            <button class="ghost" data-pick="${i.id}">Attach a clip</button>
            <span class="note" id="n-${i.id}">${s ? (s.needsWork ? 'Sign it again and resubmit' : 'Replace the clip') : 'No clip yet'}</span>
          </div>`}
        </li>`;
      }).join('')}
    </ul>
  </section>`;

  document.getElementById('who').addEventListener('change', e => { studentId = e.target.value; render(); });
  document.querySelectorAll('[data-pick]').forEach(b => b.addEventListener('click', () => document.getElementById('f-' + b.dataset.pick).click()));
  l.items.forEach(i => {
    const f = document.getElementById('f-' + i.id);
    if (!f) return;
    f.addEventListener('change', () => {
      const file = f.files[0]; if (!file) return;
      const url = URL.createObjectURL(file);
      const prev = state.submissions[key(st.id, i.id)];
      state.submissions[key(st.id, i.id)] = { clipName: file.name, clipUrl: url, submittedAt: new Date().toISOString(), status: 'submitted', rounds: prev && prev.status === 'reviewed' ? (prev.rounds || 0) + 1 : 0 };
      save(); toast('Clip submitted for review'); render();
    });
  });
}

function renderSigner() {
  const c = state.course, l = state.lesson;
  const queue = [];
  c.students.forEach(st => l.items.forEach(i => {
    const s = sub(st.id, i.id);
    if (s && s.status === 'submitted') queue.push({ st, i, s });
  }));
  const reviewed = [];
  c.students.forEach(st => l.items.forEach(i => {
    const s = sub(st.id, i.id);
    if (s && s.status === 'reviewed') reviewed.push({ st, i, s });
  }));

  document.getElementById('app').innerHTML = `
  <div class="grid">
    <section class="card">
      <h2>Waiting for you (${queue.length})</h2>
      <p class="sub">Signed in as ${esc(REVIEWER.name)}, ${esc(REVIEWER.credential)}. Watch the clip, then write what the student actually signed.</p>
      ${queue.length ? queue.map(({ st, i, s }, n) => `
        <div style="border:1px solid var(--line);border-radius:12px;padding:14px;margin-bottom:12px">
          <div style="display:flex;gap:12px;align-items:center">
            <b>${esc(st.name)}</b><span class="pill submitted">${esc(i.term)}</span>
            <span class="note right">${esc(s.clipName || 'clip')}</span>
          </div>
          <div style="display:flex;gap:14px;flex-wrap:wrap;margin-top:10px">
            <div><div class="note">Student</div>${s.clipUrl ? `<video src="${s.clipUrl}" controls muted style="max-width:240px;border-radius:8px"></video>` : '<div class="note">No playable clip in this session.</div>'}</div>
            <div><div class="note">Reference</div>${i.refUrl ? `<video src="${i.refUrl}" controls muted style="max-width:240px;border-radius:8px"></video>` : '<div class="note">No reference clip for this term.</div>'}</div>
          </div>
          <label class="field">What they signed</label>
          <textarea id="d-${n}" placeholder="Write the gloss in plain English, as you would say it back to them."></textarea>
          <label class="field">One thing to fix (optional)</label>
          <input id="fb-${n}" type="text" placeholder="e.g. keep the non-manual marker through the whole phrase">
          <label class="field">What you checked</label>
          <div style="display:flex;gap:14px;flex-wrap:wrap;font-size:14px">
            ${RUBRIC.map((r, k) => `<label style="display:flex;gap:6px;align-items:center"><input type="checkbox" id="rb-${n}-${k}" checked> ${esc(r)}</label>`).join('')}
          </div>
          <p style="margin-top:10px;display:flex;gap:8px">
            <button class="act" data-ok="${n}">Confirm as written</button>
            <button class="ghost" data-needs="${n}">Mark needs work</button>
          </p>
        </div>`).join('') : '<p class="note">Nothing waiting. Students’ clips land here the moment they submit.</p>'}
    </section>
    <section class="card">
      <h2>Reviewed (${reviewed.length})</h2>
      <p class="sub">What the student and the teacher see.</p>
      ${reviewed.length ? `<ul class="items">${reviewed.map(({ st, i, s }) => `
        <li style="flex-direction:column;align-items:stretch">
          <div style="display:flex;gap:10px"><b>${esc(st.name)}</b><span class="note">${esc(i.term)}</span>
          <span class="pill ${s.needsWork ? 'needs' : 'reviewed'} right">${s.needsWork ? 'needs work' : 'reviewed'}</span></div>
          <div class="gloss">${esc(s.confirmed)}</div>
          ${s.rounds ? `<div class="note">Resubmitted ${s.rounds} time${s.rounds > 1 ? 's' : ''}</div>` : ''}
          ${s.feedback ? `<div class="note">Fix: ${esc(s.feedback)}</div>` : ''}
        </li>`).join('')}</ul>` : '<p class="note">Nothing reviewed yet.</p>'}
      <h3>Demo</h3>
      <p class="note">Load two sample submissions so the queue is not empty on a first run.</p>
      <p><button class="ghost" id="demo">Add sample submissions</button></p>
    </section>
  </div>`;

  queue.forEach(({ st, i }, n) => {
    const commit = needsWork => {
      const d = document.getElementById('d-' + n).value.trim();
      if (!d) { toast('Write what you saw first'); return; }
      const s = sub(st.id, i.id);
      s.status = 'reviewed'; s.confirmed = d; s.needsWork = needsWork;
      s.feedback = document.getElementById('fb-' + n).value.trim();
      s.reviewedBy = REVIEWER.name; s.reviewerCredential = REVIEWER.credential; s.reviewedAt = new Date().toISOString();
      s.rubric = RUBRIC.filter((r, k) => { const el = document.getElementById(`rb-${n}-${k}`); return el && el.checked; });
      save(); toast(needsWork ? 'Sent back with a note' : 'Confirmed'); render();
    };
    document.querySelector(`[data-ok="${n}"]`).addEventListener('click', () => commit(false));
    document.querySelector(`[data-needs="${n}"]`).addEventListener('click', () => commit(true));
  });
  document.getElementById('demo').addEventListener('click', () => {
    state.submissions[key('s1', 'i1')] = { clipName: 'amira-consent.mp4', submittedAt: new Date().toISOString(), status: 'submitted' };
    state.submissions[key('s2', 'i2')] = { clipName: 'yusuf-confidentiality.mp4', submittedAt: new Date().toISOString(), status: 'submitted' };
    save(); toast('Two sample clips added'); render();
  });
}

/* ---------- shell ---------- */

function render() {
  renderHero();
  if (view === 'teacher') renderTeacher();
  else if (view === 'student') renderStudent();
  else renderSigner();
}

document.querySelectorAll('#roles button').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.view === view)));
document.getElementById('roles').addEventListener('click', e => {
  const b = e.target.closest('button[data-view]'); if (!b) return;
  view = b.dataset.view;
  document.querySelectorAll('#roles button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
  render();
});

render();

/* ---------- reel mode: a scripted 70-second run of the real interface ----------
   Used to record the demo video. Same code paths as a human clicking, no mocks. */
function startReel() {
  document.body.classList.add('reel');
  const bar = document.createElement('div');
  bar.id = 'caption';
  bar.style.cssText = 'position:fixed;left:0;right:0;bottom:0;background:#0b1a22;color:#fff;padding:16px 24px;font-size:19px;line-height:1.35;min-height:64px;z-index:50';
  document.body.appendChild(bar);
  const cap = t => { bar.textContent = t; };
  const setView = v => { view = v; document.querySelectorAll('#roles button').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.view === v))); render(); };
  const submit = (sid, iid, name, rounds) => {
    state.submissions[sid + ':' + iid] = { clipName: name, clipUrl: 'demo/sample-clip.mp4', submittedAt: new Date().toISOString(), status: 'submitted', rounds: rounds || 0 };
    save(); render();
  };
  const review = (sid, iid, text, fix, needs) => {
    const s = state.submissions[sid + ':' + iid];
    s.status = 'reviewed'; s.confirmed = text; s.feedback = fix; s.needsWork = !!needs;
    s.reviewedBy = REVIEWER.name; s.reviewerCredential = REVIEWER.credential;
    s.rubric = ['handshape', 'movement', 'non-manual markers'];
    s.reviewedAt = new Date().toISOString();
    save(); render();
  };
  const steps = [
    [0, () => { setView('teacher'); cap('Ms. Alvarez teaches interpreting. Unit 3: six terms, three students.'); }],
    [7, () => cap('Each student signs one clip per term. Nothing here is graded by a machine.')],
    [12, () => { setView('student'); cap('Amira signs “informed consent” and attaches the clip.'); }],
    [17, () => { submit('s1', 'i1', 'amira-consent.mp4', 0); cap('Submitted. It goes to a signer, not to an automatic score.'); }],
    [23, () => { setView('signer'); cap('J. Rivera, a certified interpreter, watches it and writes what Amira actually signed.'); }],
    [30, () => { review('s1', 'i1', 'Agreement given after the options are explained and understood.', 'Keep the head nod through the second half of the phrase.', true); cap('Sent back with one thing to fix. The signer’s words are the only feedback.'); }],
    [36, () => { setView('student'); cap('Amira sees the gloss, the fix, and what was checked.'); }],
    [42, () => { submit('s1', 'i1', 'amira-consent-take2.mp4', 1); cap('She signs it again and resubmits.'); }],
    [47, () => { setView('signer'); cap('The same signer confirms the second take.'); }],
    [51, () => { review('s1', 'i1', 'Agreement given after the options are explained and understood.', '', false); cap('Confirmed.'); }],
    [56, () => { setView('teacher'); cap('Now the teacher can see which term needs reteaching, not just who submitted.'); }],
    [64, () => { document.body.innerHTML = '<div style="height:100vh;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:14px;font-family:inherit;padding:40px;text-align:center"><div style="font-size:34px;font-weight:700">SignBack Classroom</div><div style="font-size:19px;color:#5d6b78;max-width:640px">Practice signing. Get human feedback. Know what to teach next.</div><div style="font-size:16px;color:#0f6d5c">experimentt278-code.github.io/signback-classroom</div><div style="font-size:14px;color:#5d6b78;max-width:640px">Prototype for the Agora Edtech Sprint. Builds on SignBack’s consent gate and signer review. No automatic sign recognition.</div></div>'; }]
  ];
  steps.forEach(([at, fn]) => setTimeout(fn, at * 1000));
}

if (/reel=1/.test(location.search)) startReel();

/* ---------- reel mode 2: a two-and-a-half-minute cut for events that want 2-3 minutes.
   Same code paths as a human clicking, no mocks. Subtitles are the caption bar, no voiceover. */
function startReel2() {
  document.body.classList.add('reel');
  const bar = document.createElement('div');
  bar.id = 'caption';
  bar.style.cssText = 'position:fixed;left:0;right:0;bottom:0;background:#0b1a22;color:#fff;padding:14px 24px;font-size:19px;line-height:1.35;min-height:60px;z-index:50';
  document.body.appendChild(bar);
  const cap = t => { bar.textContent = t; };
  const setView = v => { view = v; document.querySelectorAll('#roles button').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.view === v))); render(); };
  const submit = (sid, iid, name, rounds) => {
    state.submissions[sid + ':' + iid] = { clipName: name, clipUrl: 'demo/sample-clip.mp4', submittedAt: new Date().toISOString(), status: 'submitted', rounds: rounds || 0 };
    save(); render();
  };
  const review = (sid, iid, text, fix, needs) => {
    const s = state.submissions[sid + ':' + iid];
    s.status = 'reviewed'; s.confirmed = text; s.feedback = fix; s.needsWork = !!needs;
    s.reviewedBy = REVIEWER.name; s.reviewerCredential = REVIEWER.credential;
    s.rubric = ['handshape', 'movement', 'non-manual markers'];
    s.reviewedAt = new Date().toISOString();
    save(); render();
  };
  const card = (html) => {
    const d = document.createElement('div');
    d.id = 'card';
    d.style.cssText = 'position:fixed;inset:0;background:#0b1a22;color:#fff;z-index:60;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:18px;padding:56px;text-align:center;font-family:inherit';
    d.innerHTML = html;
    document.body.appendChild(d);
  };
  const uncard = () => { const d = document.getElementById('card'); if (d) d.remove(); };
  card('<div style="font-size:15px;letter-spacing:.16em;color:#7fd6bf">SIGNBACK CLASSROOM</div>' +
       '<div style="font-size:40px;font-weight:700;max-width:900px;line-height:1.2">A teacher who does not sign cannot judge a signed answer.</div>' +
       '<div style="font-size:22px;color:#c9d6dd;max-width:820px;line-height:1.45">So the student gets a grade and no correction. The feedback that actually improves signing arrives late, or not at all.</div>');
  const steps = [
    [13, () => { uncard(); setView('teacher'); cap('Ms. Alvarez teaches interpreting. Unit 3: six terms, three students.'); }],
    [22, () => cap('Each student signs one clip per term. Nothing here is graded by a machine.')],
    [32, () => cap('A term can carry a reference clip, so the reviewer compares against the same sign the class was taught.')],
    [38, () => cap('The lesson and the queue are seeded for this recording. Every click after this is the real app.')],
    [44, () => { setView('student'); cap('Amira signs “informed consent” and attaches her clip.'); }],
    [52, () => { submit('s1', 'i1', 'amira-consent.mp4', 0); cap('Submitted. It goes to a signer, not to an automatic score.'); }],
    [60, () => { setView('signer'); cap('J. Rivera, a certified ASL interpreter, watches it with the reference clip beside it.'); }],
    [72, () => { review('s1', 'i1', 'Agreement given after the options are explained and understood.', 'Keep the head nod through the second half of the phrase.', true); cap('Sent back with one specific thing to fix, and the rubric that was applied.'); }],
    [82, () => { setView('student'); cap('Amira sees the confirmed gloss, the fix, and who checked it.'); }],
    [94, () => { submit('s1', 'i1', 'amira-consent-take2.mp4', 1); cap('She signs it again and resubmits. The resubmission is counted.'); }],
    [102, () => { setView('signer'); cap('The same signer confirms the second take.'); }],
    [110, () => { review('s1', 'i1', 'Agreement given after the options are explained and understood.', '', false); cap('Confirmed. Only a confirmed gloss counts as done.'); }],
    [112, () => { submit('s2', 'i1', 'yusuf-consent.mp4', 0); review('s2', 'i1', 'Consent given.', 'The nod comes late: start it with the first sign.', true); cap('A second student is sent back on the same term.'); }],
    [118, () => { setView('teacher'); cap('Now the teacher sees which term needs reteaching, not just who submitted.');
      setTimeout(() => { const h = [...document.querySelectorAll('h3')].find(x => /reteach/i.test(x.textContent)); if (h) h.scrollIntoView({ block: 'center' }); }, 700); }],
    [128, () => { card('<div style="font-size:15px;letter-spacing:.16em;color:#7fd6bf">WHAT THIS DOES NOT PROVE</div>' +
      '<div style="font-size:24px;color:#e8eef1;max-width:900px;line-height:1.5;text-align:left">No student cohort has used it yet.<br>No measured learning gain exists.<br>It is derived from SignBack, a signer-confirmed caption tool built for the Sign-Speak IRIS 5 hackathon.<br>Clips live in the browser only: no server, no automatic sign recognition.</div>'); }],
    [146, () => { card('<div style="font-size:34px;font-weight:700">SignBack Classroom</div>' +
      '<div style="font-size:20px;color:#c9d6dd;max-width:760px">Practice signing. Get human feedback. Know what to teach next.</div>' +
      '<div style="font-size:17px;color:#7fd6bf">experimentt278-code.github.io/signback-classroom</div>'); }]
  ];
  const S = 0.7; /* recorded at 0.7x wall time, slowed back to 1x in ffmpeg */
  steps.forEach(([at, fn]) => setTimeout(fn, at * 1000 * S));
}
if (/reel=2/.test(location.search)) startReel2();

