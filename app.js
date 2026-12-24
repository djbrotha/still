(() => {
  'use strict';

  const STORAGE_KEY = 'still.v1';
  const MAX_TASKS = 50;
  const MAX_TASK_LENGTH = 120;
  const DEFAULT_TITLE = 'Still — Make room for what matters';
  const RING_LENGTH = 100;

  const MODES = {
    focus: { label: 'Focus', duration: 25 * 60 },
    short: { label: 'Short rest', duration: 5 * 60 },
    long: { label: 'Long rest', duration: 15 * 60 },
  };

  const CHECK_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.2 4.2L19 7"/></svg>';
  const TRASH_SVG = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 7h15M9.5 7V5.2A1.2 1.2 0 0 1 10.7 4h2.6a1.2 1.2 0 0 1 1.2 1.2V7M7 7l.8 11.3a1.5 1.5 0 0 0 1.5 1.4h5.4a1.5 1.5 0 0 0 1.5-1.4L17 7M10.2 11v5M13.8 11v5"/></svg>';

  const el = {
    todayLabel: document.getElementById('todayLabel'),
    timerCard: document.getElementById('timerCard'),
    modeButtons: Array.from(document.querySelectorAll('.mode-btn')),
    ringProgress: document.getElementById('ringProgress'),
    timerKicker: document.getElementById('timerKicker'),
    timerDisplay: document.getElementById('timerDisplay'),
    timerSub: document.getElementById('timerSub'),
    toggleBtn: document.getElementById('toggleBtn'),
    toggleLabel: document.getElementById('toggleLabel'),
    resetBtn: document.getElementById('resetBtn'),
    sessionCount: document.getElementById('sessionCount'),
    taskForm: document.getElementById('taskForm'),
    taskInput: document.getElementById('taskInput'),
    taskList: document.getElementById('taskList'),
    taskEmpty: document.getElementById('taskEmpty'),
    taskCount: document.getElementById('taskCount'),
    clearDoneBtn: document.getElementById('clearDoneBtn'),
    clearDataBtn: document.getElementById('clearDataBtn'),
    toast: document.getElementById('toast'),
  };

  const state = {
    mode: 'focus',
    remainingMs: MODES.focus.duration * 1000,
    running: false,
    endAt: 0,
    tasks: [],
    sessions: 0,
    sessionDate: todayKey(),
    clearArmed: false,
  };

  let tickHandle = null;
  let toastHandle = null;
  let armHandle = null;

  function todayKey(date = new Date()) {
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${date.getFullYear()}-${month}-${day}`;
  }

  function makeId() {
    if (globalThis.crypto && typeof globalThis.crypto.randomUUID === 'function') {
      return globalThis.crypto.randomUUID();
    }
    return `task-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        tasks: state.tasks,
        sessions: state.sessions,
        sessionDate: state.sessionDate,
      }));
    } catch (error) {
      // Storage can be blocked. The app still works until the page closes.
    }
  }

  function load() {
    let raw;
    try {
      raw = localStorage.getItem(STORAGE_KEY);
    } catch (error) {
      return;
    }
    if (!raw) return;

    let data;
    try {
      data = JSON.parse(raw);
    } catch (error) {
      return;
    }
    if (!data || typeof data !== 'object') return;

    if (Array.isArray(data.tasks)) {
      const seen = new Set();
      state.tasks = data.tasks
        .filter((task) => task && typeof task.text === 'string' && task.text.trim())
        .slice(0, MAX_TASKS)
        .map((task) => {
          let id = typeof task.id === 'string' && task.id ? task.id : makeId();
          while (seen.has(id)) id = makeId();
          seen.add(id);
          return {
            id,
            text: task.text.replace(/\s+/g, ' ').trim().slice(0, MAX_TASK_LENGTH),
            done: Boolean(task.done),
          };
        });
    }

    if (data.sessionDate === todayKey() && Number.isFinite(data.sessions)) {
      state.sessions = Math.max(0, Math.floor(data.sessions));
      state.sessionDate = data.sessionDate;
    }
  }

  function todayChanged() {
    return state.sessionDate !== todayKey();
  }

  function ensureToday() {
    if (!todayChanged()) return;
    state.sessionDate = todayKey();
    state.sessions = 0;
    save();
    renderSessions();
    renderDate();
  }

  function showToast(message) {
    el.toast.textContent = message;
    el.toast.classList.add('is-visible');
    window.clearTimeout(toastHandle);
    toastHandle = window.setTimeout(() => {
      el.toast.classList.remove('is-visible');
    }, 2800);
  }

  /* Date and session count */

  function renderDate() {
    el.todayLabel.textContent = new Intl.DateTimeFormat(undefined, {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
    }).format(new Date());
  }

  function renderSessions() {
    el.sessionCount.textContent = String(state.sessions);
  }

  /* Timer */

  function formatTime(ms) {
    const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }

  function renderTimer() {
    const mode = MODES[state.mode];
    const totalMs = mode.duration * 1000;
    const left = Math.max(0, state.remainingMs);
    const fraction = Math.min(1, left / totalMs);
    const complete = left <= 0;
    const paused = !state.running && !complete && left < totalMs;

    el.timerCard.dataset.mode = state.mode;
    el.timerCard.dataset.running = state.running ? 'true' : 'false';
    el.timerDisplay.textContent = formatTime(left);
    el.ringProgress.style.strokeDashoffset = String(RING_LENGTH * (1 - fraction));

    el.timerKicker.textContent = complete ? 'Complete' : paused ? 'Paused' : mode.label;
    el.timerSub.textContent = complete ? 'Well done. Breathe.' : `${mode.duration / 60} minutes of quiet`;

    if (state.running) {
      el.toggleLabel.textContent = 'Pause';
    } else if (complete) {
      el.toggleLabel.textContent = 'Start again';
    } else if (paused) {
      el.toggleLabel.textContent = 'Resume';
    } else {
      el.toggleLabel.textContent = 'Start';
    }

    el.resetBtn.disabled = !state.running && left === totalMs;
    el.modeButtons.forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset.mode === state.mode));
    });

    document.title = state.running ? `${formatTime(left)} · ${mode.label} — Still` : DEFAULT_TITLE;
  }

  function clearTick() {
    if (tickHandle !== null) {
      window.clearInterval(tickHandle);
      tickHandle = null;
    }
  }

  function startTimer() {
    if (state.running) return;
    ensureToday();
    if (state.remainingMs <= 0) {
      state.remainingMs = MODES[state.mode].duration * 1000;
    }
    state.running = true;
    state.endAt = Date.now() + state.remainingMs;
    clearTick();
    tickHandle = window.setInterval(tick, 200);
    renderTimer();
  }

  function tick() {
    if (!state.running) return;
    ensureToday();
    const left = state.endAt - Date.now();
    if (left <= 0) {
      completeTimer();
      return;
    }
    state.remainingMs = left;
    renderTimer();
  }

  function pauseTimer() {
    if (!state.running) return;
    state.remainingMs = Math.max(0, state.endAt - Date.now());
    state.running = false;
    state.endAt = 0;
    clearTick();
    if (state.remainingMs <= 0) {
      completeTimer();
      return;
    }
    renderTimer();
  }

  function resetTimer() {
    clearTick();
    state.running = false;
    state.endAt = 0;
    state.remainingMs = MODES[state.mode].duration * 1000;
    renderTimer();
  }

  function completeTimer() {
    clearTick();
    state.running = false;
    state.endAt = 0;
    state.remainingMs = 0;
    ensureToday();

    if (state.mode === 'focus') {
      state.sessions += 1;
      save();
      renderSessions();
      showToast('Focus session done. Take a slow breath.');
    } else {
      showToast('Rest is over. Ready when you are.');
    }

    renderTimer();
  }

  function setMode(nextMode) {
    if (!MODES[nextMode] || nextMode === state.mode) return;
    clearTick();
    state.running = false;
    state.endAt = 0;
    state.mode = nextMode;
    state.remainingMs = MODES[nextMode].duration * 1000;
    renderTimer();
  }

  /* Tasks */

  function updateTaskMeta() {
    const total = state.tasks.length;
    const done = state.tasks.filter((task) => task.done).length;
    const open = total - done;

    el.taskEmpty.hidden = total !== 0;
    el.taskList.hidden = total === 0;
    el.taskCount.textContent = total === 0 ? '0 open' : open === 0 ? 'All done' : `${open} open`;
    el.clearDoneBtn.disabled = done === 0;
    el.clearDoneBtn.hidden = total === 0;
  }

  function renderTasks() {
    el.taskList.replaceChildren();

    state.tasks.forEach((task) => {
      const item = document.createElement('li');
      item.className = task.done ? 'task-item is-done' : 'task-item';
      item.dataset.id = task.id;

      const label = document.createElement('label');
      label.className = 'task-check';

      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.className = 'task-checkbox';
      checkbox.checked = task.done;

      const checkUi = document.createElement('span');
      checkUi.className = 'check-ui';
      checkUi.setAttribute('aria-hidden', 'true');
      checkUi.innerHTML = CHECK_SVG;

      const text = document.createElement('span');
      text.className = 'task-text';
      text.textContent = task.text;

      label.append(checkbox, checkUi, text);

      checkbox.addEventListener('change', () => {
        task.done = checkbox.checked;
        item.classList.toggle('is-done', task.done);
        save();
        updateTaskMeta();
      });

      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'task-delete';
      remove.setAttribute('aria-label', `Delete task: ${task.text}`);
      remove.title = 'Delete task';
      remove.innerHTML = TRASH_SVG;
      remove.addEventListener('click', () => {
        state.tasks = state.tasks.filter((entry) => entry.id !== task.id);
        save();
        renderTasks();
        showToast('Task removed.');
      });

      item.append(label, remove);
      el.taskList.append(item);
    });

    updateTaskMeta();
  }

  function addTask(value) {
    ensureToday();
    const text = value.replace(/\s+/g, ' ').trim();

    if (!text) {
      showToast('Type something to add.');
      el.taskInput.focus();
      return;
    }
    if (text.length > MAX_TASK_LENGTH) {
      showToast(`Keep a task under ${MAX_TASK_LENGTH} characters.`);
      el.taskInput.focus();
      return;
    }
    if (state.tasks.length >= MAX_TASKS) {
      showToast(`Your list is full. Clear a task first (${MAX_TASKS} max).`);
      el.taskInput.focus();
      return;
    }

    state.tasks.push({ id: makeId(), text, done: false });
    save();
    renderTasks();
    el.taskInput.value = '';
    el.taskInput.focus();
  }

  function clearDoneTasks() {
    if (!state.tasks.some((task) => task.done)) return;
    state.tasks = state.tasks.filter((task) => !task.done);
    save();
    renderTasks();
    showToast('Cleared finished tasks.');
  }

  /* Clear all data */

  function disarmClear() {
    state.clearArmed = false;
    window.clearTimeout(armHandle);
    armHandle = null;
    el.clearDataBtn.classList.remove('is-armed');
    el.clearDataBtn.textContent = 'Clear all data';
  }

  function clearAllData() {
    if (!state.clearArmed) {
      state.clearArmed = true;
      el.clearDataBtn.classList.add('is-armed');
      el.clearDataBtn.textContent = 'Click again to clear everything';
      window.clearTimeout(armHandle);
      armHandle = window.setTimeout(disarmClear, 4000);
      return;
    }

    disarmClear();

    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (error) {
      // Nothing to remove when storage is blocked.
    }

    clearTick();
    state.running = false;
    state.endAt = 0;
    state.mode = 'focus';
    state.remainingMs = MODES.focus.duration * 1000;
    state.tasks = [];
    state.sessions = 0;
    state.sessionDate = todayKey();

    renderDate();
    renderTimer();
    renderTasks();
    renderSessions();
    showToast('All data cleared.');
  }

  /* Events */

  el.modeButtons.forEach((button) => {
    button.addEventListener('click', () => setMode(button.dataset.mode));
  });

  el.toggleBtn.addEventListener('click', () => {
    if (state.running) {
      pauseTimer();
    } else {
      startTimer();
    }
  });

  el.resetBtn.addEventListener('click', resetTimer);

  el.taskForm.addEventListener('submit', (event) => {
    event.preventDefault();
    addTask(el.taskInput.value);
  });

  el.clearDoneBtn.addEventListener('click', clearDoneTasks);
  el.clearDataBtn.addEventListener('click', clearAllData);

  document.addEventListener('keydown', (event) => {
    if (event.defaultPrevented || event.repeat) return;
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.code !== 'Space' && event.key !== ' ') return;

    const target = event.target;
    const tag = target && target.tagName;
    if (
      tag === 'INPUT' ||
      tag === 'TEXTAREA' ||
      tag === 'SELECT' ||
      tag === 'BUTTON' ||
      tag === 'A' ||
      (target && target.isContentEditable)
    ) {
      return;
    }

    event.preventDefault();
    if (state.running) {
      pauseTimer();
    } else {
      startTimer();
    }
  });

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) tick();
  });

  window.setInterval(ensureToday, 60000);

  /* Start */

  load();
  renderDate();
  renderTimer();
  renderTasks();
  renderSessions();
})();
