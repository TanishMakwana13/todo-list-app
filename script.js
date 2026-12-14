
const taskForm = document.getElementById("taskForm");
const taskInput = document.getElementById("taskInput");
const taskDetails = document.getElementById("taskDetails");
const taskPriority = document.getElementById("taskPriority");
const taskDate = document.getElementById("taskDate");

const taskList = document.getElementById("taskList");
const emptyState = document.getElementById("emptyState");
const searchInput = document.getElementById("searchInput");
const sortSelect = document.getElementById("sortSelect");
const filterButtons = document.querySelectorAll(".filter-btn");

const totalCount = document.getElementById("totalCount");
const pendingCount = document.getElementById("pendingCount");
const completedCount = document.getElementById("completedCount");
const overdueCount = document.getElementById("overdueCount");
const progressBar = document.getElementById("progressBar");
const progressPercent = document.getElementById("progressPercent");
const listSummary = document.getElementById("listSummary");

const clearCompletedBtn = document.getElementById("clearCompleted");
const deleteAllBtn = document.getElementById("deleteAll");
const themeBtn = document.getElementById("themeBtn");

let tasks = loadTasks();
let currentFilter = "all";

function loadTasks() {
  try {
    const saved = JSON.parse(localStorage.getItem("taskFlowTasks"));
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function saveTasks() {
  localStorage.setItem("taskFlowTasks", JSON.stringify(tasks));
}

function createId() {
  return Date.now().toString() + Math.random().toString(16).slice(2);
}

function isOverdue(task) {
  if (!task.dueDate || task.completed) return false;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const due = new Date(task.dueDate + "T00:00:00");

  return due < today;
}

function formatDate(dateString) {
  if (!dateString) return "";

  const date = new Date(dateString + "T00:00:00");

  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric"
  });
}

function updateStats() {
  const total = tasks.length;
  const completed = tasks.filter(task => task.completed).length;
  const pending = total - completed;
  const overdue = tasks.filter(isOverdue).length;

  totalCount.textContent = total;
  pendingCount.textContent = pending;
  completedCount.textContent = completed;
  overdueCount.textContent = overdue;

  const percent = total === 0 ? 0 : Math.round((completed / total) * 100);

  progressPercent.textContent = percent + "%";
  progressBar.style.width = percent + "%";

  listSummary.textContent = `${tasks.length} total task${tasks.length === 1 ? "" : "s"}`;
}

function getVisibleTasks() {
  let visible = [...tasks];

  if (currentFilter === "pending") {
    visible = visible.filter(task => !task.completed);
  }

  if (currentFilter === "completed") {
    visible = visible.filter(task => task.completed);
  }

  const query = searchInput.value.trim().toLowerCase();

  if (query) {
    visible = visible.filter(task =>
      task.title.toLowerCase().includes(query) ||
      task.description.toLowerCase().includes(query) ||
      task.priority.toLowerCase().includes(query)
    );
  }

  const sortMode = sortSelect.value;

  if (sortMode === "created") {
    visible.sort((a, b) => b.createdAt - a.createdAt);
  }

  if (sortMode === "due") {
    visible.sort((a, b) => {
      if (!a.dueDate) return 1;
      if (!b.dueDate) return -1;
      return a.dueDate.localeCompare(b.dueDate);
    });
  }

  if (sortMode === "priority") {
    const priorityOrder = { High: 1, Medium: 2, Low: 3 };

    visible.sort((a, b) =>
      priorityOrder[a.priority] - priorityOrder[b.priority]
    );
  }

  if (sortMode === "alphabetical") {
    visible.sort((a, b) => a.title.localeCompare(b.title));
  }

  return visible;
}

function renderTasks() {
  taskList.innerHTML = "";

  const visibleTasks = getVisibleTasks();

  emptyState.style.display = visibleTasks.length === 0 ? "block" : "none";

  visibleTasks.forEach(task => {
    const item = document.createElement("article");
    item.className = "task-item" + (task.completed ? " completed" : "");

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.className = "task-check";
    checkbox.checked = task.completed;
    checkbox.setAttribute("aria-label", "Mark task complete");

    checkbox.addEventListener("change", () => {
      toggleTask(task.id);
    });

    const content = document.createElement("div");
    content.className = "task-content";

    const title = document.createElement("h3");
    title.className = "task-title";
    title.textContent = task.title;

    content.appendChild(title);

    if (task.description) {
      const description = document.createElement("p");
      description.className = "task-description";
      description.textContent = task.description;
      content.appendChild(description);
    }

    const meta = document.createElement("div");
    meta.className = "task-meta";

    const priority = document.createElement("span");
    priority.className = "badge priority-" + task.priority.toLowerCase();
    priority.textContent = task.priority + " Priority";

    meta.appendChild(priority);

    if (task.dueDate) {
      const due = document.createElement("span");
      due.className = "due-date" + (isOverdue(task) ? " overdue" : "");
      due.textContent = (isOverdue(task) ? "⚠ Overdue: " : "📅 Due: ") + formatDate(task.dueDate);
      meta.appendChild(due);
    }

    content.appendChild(meta);

    const actions = document.createElement("div");
    actions.className = "task-actions";

    const editBtn = document.createElement("button");
    editBtn.className = "action-btn";
    editBtn.textContent = "✎ Edit";
    editBtn.addEventListener("click", () => editTask(task.id));

    const deleteBtn = document.createElement("button");
    deleteBtn.className = "action-btn";
    deleteBtn.textContent = "✕ Delete";
    deleteBtn.addEventListener("click", () => deleteTask(task.id));

    actions.appendChild(editBtn);
    actions.appendChild(deleteBtn);

    item.appendChild(checkbox);
    item.appendChild(content);
    item.appendChild(actions);

    taskList.appendChild(item);
  });

  updateStats();
}

