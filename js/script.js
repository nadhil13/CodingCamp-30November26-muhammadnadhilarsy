/* ============================================================
   Today: a small life dashboard
   Vanilla JS, no dependencies. All data in localStorage.

   Layout of this file:
   1. Storage helper (with error state handling)
   2. Theme
   3. Greeting, clock and custom name
   4. Focus timer
   5. To-dos
   6. Quick links
   ============================================================ */

(function () {
  'use strict';

  /* ---------- 1. Storage helper ---------- */

  // Returns a safe wrapper: if localStorage is unavailable
  // (blocked, quota, private mode), the app keeps working in memory.
  function makeStorage() {
    try {
      const probe = '__today_probe__';
      localStorage.setItem(probe, '1');
      localStorage.removeItem(probe);
      return {
        get: function (key, fallback) {
          try {
            const raw = localStorage.getItem(key);
            return raw === null ? fallback : JSON.parse(raw);
          } catch (err) {
            return fallback;
          }
        },
        set: function (key, value) {
          try {
            localStorage.setItem(key, JSON.stringify(value));
            return true;
          } catch (err) {
            return false;
          }
        }
      };
    } catch (err) {
      const memory = Object.create(null);
      return {
        get: function (key, fallback) {
          return key in memory ? memory[key] : fallback;
        },
        set: function (key, value) {
          memory[key] = value;
          return false; // signals: not persisted
        }
      };
    }
  }

  const store = makeStorage();
  if (!store.set('today.ok', true)) {
    const banner = document.getElementById('storageBanner');
    if (banner) banner.hidden = false;
  }

  const KEYS = {
    theme: 'today.theme',
    name: 'today.name',
    todos: 'today.todos',
    links: 'today.links'
  };

  function makeId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  /* ---------- 2. Theme (light / dark) ---------- */

  const themeToggle = document.getElementById('themeToggle');

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    themeToggle.textContent = theme === 'dark' ? 'Light mode' : 'Dark mode';
  }

  const initialTheme =
    store.get(KEYS.theme, null) ||
    (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light');

  applyTheme(initialTheme);

  themeToggle.addEventListener('click', function () {
    const next =
      document.documentElement.getAttribute('data-theme') === 'dark'
        ? 'light'
        : 'dark';
    applyTheme(next);
    store.set(KEYS.theme, next);
  });

  /* ---------- 3. Greeting, clock, custom name ---------- */

  const dateline = document.getElementById('dateline');
  const greetingText = document.getElementById('greetingText');
  const greetingName = document.getElementById('greetingName');
  const clock = document.getElementById('clock');
  const editNameBtn = document.getElementById('editNameBtn');

  function greetingFor(hour) {
    if (hour < 5) return 'Still up';
    if (hour < 11) return 'Good morning';
    if (hour < 15) return 'Good afternoon';
    if (hour < 19) return 'Good evening';
    return 'Good night';
  }

  function renderName() {
    const name = store.get(KEYS.name, '');
    greetingName.textContent = name ? ', ' + name : '';
    editNameBtn.textContent = name ? 'Change name' : 'Set name';
  }

  function tick() {
    const now = new Date();
    const time = now.toLocaleTimeString([], { hour12: false });
    clock.textContent = time;
    dateline.textContent = now.toLocaleDateString(undefined, {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
    const hourGreeting = greetingFor(now.getHours());
    if (greetingText.textContent !== hourGreeting) {
      greetingText.textContent = hourGreeting;
    }
  }

  // Inline prompt-less name editing: clicking the button turns the
  // greeting itself into an input, Escape cancels, Enter saves.
  editNameBtn.addEventListener('click', function () {
    if (greetingName.querySelector('input')) return; // already editing

    const input = document.createElement('input');
    input.type = 'text';
    input.value = store.get(KEYS.name, '');
    input.maxLength = 30;
    input.setAttribute('aria-label', 'Your name, shown in the greeting');
    input.className = 'todo-edit';

    const current = greetingName.textContent;
    greetingName.textContent = '';
    greetingName.appendChild(input);
    input.focus();
    input.select();

    function finish() {
      input.remove();
      renderName();
      editNameBtn.focus();
    }

    input.addEventListener('keydown', function (event) {
      if (event.key === 'Enter') {
        const value = input.value.trim();
        if (value) store.set(KEYS.name, value);
        finish();
      } else if (event.key === 'Escape') {
        input.value = ''; // forces finish() to restore saved name
        finish();
      }
    });
    input.addEventListener('blur', function () {
      if (greetingName.querySelector('input') !== input) return;
      const value = input.value.trim();
      if (value) store.set(KEYS.name, value);
      finish();
    });
  });

  renderName();
  tick();
  setInterval(tick, 1000);

  /* ---------- 4. Focus timer ---------- */

  const FOCUS_SECONDS = 25 * 60;

  const timerPanel = document.querySelector('.panel-timer');
  const timerDisplay = document.getElementById('timerDisplay');
  const timerNote = document.getElementById('timerNote');
  const timerStart = document.getElementById('timerStart');
  const timerReset = document.getElementById('timerReset');

  let remaining = FOCUS_SECONDS;
  let intervalId = null;

  function format(seconds) {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return m + ':' + String(s).padStart(2, '0');
  }

  function renderTimer() {
    timerDisplay.textContent = format(remaining);
    const running = intervalId !== null;
    timerStart.textContent = running ? 'Stop' : 'Start';
    timerPanel.classList.toggle('is-running', running);
    if (intervalId === null && remaining === FOCUS_SECONDS) {
      timerNote.textContent = 'Twenty-five minutes on one thing.';
    } else if (remaining === 0) {
      timerNote.textContent = 'Session complete. Take a short break, then reset.';
    } else if (intervalId === null) {
      timerNote.textContent = 'Paused at ' + format(remaining) + '. Start to continue.';
    } else {
      timerNote.textContent = 'Focusing. One thing, twenty-five minutes.';
    }
  }

  function startInterval() {
    intervalId = setInterval(function () {
      remaining -= 1;
      if (remaining <= 0) {
        remaining = 0;
        stopInterval();
      }
      renderTimer();
    }, 1000);
  }

  function stopInterval() {
    if (intervalId !== null) {
      clearInterval(intervalId);
      intervalId = null;
    }
  }

  timerStart.addEventListener('click', function () {
    if (intervalId !== null) {
      stopInterval();
    } else if (remaining === 0) {
      remaining = FOCUS_SECONDS;
      startInterval();
    } else {
      startInterval();
    }
    renderTimer();
  });

  timerReset.addEventListener('click', function () {
    stopInterval();
    remaining = FOCUS_SECONDS;
    renderTimer();
  });

  renderTimer();

  /* ---------- 5. To-dos ---------- */

  const todoForm = document.getElementById('todoForm');
  const todoInput = document.getElementById('todoInput');
  const todoError = document.getElementById('todoError');
  const todoList = document.getElementById('todoList');
  const todoEmpty = document.getElementById('todoEmpty');
  const todoCount = document.getElementById('todoCount');

  let todos = store.get(KEYS.todos, []);
  if (!Array.isArray(todos)) todos = [];

  function todoExists(text) {
    const needle = text.trim().toLowerCase();
    return todos.some(function (t) {
      return t.text.trim().toLowerCase() === needle;
    });
  }

  function showTodoError(message) {
    todoError.textContent = message;
    todoError.hidden = false;
  }

  function hideTodoError() {
    todoError.hidden = true;
    todoError.textContent = '';
  }

  function saveTodos() {
    store.set(KEYS.todos, todos);
  }

  function renderTodos() {
    todoList.textContent = '';
    todoEmpty.hidden = todos.length > 0;

    todos.forEach(function (todo) {
      const li = document.createElement('li');
      li.className = 'todo-item' + (todo.done ? ' is-done' : '');
      li.dataset.id = todo.id;

      // Done checkbox
      const check = document.createElement('input');
      check.type = 'checkbox';
      check.checked = todo.done;
      check.setAttribute('aria-label', 'Mark "' + todo.text + '" as done');
      check.addEventListener('change', function () {
        todo.done = check.checked;
        saveTodos();
        renderTodos();
      });

      // Text
      const span = document.createElement('span');
      span.className = 'todo-text';
      span.textContent = todo.text;

      // Edit button
      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'btn btn-quiet';
      editBtn.textContent = 'Edit';
      editBtn.setAttribute('aria-label', 'Edit task "' + todo.text + '"');
      editBtn.addEventListener('click', function () {
        startTodoEdit(li, todo, span);
      });

      // Delete button
      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'btn btn-quiet btn-danger';
      delBtn.textContent = 'Delete';
      delBtn.setAttribute('aria-label', 'Delete task "' + todo.text + '"');
      delBtn.addEventListener('click', function () {
        todos = todos.filter(function (t) { return t.id !== todo.id; });
        saveTodos();
        renderTodos();
      });

      li.append(check, span, editBtn, delBtn);
      todoList.appendChild(li);
    });

    const open = todos.filter(function (t) { return !t.done; }).length;
    if (todos.length > 0) {
      todoCount.hidden = false;
      todoCount.textContent =
        open === 1 ? '1 task open.' : open + ' tasks open, ' +
        (todos.length - open) + ' done.';
    } else {
      todoCount.hidden = true;
    }
  }

  function startTodoEdit(li, todo, span) {
    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'todo-edit';
    input.value = todo.text;
    input.maxLength = 120;
    input.setAttribute('aria-label', 'Edit task text');

    span.replaceWith(input);
    input.focus();
    input.select();

    let cancelled = false;

    function finish() {
      input.remove();
      if (!cancelled && input.value.trim() && input.value.trim() !== todo.text) {
        const value = input.value.trim();
        const clash = todos.some(function (t) {
          return t.id !== todo.id &&
            t.text.trim().toLowerCase() === value.toLowerCase();
        });
        if (clash) {
          showTodoError('"' + value + '" is already on your list.');
        } else {
          todo.text = value;
          hideTodoError();
          saveTodos();
        }
      }
      renderTodos();
    }

    input.addEventListener('keydown', function (event) {
      if (event.key === 'Enter') {
        input.blur();
      } else if (event.key === 'Escape') {
        cancelled = true;
        input.blur();
      }
    });
    input.addEventListener('blur', finish);
  }

  todoForm.addEventListener('submit', function (event) {
    event.preventDefault();
    const value = todoInput.value.trim();

    if (!value) {
      showTodoError('Write the task first, then add it.');
      todoInput.focus();
      return;
    }
    if (todoExists(value)) {
      showTodoError('"' + value + '" is already on your list.');
      todoInput.focus();
      return;
    }

    hideTodoError();
    todos.push({ id: makeId(), text: value, done: false });
    saveTodos();
    todoInput.value = '';
    todoInput.focus();
    renderTodos();
  });

  renderTodos();

  /* ---------- 6. Quick links ---------- */

  const linkForm = document.getElementById('linkForm');
  const linkName = document.getElementById('linkName');
  const linkUrl = document.getElementById('linkUrl');
  const linkError = document.getElementById('linkError');
  const linkList = document.getElementById('linkList');
  const linkEmpty = document.getElementById('linkEmpty');

  let links = store.get(KEYS.links, []);
  if (!Array.isArray(links)) links = [];

  function saveLinks() {
    store.set(KEYS.links, links);
  }

  function safeUrl(value) {
    const trimmed = value.trim();
    if (/^https?:\/\//i.test(trimmed)) return trimmed;
    if (/^[\w.-]+\.[a-z]{2,}([/?#].*)?$/i.test(trimmed)) {
      return 'https://' + trimmed;
    }
    return null;
  }

  function showLinkError(message) {
    linkError.textContent = message;
    linkError.hidden = false;
  }

  function renderLinks() {
    linkList.textContent = '';
    linkEmpty.hidden = links.length > 0;

    links.forEach(function (link) {
      const li = document.createElement('li');
      li.className = 'link-item';

      const a = document.createElement('a');
      a.href = link.url;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.textContent = link.title;

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'btn btn-quiet btn-danger';
      delBtn.textContent = '×';
      delBtn.setAttribute(
        'aria-label',
        'Remove link "' + link.title + '" (' + link.url + ')'
      );
      delBtn.addEventListener('click', function () {
        links = links.filter(function (l) { return l.id !== link.id; });
        saveLinks();
        renderLinks();
      });

      li.append(a, delBtn);
      linkList.appendChild(li);
    });
  }

  linkForm.addEventListener('submit', function (event) {
    event.preventDefault();
    const title = linkName.value.trim();
    const url = safeUrl(linkUrl.value);

    if (!title) {
      showLinkError('Give the link a name so you recognise it.');
      linkName.focus();
      return;
    }
    if (!url) {
      showLinkError('That does not look like a web address.');
      linkUrl.focus();
      return;
    }
    const clash = links.some(function (l) {
      return l.url.replace(/\/+$/, '') === url.replace(/\/+$/, '');
    });
    if (clash) {
      showLinkError('You already saved that address.');
      linkUrl.focus();
      return;
    }

    linkError.hidden = true;
    links.push({ id: makeId(), title: title, url: url });
    saveLinks();
    linkName.value = '';
    linkUrl.value = '';
    linkName.focus();
    renderLinks();
  });

  renderLinks();
})();
