/* ===== DEEPU'S PERSONAL SITE — APP.JS ===== */

// ===== DATA STORE =====
const DB = {
  get(key) {
    try { return JSON.parse(localStorage.getItem('deepu_' + key)) || []; }
    catch { return []; }
  },
  set(key, val) { localStorage.setItem('deepu_' + key, JSON.stringify(val)); },
  getObj(key, def = {}) {
    try { return JSON.parse(localStorage.getItem('deepu_' + key)) || def; }
    catch { return def; }
  },
  setObj(key, val) { localStorage.setItem('deepu_' + key, JSON.stringify(val)); }
};

// ===== GREETING =====
function setGreeting() {
  const h = new Date().getHours();
  const greet = h < 12 ? 'Good Morning' : h < 17 ? 'Good Afternoon' : 'Good Evening';
  const icons = { 'Good Morning': '☀️', 'Good Afternoon': '🌤️', 'Good Evening': '🌙' };
  document.getElementById('heroGreeting').textContent = `${greet}, Deepu! ${icons[greet]}`;
}

// ===== NAVIGATION =====
let currentSection = 'dashboard';
let currentWeek = 'this';

function showSection(name) {
  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  const sec = document.getElementById('sec-' + name);
  if (sec) sec.classList.add('active');
  const navItem = document.querySelector(`.nav-item[data-section="${name}"]`);
  if (navItem) navItem.classList.add('active');
  currentSection = name;
  const titles = {
    dashboard: 'Dashboard', notes: 'Notes ✏️', study: 'Study Blog 📚',
    planner: 'Planner 📅', reminders: 'Reminders 🔔',
    reading: 'Reading List 📖', gallery: 'Art Gallery 🎨', about: 'About Me 👩🏻‍💻'
  };
  document.getElementById('sectionTitle').textContent = titles[name] || name;
  // Close sidebar on mobile
  if (window.innerWidth < 768) {
    closeSidebar();
  }
  // Re-render relevant sections
  if (name === 'notes') renderNotes();
  if (name === 'study') renderStudy();
  if (name === 'planner') renderPlanner();
  if (name === 'reminders') renderReminders();
  if (name === 'reading') renderReading();
  if (name === 'gallery') renderGallery();
  if (name === 'dashboard') refreshDashboard();
}

function toggleSidebar() {
  const sidebar  = document.getElementById('sidebar');
  const backdrop = document.getElementById('sidebarBackdrop');
  const isOpen   = sidebar.classList.toggle('open');
  if (backdrop) backdrop.classList.toggle('show', isOpen);
}

function closeSidebar() {
  document.getElementById('sidebar').classList.remove('open');
  const backdrop = document.getElementById('sidebarBackdrop');
  if (backdrop) backdrop.classList.remove('show');
}

// Nav click handlers
document.querySelectorAll('.nav-item').forEach(item => {
  item.addEventListener('click', e => {
    e.preventDefault();
    showSection(item.dataset.section);
  });
});

// ===== STATS =====
function refreshDashboard() {
  const notes = DB.get('notes');
  const study = DB.get('study');
  const gallery = DB.get('gallery');
  const tasks = DB.get('tasks');
  const reminders = DB.get('reminders');

  document.getElementById('statNotes').textContent = notes.length;
  document.getElementById('statStudy').textContent = study.length;
  document.getElementById('statGallery').textContent = gallery.length;
  const done = tasks.filter(t => t.done).length;
  document.getElementById('statTasksDone').textContent = done;

  // Dashboard previews
  renderDashTasks(tasks.filter(t => t.week === 'this').slice(0, 4));
  renderDashReminders(reminders.slice(0, 4));
  renderDashNotes(notes.slice(0, 3));
  renderDashReading(DB.get('reading').slice(0, 3));

  updateReminderBadge();
}

function renderDashTasks(tasks) {
  const el = document.getElementById('dashTasksPreview');
  if (!tasks.length) { el.innerHTML = `<p class="empty-state">No tasks yet — <span class="link-inline" onclick="showSection('planner')">add some!</span></p>`; return; }
  el.innerHTML = tasks.map(t => `
    <div class="preview-item">
      <span>${t.done ? '✅' : priorityEmoji(t.priority)}</span>
      <span class="pi-label ${t.done ? 'done-text' : ''}">${esc(t.title)}</span>
      ${t.course ? `<span class="pi-tag">${esc(t.course)}</span>` : ''}
    </div>`).join('');
}

