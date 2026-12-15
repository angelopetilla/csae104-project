import { notices as defaultNotices } from "./notices.js";

const screens = [...document.querySelectorAll(".screen")];
const sideTabs = [...document.querySelectorAll(".side-tab")];
const tabPanels = [...document.querySelectorAll(".tab-panel")];
const noticesContainer = document.querySelector(".notices");
const searchInput = document.querySelector("#search");
const clearSearchBtn = document.querySelector("#clearSearch");
const noticeCount = document.querySelector("#noticeCount");
const filterButtons = [...document.querySelectorAll(".filter-chip")];
const noticeForm = document.querySelector("#noticeForm");
const noticeTitleInput = document.querySelector("#noticeTitle");
const noticeTagInput = document.querySelector("#noticeTag");
const noticeMessageInput = document.querySelector("#noticeMessage");
const noticeEmailInput = document.querySelector("#noticeEmail");
const noticeDateInput = document.querySelector("#noticeDate");
const postHeading = document.querySelector("#postPanel h2");
const submitNoticeBtn = document.querySelector(".btn-submit-notice");
const postAuthMessage = document.querySelector("#postAuthMessage");
const aboutDrawer = document.querySelector("#aboutDrawer");
const contactDrawer = document.querySelector("#contactDrawer");
const loginMessage = document.querySelector("#logMsg");
const registerMessage = document.querySelector("#regMsg");

const safeRead = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

let storageAvailable = true;
try {
  const checkKey = "palapadStorageCheck";
  localStorage.setItem(checkKey, "ok");
  localStorage.removeItem(checkKey);
} catch {
  storageAvailable = false;
}

const safeWrite = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    localStorage.setItem("palapadLastUpdated", new Date().toISOString());
    refreshStatus();
    return true;
  } catch {
    storageAvailable = false;
    refreshStatus();
    return false;
  }
};

const savedNotices = safeRead("palapadNotices", null);
let allNotices = Array.isArray(savedNotices)
  ? savedNotices.filter((notice) => notice && typeof notice.title === "string" && typeof notice.message === "string" && typeof notice.tag === "string")
  : [...defaultNotices];
let pinnedIds = safeRead("palapadPinned", []);
if (!Array.isArray(pinnedIds)) pinnedIds = [];
let activeCategory = "All";
let pendingTab = "noticesPanel";
let editingNoticeId = null;

const currentUser = () => {
  const user = safeRead("currentUser", null);
  return user && typeof user.name === "string" && typeof user.email === "string" ? user : null;
};

const showScreen = (id) => {
  screens.forEach((screen) => screen.classList.toggle("hidden", screen.id !== id));
  window.scrollTo({ top: 0, behavior: "smooth" });
};

const resetPostFormMode = () => {
  editingNoticeId = null;
  postHeading.textContent = "Post a Notice";
  submitNoticeBtn.textContent = "Post Notice";
  noticeForm.reset();
  noticeDateInput.value = setTodayDate();
  const user = currentUser();
  if (user) {
    noticeEmailInput.value = user.email;
    noticeEmailInput.readOnly = true;
  } else {
    noticeEmailInput.readOnly = false;
  }
};

const openTab = (panelId, focusPanel = false) => {
  const targetPanel = document.getElementById(panelId);
  if (!targetPanel) return;
  sideTabs.forEach((button) => {
    const selected = button.dataset.tab === panelId;
    button.classList.toggle("active", selected);
    button.setAttribute("aria-selected", String(selected));
    button.tabIndex = selected ? 0 : -1;
  });
  tabPanels.forEach((panel) => panel.classList.toggle("hidden", panel.id !== panelId));
  if (focusPanel) targetPanel.focus();
};

const updateAuthUI = (user) => {
  const signedIn = Boolean(user);
  document.querySelector("#userBadge").textContent = signedIn ? `Logged in: ${user.name}` : "Guest View • San Fabian";
  document.querySelector("#portalTag").textContent = signedIn ? "Student / Parent Portal" : "Guest Portal";
  document.querySelector("#welcomeText").textContent = signedIn ? `Welcome, ${user.name}!` : "Welcome to Palapad, San Fabian, Pangasinan";
  document.querySelector("#welcomeSubtext").textContent = signedIn
    ? "You are logged in to the Palapad, San Fabian, Pangasinan School Notices Board. Pin important updates or share a new notice."
    : "Browse public school announcements, schedules, and campus updates, or post an update to keep the school community informed.";
  document.querySelector("#openLogin").classList.toggle("hidden", signedIn);
  document.querySelector("#openRegister").classList.toggle("hidden", signedIn);
  document.querySelector("#logout").classList.toggle("hidden", !signedIn);
  noticeEmailInput.value = signedIn ? user.email : "";
  noticeEmailInput.readOnly = signedIn;
};

