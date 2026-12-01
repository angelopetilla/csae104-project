import { notices } from "./notices.js";

const screens = document.querySelectorAll(".screen");
const show = (id) => {
  screens.forEach((s) => {
    s.classList.toggle("hidden", s.id !== id);
  });
};

// Show splash screen for 2 seconds, then open the Notices Board
setTimeout(() => show("board"), 2000);

// UI elements for Guest vs. Logged-In state
const openLoginBtn = document.querySelector("#openLogin");
const openRegisterBtn = document.querySelector("#openRegister");
const logoutBtn = document.querySelector("#logout");
const userBadge = document.querySelector("#userBadge");
const portalTag = document.querySelector("#portalTag");
const welcomeText = document.querySelector("#welcomeText");
const welcomeSubtext = document.querySelector("#welcomeSubtext");

const updateAuthUI = (user) => {
  if (user) {
    userBadge.textContent = `Logged in: ${user.name}`;
    portalTag.textContent = "Student / Parent Portal • Week 4";
    welcomeText.textContent = `Welcome, ${user.name}!`;
    welcomeSubtext.textContent =
      "You are logged in to the Palapad, San Fabian, Pangasinan School Notices Board.";
    openLoginBtn.classList.add("hidden");
    openRegisterBtn.classList.add("hidden");
    logoutBtn.classList.remove("hidden");
  } else {
    userBadge.textContent = "Guest View • San Fabian, Pangasinan";
    portalTag.textContent = "Guest Portal • Week 4";
    welcomeText.textContent = "Welcome to Palapad, San Fabian, Pangasinan";
    welcomeSubtext.textContent =
      "Browse public school announcements, schedules, and campus updates. Register or log in to personalize your portal view.";
    openLoginBtn.classList.remove("hidden");
    openRegisterBtn.classList.remove("hidden");
    logoutBtn.classList.add("hidden");
  }
};

// Navigation & Auth Screen Switching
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

// Notices Rendering & Live Search
const noticesContainer = document.querySelector(".notices");
const searchInput = document.querySelector("#search");

const renderNotices = (items) => {
  noticesContainer.innerHTML = "";

  if (items.length === 0) {
    noticesContainer.innerHTML = `<p class="empty-search">No matching notices found.</p>`;
    return;
  }

  items.forEach((n) => {
    const article = document.createElement("article");
    article.className = "notice";

    const tag = document.createElement("span");
    tag.className = "tag";
    tag.textContent = n.tag;

    const heading = document.createElement("h3");
    heading.textContent = n.title;

    const desc = document.createElement("p");
    desc.textContent = n.message;

    article.append(tag, heading, desc);
    noticesContainer.appendChild(article);
  });
};

searchInput.addEventListener("input", () => {
  const query = searchInput.value.trim().toLowerCase();
  const matches = notices.filter(
    (n) =>
      n.title.toLowerCase().includes(query) ||
      n.message.toLowerCase().includes(query) ||
      n.tag.toLowerCase().includes(query)
  );
  renderNotices(matches);
});

renderNotices(notices);

// Theme Toggle (Light / Dark Green)
const root = document.documentElement;
const toggle = document.querySelector("#themeToggle");

const setTheme = (name) => {
  const dark = name === "dark";
  root.dataset.theme = name;
  toggle.textContent = dark ? "Light" : "Dark";
  localStorage.setItem("theme", name);
};

const systemDark = matchMedia("(prefers-color-scheme: dark)").matches;
const savedTheme = localStorage.getItem("theme");
setTheme(savedTheme ?? (systemDark ? "dark" : "light"));

toggle.onclick = () => {
  const dark = root.dataset.theme === "dark";
  setTheme(dark ? "light" : "dark");
};