function renderDashReminders(items) {
  const el = document.getElementById('dashRemindersPreview');
  if (!items.length) { el.innerHTML = `<p class="empty-state">No reminders — <span class="link-inline" onclick="showSection('reminders')">add one!</span></p>`; return; }
  el.innerHTML = items.map(r => `
    <div class="preview-item">
      <span>${r.priority === 'urgent' ? '🔴' : r.priority === 'low' ? '🟢' : '🟡'}</span>
      <span class="pi-label">${esc(r.text)}</span>
      ${r.datetime ? `<span class="pi-tag">${formatDT(r.datetime)}</span>` : ''}
    </div>`).join('');
}

function renderDashNotes(items) {
  const el = document.getElementById('dashNotesPreview');
  if (!items.length) { el.innerHTML = `<p class="empty-state">No notes yet — <span class="link-inline" onclick="showSection('notes')">write one!</span></p>`; return; }
  el.innerHTML = items.map(n => `
    <div class="preview-item">
      <span>${colorEmoji(n.color)}</span>
      <span class="pi-label">${esc(n.title || 'Untitled')}</span>
      <span class="pi-tag">${formatDate(n.date)}</span>
    </div>`).join('');
}

function renderDashReading(items) {
  const el = document.getElementById('dashReadingPreview');
  if (!items.length) { el.innerHTML = `<p class="empty-state">Nothing saved yet — <span class="link-inline" onclick="showSection('reading')">add a read!</span></p>`; return; }
  el.innerHTML = items.map(r => `
    <div class="preview-item">
      <span>${typeEmoji(r.type)}</span>
      <span class="pi-label">${esc(r.title)}</span>
      ${r.done ? '<span class="pi-tag">✅ Read</span>' : ''}
    </div>`).join('');
}

// ===== REMINDERS BADGE =====
function updateReminderBadge() {
  const items = DB.get('reminders');
  const badge = document.getElementById('reminderBadge');
  const dot = document.getElementById('notifDot');
  if (items.length > 0) {
    badge.textContent = items.length;
    badge.classList.add('show');
    dot.classList.add('show');
  } else {
    badge.classList.remove('show');
    dot.classList.remove('show');
  }
}

// ===== MODAL HELPERS =====
function openModal(id) { document.getElementById(id).classList.add('open'); }
function closeModal(id) { document.getElementById(id).classList.remove('open'); }

// Close on overlay click
document.querySelectorAll('.modal-overlay').forEach(o => {
  o.addEventListener('click', e => { if (e.target === o) o.classList.remove('open'); });
});

// ===== NOTES =====
let selectedNoteColor = 'purple';
let editingNoteId = null;

// Lookup by ID — safe alternative to passing JSON in onclick
function openNoteById(id) {
  const note = DB.get('notes').find(n => n.id === id);
  if (note) openNoteModal(note);
}

function openNoteModal(note = null) {
  editingNoteId = note ? note.id : null;
  document.getElementById('noteModalTitle').textContent = note ? 'Edit Note ✏️' : 'New Note ✏️';
  document.getElementById('noteId').value = note ? note.id : '';
  document.getElementById('noteTitle').value = note ? note.title : '';

  // Load content into rich text editor
  const editor = document.getElementById('noteEditor');
  editor.innerHTML = note ? note.content : '';

  // Set card background color
  selectedNoteColor = note ? (note.color || 'purple') : 'purple';
  document.querySelectorAll('.color-dot').forEach(d => {
    d.classList.toggle('active', d.dataset.color === selectedNoteColor);
  });
  editor.className = `rte-editor note-${selectedNoteColor}`;

  openModal('noteModal');
  setTimeout(() => editor.focus(), 120);
}

function selectNoteColor(color, btn) {
  selectedNoteColor = color;
  document.querySelectorAll('.color-dot').forEach(d => d.classList.remove('active'));
  btn.classList.add('active');
  // Instantly update editor background so user sees it
  const editor = document.getElementById('noteEditor');
  editor.className = `rte-editor note-${color}`;
  editor.focus();
}

