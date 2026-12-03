import { notices as defaultNotices } from "./notices.js";

const screens = document.querySelectorAll(".screen");
const show = (id) => {
  screens.forEach((s) => {
    s.classList.toggle("hidden", s.id !== id);
  });
};

// Show splash screen for 2 seconds, then open the Notices Board
setTimeout(() => show("board"), 2000);

// State (stored in localStorage so custom posts and pins persist)
let allNotices = JSON.parse(localStorage.getItem("palapadNotices")) ?? [...defaultNotices];
let pinnedIds = JSON.parse(localStorage.getItem("palapadPinned")) ?? [];
let activeCategory = "All";

// UI elements for Guest vs. Logged-In state
const openLoginBtn = document.querySelector("#openLogin");
const openRegisterBtn = document.querySelector("#openRegister");
const logoutBtn = document.querySelector("#logout");
const userBadge = document.querySelector("#userBadge");
const portalTag = document.querySelector("#portalTag");
const welcomeText = document.querySelector("#welcomeText");
const welcomeSubtext = document.querySelector("#welcomeSubtext");
const addNoticePanel = document.querySelector("#addNoticePanel");
const aboutSection = document.querySelector("#aboutSection");
const contactSection = document.querySelector("#contactSection");
const noticeEmailInput = document.querySelector("#noticeEmail");
const noticeDateInput = document.querySelector("#noticeDate");

// Default the date picker to today's date
if (noticeDateInput) {
  noticeDateInput.valueAsDate = new Date();
}

const updateAuthUI = (user) => {
  if (user) {
    userBadge.textContent = `Logged in: ${user.name}`;
    portalTag.textContent = "Student / Parent Portal • Week 4";
    welcomeText.textContent = `Welcome, ${user.name}!`;
    welcomeSubtext.textContent =
      "You are logged in to the Palapad, San Fabian, Pangasinan School Notices Board. Pin important updates or share a new notice below.";
    openLoginBtn.classList.add("hidden");
    openRegisterBtn.classList.add("hidden");
    logoutBtn.classList.remove("hidden");
    if (noticeEmailInput) noticeEmailInput.value = user.email;
  } else {
    userBadge.textContent = "Guest View • San Fabian, Pangasinan";
    portalTag.textContent = "Guest Portal • Week 4";
    welcomeText.textContent = "Welcome to Palapad, San Fabian, Pangasinan";
    welcomeSubtext.textContent =
      "Browse public school announcements, schedules, and campus updates, or post an update to keep the school community informed.";
    openLoginBtn.classList.remove("hidden");
    openRegisterBtn.classList.remove("hidden");
    logoutBtn.classList.add("hidden");
  }
};

// Navigation, Post Notice Drawer, About/Contact Drawers & Auth Screen Switching
document.addEventListener("click", (e) => {
  const id = e.target.id;

  if (id === "toLogin" || id === "openLogin") {
    e.preventDefault();
    show("login");
  }
  if (id === "toRegister" || id === "openRegister") {
    e.preventDefault();
    show("register");
  }
  if (e.target.classList.contains("backToBoard")) {
    e.preventDefault();
    show("board");
  }
  if (id === "openAboutBtn") {
    aboutSection.classList.toggle("hidden");
    contactSection.classList.add("hidden");
  }
  if (id === "openContactBtn") {
    contactSection.classList.toggle("hidden");
    aboutSection.classList.add("hidden");
  }
  if (e.target.classList.contains("close-drawer")) {
    const targetId = e.target.dataset.target;
    document.getElementById(targetId)?.classList.add("hidden");
  }
  if (id === "openAddNotice" || id === "heroPostBtn") {
    addNoticePanel.classList.remove("hidden");
    addNoticePanel.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  if (id === "closeAddNotice") {
    addNoticePanel.classList.add("hidden");
  }
  if (id === "logout") {
    localStorage.removeItem("currentUser");
    updateAuthUI(null);
    show("login");
  }
});

// LocalStorage User Management
const getUsers = () => {
  const raw = localStorage.getItem("users");
  return JSON.parse(raw) ?? [];
};

const regForm = document.querySelector("#regForm");
const regMsg = document.querySelector("#regMsg");

regForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const f = regForm.elements;
  regMsg.textContent = "";

  try {
    if (f.password.value.length < 8)
      throw new Error("Password must be at least 8 characters");
    if (f.password.value !== f.confirm.value)
      throw new Error("Passwords do not match");

    const email = f.email.value.trim().toLowerCase();
    if (getUsers().some((u) => u.email === email))
      throw new Error("Email already registered");

    const users = [
      ...getUsers(),
      {
        name: f.name.value.trim(),
        email,
        password: f.password.value,
      },
    ];

    localStorage.setItem("users", JSON.stringify(users));
    regForm.reset();
    show("login");
  } catch (error) {
    regMsg.textContent = error.message;
  }
});

const logForm = document.querySelector("#logForm");
const logMsg = document.querySelector("#logMsg");

logForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const f = logForm.elements;
  logMsg.textContent = "";

  const mail = f.email.value.trim().toLowerCase();
  const user = getUsers().find((u) => u.email === mail);

  if (user?.password === f.password.value) {
    localStorage.setItem("currentUser", JSON.stringify(user));
    updateAuthUI(user);
    logForm.reset();
    show("board");
  } else {
    logMsg.textContent = "Wrong email or password";
  }
});