const setTodayDate = () => {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Manila",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
};
noticeDateInput.value = setTodayDate();

const toInputDate = (dateStr) => {
  if (!dateStr) return setTodayDate();
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return setTodayDate();
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Manila",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(parsed);
};

// Password hashes keep the demo from saving clear-text passwords.
const hashPassword = async (password) => {
  if (!window.crypto?.subtle) {
    throw new Error("For demo sign-in, open this page through HTTPS or localhost in a modern browser.");
  }
  const digest = await window.crypto.subtle.digest("SHA-256", new TextEncoder().encode(password));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
};

// Tab keyboard support and section switching
sideTabs.forEach((button, index) => {
  button.addEventListener("click", () => {
    const panelId = button.dataset.tab;
    if (panelId === "postPanel" && editingNoticeId !== null) {
      resetPostFormMode();
    }
    postAuthMessage.textContent = "";
    openTab(panelId);
  });
  button.addEventListener("keydown", (event) => {
    if (!["ArrowDown", "ArrowRight", "ArrowUp", "ArrowLeft", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const next = event.key === "Home" ? 0
      : event.key === "End" ? sideTabs.length - 1
      : (index + (event.key === "ArrowDown" || event.key === "ArrowRight" ? 1 : -1) + sideTabs.length) % sideTabs.length;
    sideTabs[next].focus();
    sideTabs[next].click();
  });
});

// About/contact drawers and screen links
document.addEventListener("click", (event) => {
  const control = event.target.closest("button, a");
  if (!control) return;
  const id = control.id;
  if (id === "openLogin") {
    loginMessage.textContent = "";
    showScreen("login");
  } else if (id === "openRegister" || id === "toRegister") {
    event.preventDefault();
    registerMessage.textContent = "";
    showScreen("register");
  } else if (id === "toLogin") {
    event.preventDefault();
    loginMessage.textContent = "";
    showScreen("login");
  } else if (control.classList.contains("backToBoard")) {
    event.preventDefault();
    showScreen("board");
    openTab("noticesPanel");
  } else if (id === "openAboutBtn") {
    const opening = aboutDrawer.classList.contains("hidden");
    aboutDrawer.classList.toggle("hidden", !opening);
    contactDrawer.classList.add("hidden");
    if (opening) aboutDrawer.querySelector(".btn-drawer-close").focus();
  } else if (id === "openContactBtn") {
    const opening = contactDrawer.classList.contains("hidden");
    contactDrawer.classList.toggle("hidden", !opening);
    aboutDrawer.classList.add("hidden");
    if (opening) contactDrawer.querySelector(".btn-drawer-close").focus();
  } else if (control.dataset.close) {
    document.getElementById(control.dataset.close)?.classList.add("hidden");
    document.getElementById(control.dataset.close === "aboutDrawer" ? "openAboutBtn" : "openContactBtn")?.focus();
  } else if (id === "logout") {
    localStorage.removeItem("currentUser");
    updateAuthUI(null);
    postAuthMessage.textContent = "You are signed out. Public notices remain available.";
    showScreen("board");
    openTab("noticesPanel");
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    const openDrawer = [aboutDrawer, contactDrawer].find((drawer) => !drawer.classList.contains("hidden"));
    if (openDrawer) {
      openDrawer.classList.add("hidden");
      document.querySelector(openDrawer === aboutDrawer ? "#openAboutBtn" : "#openContactBtn").focus();
    }
  }
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    if (document.querySelector("#board").classList.contains("hidden")) {
      showScreen("board");
      openTab("noticesPanel");
    }
    searchInput.focus();
  }
});

// Local demo registration
const regForm = document.querySelector("#regForm");
regForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const fields = regForm.elements;
  registerMessage.className = "message";
  registerMessage.textContent = "";
  try {
    if (fields.password.value.length < 8) throw new Error("Password must be at least 8 characters.");
    if (fields.password.value !== fields.confirm.value) throw new Error("Passwords do not match.");
    const users = safeRead("users", []);
    const savedUsers = Array.isArray(users) ? users : [];
    const email = fields.email.value.trim().toLowerCase();
    if (savedUsers.some((user) => user.email === email)) throw new Error("Email already registered.");
    const passwordHash = await hashPassword(fields.password.value);
    savedUsers.push({ name: fields.name.value.trim(), email, passwordHash });
    if (!safeWrite("users", savedUsers)) throw new Error("Browser storage is unavailable. Your account was not saved.");
    regForm.reset();
    loginMessage.className = "message success";
    loginMessage.textContent = "Demo account created. Log in to continue.";
    showScreen("login");
  } catch (error) {
    registerMessage.textContent = error.message || "We could not create the demo account. Please try again.";
  }
});