// ===== RICH TEXT EDITOR COMMANDS =====
function rteCmd(cmd) {
  document.execCommand(cmd, false, null);
  document.getElementById('noteEditor').focus();
}
function rteFontFamily(font) {
  document.execCommand('fontName', false, font);
  document.getElementById('noteEditor').focus();
}
function rteFontSize(size) {
  document.execCommand('fontSize', false, size);
  document.getElementById('noteEditor').focus();
}
function rteColor(color) {
  document.execCommand('foreColor', false, color);
  document.getElementById('noteEditor').focus();
}
function rteHighlight(color) {
  document.execCommand('hiliteColor', false, color);
  document.getElementById('noteEditor').focus();
}

function saveNote() {
  const title = document.getElementById('noteTitle').value.trim();
  const editor = document.getElementById('noteEditor');
  const content = editor.innerHTML.trim();
  // Strip just to check if truly empty
  const textOnly = editor.innerText.trim();
  if (!textOnly) { alert('Please write something in your note! ✏️'); return; }

  const notes = DB.get('notes');
  if (editingNoteId) {
    const idx = notes.findIndex(n => n.id === editingNoteId);
    if (idx !== -1) {
      notes[idx] = { ...notes[idx], title, content, color: selectedNoteColor, date: new Date().toISOString() };
    }
  } else {
    notes.unshift({ id: uid(), title, content, color: selectedNoteColor, date: new Date().toISOString() });
  }
  DB.set('notes', notes);
  closeModal('noteModal');
  renderNotes();
  refreshDashboard();
}

function renderNotes() {
  const grid = document.getElementById('notesGrid');
  const filter = document.getElementById('notesFilter').value;
  let notes = DB.get('notes');
  if (filter !== 'all') notes = notes.filter(n => n.color === filter);
  if (!notes.length) {
    grid.innerHTML = `<p class="empty-state-center">${filter === 'all' ? 'No notes yet. Hit <strong>+ New Note</strong> to start! ✨' : 'No notes with this color.'}</p>`;
    return;
  }
  grid.innerHTML = notes.map(n => `
    <div class="note-card note-${n.color || 'purple'}">
      <div class="note-card-actions">
        <button class="card-action-btn" onclick="openNoteById('${n.id}')" title="Edit"><i class="fa-solid fa-pen"></i></button>
        <button class="card-action-btn del" onclick="event.stopPropagation(); deleteItem('notes','${n.id}')" title="Delete"><i class="fa-solid fa-trash"></i></button>
      </div>
      <div class="note-card-title">${esc(n.title || 'Untitled')}</div>
      <div class="note-card-content">${n.content}</div>
      <div class="note-card-date">${formatDate(n.date)}</div>
    </div>`).join('');

  // Make whole card clickable to edit
  grid.querySelectorAll('.note-card').forEach((card, i) => {
    card.addEventListener('click', () => openNoteById(notes[i].id));
  });
}


// ===== STUDY BLOG =====
let studyImageData = null;
let editingStudyId = null;

function openStudyById(id) {
  const entry = DB.get('study').find(e => e.id === id);
  if (entry) openStudyModal(entry);
}

function openStudyModal(entry = null) {
  editingStudyId = entry ? entry.id : null;
  document.getElementById('studyModalTitle').textContent = entry ? 'Edit Study Entry 📚' : 'New Study Entry 📚';
  document.getElementById('studyId').value = entry ? entry.id : '';
  document.getElementById('studyTitle').value = entry ? entry.title : '';
  document.getElementById('studySubject').value = entry ? entry.subject : '';
  document.getElementById('studyContent').value = entry ? entry.content : '';
  studyImageData = entry ? entry.image : null;
  const prev = document.getElementById('studyImagePreview');
  prev.innerHTML = studyImageData ? `<img src="${studyImageData}" alt="diagram" />` : '';
  openModal('studyModal');
}

function handleStudyImage(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = e => {
    studyImageData = e.target.result;
    document.getElementById('studyImagePreview').innerHTML = `<img src="${studyImageData}" alt="diagram" />`;
  };
  reader.readAsDataURL(file);
}

function saveStudyEntry() {
  const title = document.getElementById('studyTitle').value.trim();
  const content = document.getElementById('studyContent').value.trim();
  if (!title || !content) { alert('Please fill in a title and content! 📚'); return; }
  const entries = DB.get('study');
  const entry = {
    id: editingStudyId || uid(),
    title,
    subject: document.getElementById('studySubject').value.trim(),
    content,
    image: studyImageData,
    date: new Date().toISOString()
  };
  if (editingStudyId) {
    const idx = entries.findIndex(e => e.id === editingStudyId);
    if (idx !== -1) entries[idx] = entry;
  } else {
    entries.unshift(entry);
  }
  DB.set('study', entries);
  studyImageData = null;
  closeModal('studyModal');
  renderStudy();
  refreshDashboard();
}