taskForm.addEventListener("submit", event => {
  event.preventDefault();

  const title = taskInput.value.trim();

  if (!title) {
    alert("Please enter a task name.");
    taskInput.focus();
    return;
  }

  const newTask = {
    id: createId(),
    title,
    description: taskDetails.value.trim(),
    priority: taskPriority.value,
    dueDate: taskDate.value,
    completed: false,
    createdAt: Date.now()
  };

  tasks.push(newTask);

  saveTasks();
  renderTasks();

  taskForm.reset();
  taskPriority.value = "Medium";
  taskInput.focus();
});

function toggleTask(id) {
  tasks = tasks.map(task =>
    task.id === id
      ? { ...task, completed: !task.completed }
      : task
  );

  saveTasks();
  renderTasks();
}

function deleteTask(id) {
  const confirmed = confirm("Are you sure you want to delete this task?");

  if (!confirmed) return;

  tasks = tasks.filter(task => task.id !== id);

  saveTasks();
  renderTasks();
}

function editTask(id) {
  const task = tasks.find(task => task.id === id);

  if (!task) return;

  const newTitle = prompt("Edit task name:", task.title);

  if (newTitle === null) return;

  if (!newTitle.trim()) {
    alert("Task name cannot be empty.");
    return;
  }

  const newDescription = prompt("Edit description:", task.description);

  if (newDescription === null) return;

  const newPriority = prompt(
    "Enter priority: High, Medium, or Low",
    task.priority
  );

  if (newPriority === null) return;

  const priority = newPriority.trim().toLowerCase();

  if (!["high", "medium", "low"].includes(priority)) {
    alert("Invalid priority. Use High, Medium, or Low.");
    return;
  }

  const newDate = prompt(
    "Edit due date (YYYY-MM-DD), or leave empty:",
    task.dueDate
  );

  if (newDate === null) return;

  if (newDate && !/^\d{4}-\d{2}-\d{2}$/.test(newDate)) {
    alert("Please enter date in YYYY-MM-DD format.");
    return;
  }

  tasks = tasks.map(item =>
    item.id === id
      ? {
          ...item,
          title: newTitle.trim(),
          description: newDescription.trim(),
          priority: priority.charAt(0).toUpperCase() + priority.slice(1),
          dueDate: newDate
        }
      : item
  );

  saveTasks();
  renderTasks();
}

filterButtons.forEach(button => {
  button.addEventListener("click", () => {
    filterButtons.forEach(btn => btn.classList.remove("active"));

    button.classList.add("active");
    currentFilter = button.dataset.filter;

    renderTasks();
  });
});

searchInput.addEventListener("input", renderTasks);
sortSelect.addEventListener("change", renderTasks);

clearCompletedBtn.addEventListener("click", () => {
  const completed = tasks.filter(task => task.completed).length;

  if (completed === 0) {
    alert("No completed tasks to clear.");
    return;
  }

  if (!confirm(`Delete ${completed} completed task(s)?`)) return;

  tasks = tasks.filter(task => !task.completed);

  saveTasks();
  renderTasks();
});

deleteAllBtn.addEventListener("click", () => {
  if (tasks.length === 0) {
    alert("Your task list is already empty.");
    return;
  }

  if (!confirm("Delete ALL tasks? This cannot be undone.")) return;

  tasks = [];

  saveTasks();
  renderTasks();
});

themeBtn.addEventListener("click", () => {
  document.body.classList.toggle("dark");

  const dark = document.body.classList.contains("dark");

  themeBtn.textContent = dark ? "☀️ Light Mode" : "🌙 Dark Mode";

  localStorage.setItem("taskFlowTheme", dark ? "dark" : "light");
});

function updateDate() {
  const now = new Date();

  document.getElementById("dayName").textContent =
    now.toLocaleDateString("en-IN", { weekday: "long" });

  document.getElementById("currentDate").textContent =
    now.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "long",
      year: "numeric"
    });
}

const savedTheme = localStorage.getItem("taskFlowTheme");

if (savedTheme === "dark") {
  document.body.classList.add("dark");
  themeBtn.textContent = "☀️ Light Mode";
}

updateDate();
renderTasks();