const logForm = document.querySelector("#logForm");
logForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  loginMessage.className = "message";
  loginMessage.textContent = "";
  const fields = logForm.elements;
  const email = fields.email.value.trim().toLowerCase();
  try {
    const savedUsers = safeRead("users", []);
    const users = Array.isArray(savedUsers) ? savedUsers : [];
    const userIndex = users.findIndex((candidate) => candidate.email === email);
    const user = users[userIndex];
    const enteredHash = await hashPassword(fields.password.value);
    const matches = user && (user.passwordHash === enteredHash || user.password === fields.password.value);
    if (!matches) {
      loginMessage.textContent = "Wrong email or password.";
      return;
    }
    if (!user.passwordHash && user.password) {
      const migrated = { name: user.name, email: user.email, passwordHash: enteredHash };
      users[userIndex] = migrated;
      safeWrite("users", users);
    }
    const session = { name: user.name, email: user.email };
    try {
      localStorage.setItem("currentUser", JSON.stringify(session));
    } catch {
      loginMessage.textContent = "Browser storage is unavailable. Sign-in could not be saved.";
      return;
    }
    updateAuthUI(session);
    logForm.reset();
    loginMessage.textContent = "";
    showScreen("board");
    openTab(pendingTab);
  } catch (error) {
    loginMessage.textContent = error.message || "Sign-in could not be completed. Please try again.";
  }
});

const storedUser = currentUser();
if (storedUser) updateAuthUI(storedUser);

// Store posts, edits, deletions, and pins locally
const persistNotices = () => safeWrite("palapadNotices", allNotices);

const startEditNotice = (notice) => {
  editingNoticeId = notice.id;
  postHeading.textContent = "Edit Notice";
  submitNoticeBtn.textContent = "Save Changes";
  noticeTitleInput.value = notice.title;
  noticeTagInput.value = notice.tag;
  noticeDateInput.value = toInputDate(notice.date);
  noticeMessageInput.value = notice.message;

  const user = currentUser();
  if (user) {
    noticeEmailInput.value = user.email;
    noticeEmailInput.readOnly = true;
  } else {
    noticeEmailInput.value = notice.email || (notice.author?.includes("@") ? notice.author : "");
    noticeEmailInput.readOnly = false;
  }

  postAuthMessage.className = "message";
  postAuthMessage.textContent = `Editing "${notice.title}"`;
  openTab("postPanel");
  noticeTitleInput.focus();
  window.scrollTo({ top: 0, behavior: "smooth" });
};

const deleteNotice = (id, title) => {
  if (!window.confirm(`Delete "${title}"?`)) return;
  allNotices = allNotices.filter((item) => item.id !== id);
  pinnedIds = pinnedIds.filter((pinnedId) => pinnedId !== id);
  persistNotices();
  safeWrite("palapadPinned", pinnedIds);
  if (editingNoticeId === id) {
    resetPostFormMode();
  }
  applyFilters();
};

noticeForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const user = currentUser();
  const fields = noticeForm.elements;
  const submittedEmail = fields.email.value.trim();
  const selectedDate = fields.date.value;
  const formattedDate = selectedDate
    ? new Intl.DateTimeFormat("en-PH", { dateStyle: "medium", timeZone: "Asia/Manila" }).format(new Date(`${selectedDate}T12:00:00+08:00`))
    : new Intl.DateTimeFormat("en-PH", { dateStyle: "medium", timeZone: "Asia/Manila" }).format(new Date());

  if (editingNoticeId !== null) {
    allNotices = allNotices.map((item) =>
      item.id === editingNoticeId
        ? {
            ...item,
            tag: fields.tag.value,
            date: formattedDate,
            author: user ? user.name : (submittedEmail || item.author || "Guest Contributor"),
            email: submittedEmail,
            title: fields.title.value.trim(),
            message: fields.message.value.trim(),
          }
        : item
    );
  } else {
    const newNotice = {
      id: Date.now(),
      tag: fields.tag.value,
      date: formattedDate,
      author: user ? user.name : (submittedEmail || "Guest Contributor"),
      email: submittedEmail,
      title: fields.title.value.trim(),
      message: fields.message.value.trim(),
    };
    allNotices = [newNotice, ...allNotices];
  }

  persistNotices();
  resetPostFormMode();
  postAuthMessage.className = "message success";
  postAuthMessage.textContent = "Notice saved to this browser’s local demo board.";
  applyFilters();
  openTab("noticesPanel");
  window.scrollTo({ top: 0, behavior: "smooth" });
});

// Search, category filters, notice count, and pins
const togglePin = (id) => {
  pinnedIds = pinnedIds.includes(id) ? pinnedIds.filter((item) => item !== id) : [...pinnedIds, id];
  safeWrite("palapadPinned", pinnedIds);
  applyFilters();
};

const createSvgIcon = (pathD) => {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", pathD);
  svg.append(path);
  return svg;
};

const renderNotices = (items) => {
  noticesContainer.replaceChildren();
  noticeCount.textContent = `${items.length} ${items.length === 1 ? "Notice" : "Notices"}`;
  noticesContainer.setAttribute("aria-busy", "false");
  if (!items.length) {
    const empty = document.createElement("p");
    empty.className = "empty-search";
    empty.textContent = "No matching notices found. Try clearing your search or selecting ‘All’.";
    noticesContainer.append(empty);
    return;
  }
  const sorted = [...items].sort((a, b) => {
    const pinOrder = Number(pinnedIds.includes(b.id)) - Number(pinnedIds.includes(a.id));
    if (pinOrder) return pinOrder;
    const dateA = Date.parse(a.date || "") || Number(a.id) || 0;
    const dateB = Date.parse(b.date || "") || Number(b.id) || 0;
    return dateB - dateA;
  });
  sorted.forEach((notice) => {
    const isPinned = pinnedIds.includes(notice.id);
    const article = document.createElement("article");
    article.className = isPinned ? "notice pinned" : "notice";

    const topRow = document.createElement("div");
    topRow.className = "notice-top";
    const tag = document.createElement("span");
    tag.className = "tag";
    tag.textContent = notice.tag;

    const pinButton = document.createElement("button");
    pinButton.type = "button";
    pinButton.className = isPinned ? "pin-btn active" : "pin-btn";
    pinButton.setAttribute("aria-pressed", String(isPinned));
    pinButton.setAttribute("aria-label", `${isPinned ? "Unpin" : "Pin"} ${notice.title}`);
    const pinLabel = document.createElement("span");
    pinLabel.textContent = isPinned ? "Pinned" : "Pin";
    pinButton.append(createSvgIcon("M8 4h8l-1 6 3 3v2h-5v5l-1 1-1-1v-5H6v-2l3-3-1-6Z"), pinLabel);
    pinButton.addEventListener("click", () => togglePin(notice.id));
    topRow.append(tag, pinButton);

    const title = document.createElement("h3");
    title.textContent = notice.title;
    const message = document.createElement("p");
    message.textContent = notice.message;
    const body = document.createElement("div");
    body.append(title, message);

    const footer = document.createElement("div");
    footer.className = "notice-footer";
    const author = document.createElement("span");
    author.textContent = notice.author || "Palapad School";
    const date = document.createElement("time");
    date.textContent = notice.date || "Recent";
    if (notice.date) date.dateTime = notice.date;
    footer.append(author, date);

    // Edit & Delete action buttons below each notice
    const actionsRow = document.createElement("div");
    actionsRow.className = "notice-actions";

    const editButton = document.createElement("button");
    editButton.type = "button";
    editButton.className = "notice-action-btn edit-btn";
    editButton.setAttribute("aria-label", `Edit ${notice.title}`);
    const editLabel = document.createElement("span");
    editLabel.textContent = "Edit";
    editButton.append(createSvgIcon("M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"), editLabel);
    editButton.addEventListener("click", () => startEditNotice(notice));

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "notice-action-btn delete-btn";
    deleteButton.setAttribute("aria-label", `Delete ${notice.title}`);
    const deleteLabel = document.createElement("span");
    deleteLabel.textContent = "Delete";
    deleteButton.append(createSvgIcon("M3 6h18M8 6V4h8v2m-9 0 1 14h8l1-14M10 11v6M14 11v6"), deleteLabel);
    deleteButton.addEventListener("click", () => deleteNotice(notice.id, notice.title));

    actionsRow.append(editButton, deleteButton);

    article.append(topRow, body, footer, actionsRow);
    noticesContainer.append(article);
  });
};