function renderStudy() {
  const list = document.getElementById('studyList');
  const entries = DB.get('study');
  if (!entries.length) { list.innerHTML = `<p class="empty-state-center">No study entries yet. What did you learn today? 📚</p>`; return; }
  list.innerHTML = entries.map(e => `
    <div class="study-entry">
      <div class="study-entry-header">
        <div>
          <div class="study-entry-title">${esc(e.title)}</div>
          ${e.subject ? `<span class="study-entry-subject">${esc(e.subject)}</span>` : ''}
        </div>
        <div class="entry-actions">
          <button class="card-action-btn" onclick="openStudyById('${e.id}')" title="Edit"><i class="fa-solid fa-pen"></i></button>
          <button class="card-action-btn del" onclick="deleteItem('study','${e.id}')" title="Delete"><i class="fa-solid fa-trash"></i></button>
        </div>
      </div>
      <div class="study-entry-content">${esc(e.content)}</div>
      ${e.image ? `<img class="study-entry-img" src="${e.image}" alt="diagram" />` : ''}
      <div class="study-entry-date">📅 ${formatDate(e.date)}</div>
    </div>`).join('');
}

// ===== PLANNER =====
function switchWeek(week, btn) {
  currentWeek = week;
  document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  renderPlanner();
}

function openTaskModal() { 
  document.getElementById('taskTitle').value = '';
  document.getElementById('taskCourse').value = '';
  document.getElementById('taskPriority').value = 'medium';
  document.getElementById('taskDue').value = '';
  openModal('taskModal'); 
}

function saveTask() {
  const title = document.getElementById('taskTitle').value.trim();
  if (!title) { alert('Please enter a task title! 📝'); return; }
  const tasks = DB.get('tasks');
  tasks.push({
    id: uid(),
    title,
    course: document.getElementById('taskCourse').value.trim(),
    priority: document.getElementById('taskPriority').value,
    due: document.getElementById('taskDue').value,
    week: currentWeek,
    done: false,
    date: new Date().toISOString()
  });
  DB.set('tasks', tasks);
  closeModal('taskModal');
  renderPlanner();
  refreshDashboard();
}

function toggleTask(id) {
  const tasks = DB.get('tasks');
  const t = tasks.find(t => t.id === id);
  if (t) t.done = !t.done;
  DB.set('tasks', tasks);
  renderPlanner();
  refreshDashboard();
}

function renderPlanner() {
  const board = document.getElementById('plannerBoard');
  const tasks = DB.get('tasks').filter(t => t.week === currentWeek);
  if (!tasks.length) { board.innerHTML = `<p class="empty-state-center">No tasks for ${currentWeek === 'this' ? 'this' : 'next'} week. Add some! 📅</p>`; return; }
  const sortOrder = { high: 0, medium: 1, low: 2 };
  const sorted = [...tasks].sort((a, b) => (sortOrder[a.priority] || 1) - (sortOrder[b.priority] || 1));
  board.innerHTML = sorted.map(t => `
    <div class="task-item priority-${t.priority} ${t.done ? 'done' : ''}">
      <button class="task-check ${t.done ? 'checked' : ''}" onclick="toggleTask('${t.id}')">
        ${t.done ? '<i class="fa-solid fa-check"></i>' : ''}
      </button>
      <div class="task-info">
        <div class="task-title">${esc(t.title)}</div>
        <div class="task-meta">${t.course ? `📚 ${esc(t.course)}` : ''} ${priorityLabel(t.priority)}</div>
      </div>
      ${t.due ? `<div class="task-due">📅 ${formatDateShort(t.due)}</div>` : ''}
      <button class="card-action-btn del" onclick="deleteItem('tasks','${t.id}')" title="Delete"><i class="fa-solid fa-trash"></i></button>
    </div>`).join('');
}

// ===== REMINDERS =====
function openReminderModal() {
  document.getElementById('reminderText').value = '';
  document.getElementById('reminderDateTime').value = '';
  document.getElementById('reminderPriority').value = 'normal';
  openModal('reminderModal');
}