// Restore logged-in session if active
const savedUser = JSON.parse(localStorage.getItem("currentUser"));
if (savedUser) {
  updateAuthUI(savedUser);
}

// Submit New Notice (Title, Category, Date, Message, Email)
const noticeForm = document.querySelector("#noticeForm");
noticeForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const f = noticeForm.elements;
  const activeUser = JSON.parse(localStorage.getItem("currentUser"));

  const rawDate = f.date.value;
  const formattedDate = rawDate
    ? new Date(`${rawDate}T00:00:00`).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : new Date().toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      });

  const newNotice = {
    id: Date.now(),
    tag: f.tag.value,
    date: formattedDate,
    author: activeUser?.name ?? f.email.value.trim(),
    title: f.title.value.trim(),
    message: f.message.value.trim(),
  };

  allNotices = [newNotice, ...allNotices];
  localStorage.setItem("palapadNotices", JSON.stringify(allNotices));
  noticeForm.reset();
  if (noticeDateInput) noticeDateInput.valueAsDate = new Date();
  if (activeUser && noticeEmailInput) noticeEmailInput.value = activeUser.email;
  addNoticePanel.classList.add("hidden");
  applyFilters();
});

// Notices Rendering, Pinning, Category Filters & Live Search
const noticesContainer = document.querySelector(".notices");
const searchInput = document.querySelector("#search");
const clearSearchBtn = document.querySelector("#clearSearch");
const noticeCount = document.querySelector("#noticeCount");
const filterButtons = document.querySelectorAll(".filter-chip");

const togglePin = (id) => {
  if (pinnedIds.includes(id)) {
    pinnedIds = pinnedIds.filter((item) => item !== id);
  } else {
    pinnedIds = [...pinnedIds, id];
  }
  localStorage.setItem("palapadPinned", JSON.stringify(pinnedIds));
  applyFilters();
};

const renderNotices = (items) => {
  noticesContainer.innerHTML = "";
  noticeCount.textContent = `${items.length} ${items.length === 1 ? "Notice" : "Notices"}`;

  if (items.length === 0) {
    noticesContainer.innerHTML = `<p class="empty-search">No matching notices found. Try clearing your search or selecting "All".</p>`;
    return;
  }

  // Sort pinned notices first
  const sorted = [...items].sort((a, b) => {
    const aPin = pinnedIds.includes(a.id) ? 1 : 0;
    const bPin = pinnedIds.includes(b.id) ? 1 : 0;
    return bPin - aPin;
  });

  sorted.forEach((n) => {
    const isPinned = pinnedIds.includes(n.id);
    const article = document.createElement("article");
    article.className = isPinned ? "notice pinned" : "notice";

    const topRow = document.createElement("div");
    topRow.className = "notice-top";

    const tag = document.createElement("span");
    tag.className = "tag";
    tag.textContent = n.tag;

    const pinBtn = document.createElement("button");
    pinBtn.type = "button";
    pinBtn.className = isPinned ? "pin-btn active" : "pin-btn";
    pinBtn.textContent = isPinned ? "📌 Pinned" : "Pin";
    pinBtn.addEventListener("click", () => togglePin(n.id));

    topRow.append(tag, pinBtn);

    const bodyDiv = document.createElement("div");
    const heading = document.createElement("h3");
    heading.textContent = n.title;

    const desc = document.createElement("p");
    desc.textContent = n.message;
    bodyDiv.append(heading, desc);

    const footerRow = document.createElement("div");
    footerRow.className = "notice-footer";
    footerRow.innerHTML = `<span>${n.author ?? "Palapad School"}</span><span>${n.date ?? "Recent"}</span>`;

    article.append(topRow, bodyDiv, footerRow);
    noticesContainer.appendChild(article);
  });
};

const applyFilters = () => {
  const query = searchInput.value.trim().toLowerCase();
  clearSearchBtn.classList.toggle("hidden", query.length === 0);

  const matches = allNotices.filter((n) => {
    const matchesCategory = activeCategory === "All" || n.tag === activeCategory;
    const matchesQuery =
      n.title.toLowerCase().includes(query) ||
      n.message.toLowerCase().includes(query) ||
      n.tag.toLowerCase().includes(query);
    return matchesCategory && matchesQuery;
  });

  renderNotices(matches);
};

searchInput.addEventListener("input", applyFilters);

clearSearchBtn.addEventListener("click", () => {
  searchInput.value = "";
  applyFilters();
  searchInput.focus();
});

filterButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    filterButtons.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    activeCategory = btn.dataset.category;
    applyFilters();
  });
});

applyFilters();

// Theme Toggle (Light / Dark Earth & Forest with Symbols)
const root = document.documentElement;
const toggle = document.querySelector("#themeToggle");

const setTheme = (name) => {
  const dark = name === "dark";
  root.dataset.theme = name;
  toggle.textContent = dark ? "☀️ Light" : "🌙 Dark";
  localStorage.setItem("theme", name);
};

const systemDark = matchMedia("(prefers-color-scheme: dark)").matches;
const savedTheme = localStorage.getItem("theme");
setTheme(savedTheme ?? (systemDark ? "dark" : "light"));

toggle.onclick = () => {
  const dark = root.dataset.theme === "dark";
  setTheme(dark ? "light" : "dark");
};