const applyFilters = () => {
  const query = searchInput.value.trim().toLocaleLowerCase();
  clearSearchBtn.classList.toggle("hidden", !query);
  const matches = allNotices.filter((notice) => {
    const matchesCategory = activeCategory === "All" || notice.tag === activeCategory;
    const haystack = `${notice.title} ${notice.message} ${notice.tag} ${notice.author || ""}`.toLocaleLowerCase();
    return matchesCategory && haystack.includes(query);
  });
  renderNotices(matches);
};

searchInput.addEventListener("input", applyFilters);

clearSearchBtn.addEventListener("click", () => {
  searchInput.value = "";
  applyFilters();
  searchInput.focus();
});

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    activeCategory = button.dataset.category;
    filterButtons.forEach((item) => {
      const selected = item === button;
      item.classList.toggle("active", selected);
      item.setAttribute("aria-pressed", String(selected));
    });
    applyFilters();
  });
});

applyFilters();

// Theme preference
const root = document.documentElement;
const themeToggle = document.querySelector("#themeToggle");

const setTheme = (theme) => {
  const dark = theme === "dark";
  root.dataset.theme = theme;
  themeToggle.setAttribute("aria-pressed", String(dark));
  themeToggle.setAttribute("aria-label", `Switch to ${dark ? "light" : "dark"} theme`);
  themeToggle.querySelector("span").textContent = dark ? "Light theme" : "Dark theme";
  themeToggle.querySelector("svg").innerHTML = dark
    ? '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/>'
    : '<path d="M20.2 15.1A8.5 8.5 0 0 1 8.9 3.8 8.5 8.5 0 1 0 20.2 15.1Z"/>';
  try { localStorage.setItem("theme", theme); } catch { /* Theme still works for this visit. */ }
};

const systemPrefersDark = window.matchMedia?.("(prefers-color-scheme: dark)").matches ?? false;
setTheme(safeRead("theme", systemPrefersDark ? "dark" : "light"));
themeToggle.addEventListener("click", () => setTheme(root.dataset.theme === "dark" ? "light" : "dark"));

// Status explains that this is a local demo and makes no false sync claim.
const status = document.querySelector("#systemStatus");
const statusTitle = document.querySelector("#statusTitle");
const statusDetail = document.querySelector("#statusDetail");
const statusTime = (date) => new Intl.DateTimeFormat("en-PH", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Manila" }).format(date);

function refreshStatus() {
  const online = navigator.onLine;
  const updated = safeRead("palapadLastUpdated", null);
  status.classList.toggle("is-limited", !storageAvailable || !online);
  statusTitle.textContent = storageAvailable ? "Local demo ready" : "Browser storage unavailable";
  statusDetail.textContent = `${online ? "Internet online" : "Offline"} • visible only in this browser${updated ? ` • saved ${statusTime(new Date(updated))}` : " • sample board"}`;
}

window.addEventListener("online", refreshStatus);
window.addEventListener("offline", refreshStatus);
window.setInterval(refreshStatus, 60_000);
refreshStatus();

// Restore a local demo session and show the board after its short welcome.
const existingSession = currentUser();
if (existingSession) updateAuthUI(existingSession);
window.setTimeout(() => {
  showScreen("board");
  openTab("noticesPanel");
}, 650);