function saveReminder() {
  const text = document.getElementById('reminderText').value.trim();
  if (!text) { alert('Please write a reminder! 🔔'); return; }
  const items = DB.get('reminders');
  items.unshift({
    id: uid(),
    text,
    datetime: document.getElementById('reminderDateTime').value,
    priority: document.getElementById('reminderPriority').value,
    date: new Date().toISOString()
  });
  DB.set('reminders', items);
  closeModal('reminderModal');
  renderReminders();
  refreshDashboard();
}

function renderReminders() {
  const list = document.getElementById('remindersList');
  const items = DB.get('reminders');
  if (!items.length) { list.innerHTML = `<p class="empty-state-center">No reminders set. Stay on top of things! 🔔</p>`; return; }
  list.innerHTML = items.map(r => `
    <div class="reminder-item ${r.priority === 'urgent' ? 'urgent' : r.priority === 'low' ? 'low' : ''}">
      <div class="reminder-icon">${r.priority === 'urgent' ? '🔴' : r.priority === 'low' ? '💚' : '🔔'}</div>
      <div class="reminder-info">
        <div class="reminder-text">${esc(r.text)}</div>
        ${r.datetime ? `<div class="reminder-time">⏰ ${formatDT(r.datetime)}</div>` : ''}
      </div>
      <button class="reminder-delete" onclick="deleteItem('reminders','${r.id}')">
        <i class="fa-solid fa-trash"></i>
      </button>
    </div>`).join('');
}

// ===== READING LIST =====
function openReadingModal() {
  document.getElementById('readingTitle').value = '';
  document.getElementById('readingUrl').value = '';
  document.getElementById('readingNotes').value = '';
  document.getElementById('readingType').value = 'article';
  openModal('readingModal');
}

function saveReading() {
  const title = document.getElementById('readingTitle').value.trim();
  if (!title) { alert('Please enter a title! 📖'); return; }
  const items = DB.get('reading');
  items.unshift({
    id: uid(),
    title,
    url: document.getElementById('readingUrl').value.trim(),
    notes: document.getElementById('readingNotes').value.trim(),
    type: document.getElementById('readingType').value,
    done: false,
    date: new Date().toISOString()
  });
  DB.set('reading', items);
  closeModal('readingModal');
  renderReading();
  refreshDashboard();
}

function toggleReadingDone(id) {
  const items = DB.get('reading');
  const r = items.find(r => r.id === id);
  if (r) r.done = !r.done;
  DB.set('reading', items);
  renderReading();
  refreshDashboard();
}

function renderReading() {
  const grid = document.getElementById('readingGrid');
  const filter = document.getElementById('readingFilter').value;
  let items = DB.get('reading');
  if (filter !== 'all') items = items.filter(r => r.type === filter);
  if (!items.length) { grid.innerHTML = `<p class="empty-state-center">Your reading list is empty. Save something inspiring! 📖</p>`; return; }
  grid.innerHTML = items.map(r => `
    <div class="reading-card">
      <span class="reading-type-badge">${typeEmoji(r.type)} ${capitalize(r.type)}</span>
      <div class="reading-card-title">${esc(r.title)}</div>
      ${r.notes ? `<div class="reading-card-notes">${esc(r.notes)}</div>` : ''}
      ${r.url ? `<a class="reading-card-link" href="${r.url}" target="_blank" rel="noopener"><i class="fa-solid fa-arrow-up-right-from-square"></i> Open Link</a>` : ''}
      <div class="reading-card-footer">
        <span style="font-size:0.72rem;color:var(--text-light)">${formatDate(r.date)}</span>
        <div style="display:flex;gap:6px">
          <button class="reading-status-btn ${r.done ? 'done' : ''}" onclick="toggleReadingDone('${r.id}')">
            ${r.done ? '✅ Read' : 'Mark Read'}
          </button>
          <button class="card-action-btn del" onclick="deleteItem('reading','${r.id}')"><i class="fa-solid fa-trash"></i></button>
        </div>
      </div>
    </div>`).join('');
}

// ===== GALLERY =====
let artImageData = null;

function openGalleryModal() {
  document.getElementById('artTitle').value = '';
  document.getElementById('artCategory').value = 'crochet';
  document.getElementById('artDescription').value = '';
  artImageData = null;
  document.getElementById('artImagePreview').innerHTML = '';
  openModal('galleryModal');
}

function handleArtImage(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = e => {
    artImageData = e.target.result;
    document.getElementById('artImagePreview').innerHTML = `<img src="${artImageData}" alt="artwork" />`;
  };
  reader.readAsDataURL(file);
}

function saveArtwork() {
  const title = document.getElementById('artTitle').value.trim();
  if (!title) { alert('Please give your artwork a title! 🎨'); return; }
  const items = DB.get('gallery');
  items.unshift({
    id: uid(),
    title,
    category: document.getElementById('artCategory').value,
    description: document.getElementById('artDescription').value.trim(),
    image: artImageData,
    date: new Date().toISOString()
  });
  DB.set('gallery', items);
  artImageData = null;
  closeModal('galleryModal');
  renderGallery();
  refreshDashboard();
}

function renderGallery() {
  const grid = document.getElementById('galleryGrid');
  const filter = document.getElementById('galleryFilter').value;
  let items = DB.get('gallery');
  if (filter !== 'all') items = items.filter(g => g.category === filter);
  if (!items.length) { grid.innerHTML = `<p class="empty-state-center">Your art gallery is empty. Start adding your beautiful creations! 🎨</p>`; return; }
  const catEmojis = { crochet: '🧶', painting: '🎨', mosaic: '🪟', embroidery: '🪡', other: '✨' };
  grid.innerHTML = items.map(g => `
    <div class="gallery-card">
      ${g.image
        ? `<img class="gallery-card-img" src="${g.image}" alt="${esc(g.title)}" />`
        : `<div class="gallery-card-placeholder">${catEmojis[g.category] || '🎨'}</div>`}
      <div class="gallery-card-info">
        <div class="gallery-card-title">${esc(g.title)}</div>
        <div class="gallery-card-cat">${catEmojis[g.category] || ''} ${capitalize(g.category)}</div>
        ${g.description ? `<div style="font-size:0.78rem;color:var(--text-light);margin-top:4px">${esc(g.description)}</div>` : ''}
      </div>
      <div class="gallery-card-footer">
        <span style="font-size:0.72rem;color:var(--text-light)">${formatDate(g.date)}</span>
        <button class="card-action-btn del" onclick="deleteItem('gallery','${g.id}')"><i class="fa-solid fa-trash"></i></button>
      </div>
    </div>`).join('');
}

// ===== DELETE (generic) =====
function deleteItem(store, id) {
  const confirmBtn = document.getElementById('confirmDeleteBtn');
  confirmBtn.onclick = () => {
    const items = DB.get(store).filter(i => i.id !== id);
    DB.set(store, items);
    closeModal('confirmModal');
    if (store === 'notes') renderNotes();
    if (store === 'study') renderStudy();
    if (store === 'tasks') renderPlanner();
    if (store === 'reminders') renderReminders();
    if (store === 'reading') renderReading();
    if (store === 'gallery') renderGallery();
    refreshDashboard();
  };
  openModal('confirmModal');
}

// ===== GLOBAL SEARCH =====
document.getElementById('globalSearch').addEventListener('input', function () {
  const q = this.value.trim().toLowerCase();
  if (!q) return;
  // Search notes
  const notes = DB.get('notes').filter(n =>
    (n.title || '').toLowerCase().includes(q) || n.content.toLowerCase().includes(q));
  if (notes.length) { showSection('notes'); return; }
  const tasks = DB.get('tasks').filter(t => t.title.toLowerCase().includes(q));
  if (tasks.length) { showSection('planner'); return; }
  const reading = DB.get('reading').filter(r => r.title.toLowerCase().includes(q));
  if (reading.length) { showSection('reading'); return; }
});

// ===== UTILITY FUNCTIONS =====
function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
function esc(str) { return String(str || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
function capitalize(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : ''; }
function formatDate(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
function formatDateShort(str) {
  if (!str) return '';
  return new Date(str + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}
function formatDT(str) {
  if (!str) return '';
  return new Date(str).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}
function priorityEmoji(p) { return p === 'high' ? '🔴' : p === 'low' ? '🟢' : '🟡'; }
function priorityLabel(p) { return p === 'high' ? '· 🔴 High' : p === 'low' ? '· 🟢 Low' : '· 🟡 Medium'; }
function colorEmoji(c) { return { purple: '💜', pink: '🩷', yellow: '💛', blue: '💙', green: '💚', peach: '🧡' }[c] || '📝'; }
function typeEmoji(t) { return { article: '📄', book: '📚', video: '🎥', course: '🎓' }[t] || '📌'; }

// ===== INIT =====
document.addEventListener('DOMContentLoaded', () => {
  setGreeting();
  refreshDashboard();
  showSection('dashboard');
});
