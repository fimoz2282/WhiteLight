const themeKey = "wl-theme";
const userKey = "wl-users";
const sessionKey = "wl-session";

const $ = (selector) => document.querySelector(selector);

function smoothScrollTo(target) {
  const el = typeof target === "string" ? document.querySelector(target) : target;
  if (!el) return;
  const rect = el.getBoundingClientRect();
  const offset = rect.top + window.scrollY - 96;
  window.scrollTo({ top: offset, behavior: "smooth" });
}

function showToast(message) {
  const toast = $("#toast");
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => {
    toast.classList.remove("show");
  }, 2600);
}

function loadTheme() {
  const stored = localStorage.getItem(themeKey);
  if (stored === "purple") {
    document.body.classList.remove("theme-light");
    document.body.classList.add("theme-purple");
  } else {
    document.body.classList.add("theme-light");
    document.body.classList.remove("theme-purple");
  }
}

function toggleTheme() {
  const isPurple = document.body.classList.contains("theme-purple");
  if (isPurple) {
    document.body.classList.remove("theme-purple");
    document.body.classList.add("theme-light");
    localStorage.setItem(themeKey, "light");
    showToast("Белая тема активна");
  } else {
    document.body.classList.remove("theme-light");
    document.body.classList.add("theme-purple");
    localStorage.setItem(themeKey, "purple");
    showToast("Светло-фиолетовая тема активна");
  }
}

function generateCaptcha(length = 5) {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let result = "";
  for (let i = 0; i < length; i++) {
    result += chars[Math.floor(Math.random() * chars.length)];
  }
  return result;
}

function setCaptcha(codeElementId) {
  const el = document.getElementById(codeElementId);
  if (!el) return;
  const code = generateCaptcha(5);
  el.dataset.code = code;
  el.textContent = code.split("").join(" ");
}

function getUsers() {
  try {
    const raw = localStorage.getItem(userKey);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveUsers(users) {
  localStorage.setItem(userKey, JSON.stringify(users));
}

function hashPassword(pwd) {
  return btoa(unescape(encodeURIComponent(pwd))).split("").reverse().join("");
}

function getSession() {
  try {
    const raw = localStorage.getItem(sessionKey);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function setSession(username) {
  if (!username) {
    localStorage.removeItem(sessionKey);
    return;
  }
  localStorage.setItem(sessionKey, JSON.stringify({ username }));
}

function updateAuthUI() {
  const session = getSession();
  const logoutBtn = $("#logoutBtn");
  const heroSubtitle = document.querySelector(".hero-subtitle");
  const authSection = document.getElementById("auth-section");
  const productsHint = document.getElementById("productsRegisterHint");
  const productFreeBtn = document.getElementById("productFreeBtn");

  if (session && session.username) {
    logoutBtn && logoutBtn.classList.remove("hidden");
    authSection && authSection.classList.add("hidden");
    productsHint && productsHint.classList.add("hidden");
    if (productFreeBtn) {
      productFreeBtn.textContent = "Использовать";
      productFreeBtn.removeAttribute("data-scroll");
      productFreeBtn.disabled = false;
      productFreeBtn.onclick = () => showToast("Доступ к панели — скоро.");
    }
    if (heroSubtitle && !heroSubtitle.dataset.baseText) {
      heroSubtitle.dataset.baseText = heroSubtitle.textContent;
    }
    if (heroSubtitle && heroSubtitle.dataset.baseText) {
      heroSubtitle.innerHTML =
        `${heroSubtitle.dataset.baseText} <br><br><strong>Вы вошли как @${session.username}</strong>`;
    }
  } else {
    logoutBtn && logoutBtn.classList.add("hidden");
    authSection && authSection.classList.remove("hidden");
    productsHint && productsHint.classList.remove("hidden");
    if (productFreeBtn) {
      productFreeBtn.textContent = "Получить";
      productFreeBtn.setAttribute("data-scroll", "#auth-section");
      productFreeBtn.disabled = false;
      productFreeBtn.onclick = null;
    }
    const base = heroSubtitle && heroSubtitle.dataset.baseText;
    if (heroSubtitle && base) {
      heroSubtitle.textContent = base;
    }
  }
}

function switchTab(tabName) {
  const loginForm = $("#loginForm");
  const registerForm = $("#registerForm");
  const tabLogin = $("#tabLogin");
  const tabRegister = $("#tabRegister");

  const isLogin = tabName === "login";
  if (!loginForm || !registerForm || !tabLogin || !tabRegister) return;

  loginForm.classList.toggle("active", isLogin);
  registerForm.classList.toggle("active", !isLogin);
  tabLogin.classList.toggle("active", isLogin);
  tabRegister.classList.toggle("active", !isLogin);
}

function handleRegister() {
  const username = $("#regUsername").value.trim();
  const email = $("#regEmail").value.trim();
  const password = $("#regPassword").value;
  const captchaInput = $("#registerCaptchaInput").value.trim().toUpperCase();
  const captchaCodeEl = $("#registerCaptchaCode");
  const expected = (captchaCodeEl.dataset.code || "").toUpperCase();

  if (!username || !email || !password) {
    showToast("Заполните все поля для регистрации");
    return;
  }

  if (!captchaInput || captchaInput !== expected) {
    showToast("Неверная капча");
    setCaptcha("registerCaptchaCode");
    $("#registerCaptchaInput").value = "";
    return;
  }

  const users = getUsers();
  if (users.some((u) => u.username.toLowerCase() === username.toLowerCase())) {
    showToast("Такой логин уже зарегистрирован");
    setCaptcha("registerCaptchaCode");
    $("#registerCaptchaInput").value = "";
    return;
  }

  users.push({
    username,
    email,
    password: hashPassword(password),
    createdAt: Date.now(),
  });
  saveUsers(users);
  setSession(username);

  $("#regPassword").value = "";
  $("#registerCaptchaInput").value = "";
  setCaptcha("registerCaptchaCode");

  showToast("Регистрация успешна. Вы вошли в аккаунт.");
  updateAuthUI();
}

function handleLogin() {
  const username = $("#loginUsername").value.trim();
  const password = $("#loginPassword").value;
  const captchaInput = $("#loginCaptchaInput").value.trim().toUpperCase();
  const captchaCodeEl = $("#loginCaptchaCode");
  const expected = (captchaCodeEl?.dataset.code || "").toUpperCase();

  if (!username || !password) {
    showToast("Введите логин и пароль");
    return;
  }

  if (!captchaInput || captchaInput !== expected) {
    showToast("Неверная капча");
    setCaptcha("loginCaptchaCode");
    const input = $("#loginCaptchaInput");
    if (input) input.value = "";
    return;
  }

  const users = getUsers();
  const user = users.find((u) => u.username.toLowerCase() === username.toLowerCase());

  if (!user || user.password !== hashPassword(password)) {
    showToast("Неверный логин или пароль");
    setCaptcha("loginCaptchaCode");
    const input = $("#loginCaptchaInput");
    if (input) input.value = "";
    return;
  }

  setSession(user.username);
  const pwdInput = $("#loginPassword");
  if (pwdInput) pwdInput.value = "";
  const captInput = $("#loginCaptchaInput");
  if (captInput) captInput.value = "";
  setCaptcha("loginCaptchaCode");

  showToast(`Добро пожаловать, @${user.username}`);
  updateAuthUI();
}

function handleLogout() {
  setSession(null);
  updateAuthUI();
  showToast("Вы вышли из аккаунта");
}

function initScrollLinks() {
  document.querySelectorAll("[data-scroll]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.getAttribute("data-scroll");
      if (target) smoothScrollTo(target);
    });
  });
}

function openModal(id) {
  const modal = document.getElementById(id);
  if (modal) {
    modal.classList.add("modal-open");
    document.body.style.overflow = "hidden";
  }
}

function closeModal(id) {
  const modal = document.getElementById(id);
  if (modal) {
    modal.classList.remove("modal-open");
    document.body.style.overflow = "";
  }
}

function initModals() {
  document.querySelectorAll("[data-modal]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.getAttribute("data-modal");
      if (id) openModal(id);
    });
  });

  document.querySelectorAll(".modal").forEach((modal) => {
    const closeBtn = modal.querySelector(".modal-close");
    const backdrop = modal.querySelector(".modal-backdrop");

    closeBtn?.addEventListener("click", () => closeModal(modal.id));
    backdrop?.addEventListener("click", () => closeModal(modal.id));
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      document.querySelectorAll(".modal.modal-open").forEach((m) => closeModal(m.id));
    }
  });
}

function initThemeToggle() {
  const btn = $("#themeToggle");
  if (btn) {
    btn.addEventListener("click", toggleTheme);
  }
}

function initAuth() {
  $("#tabLogin")?.addEventListener("click", () => switchTab("login"));
  $("#tabRegister")?.addEventListener("click", () => switchTab("register"));

  document.querySelectorAll("[data-switch]").forEach((el) => {
    el.addEventListener("click", () => {
      const target = el.getAttribute("data-switch");
      if (target) switchTab(target);
    });
  });

  $("#loginSubmit")?.addEventListener("click", (e) => {
    e.preventDefault();
    handleLogin();
  });
  $("#registerSubmit")?.addEventListener("click", (e) => {
    e.preventDefault();
    handleRegister();
  });

  $("#logoutBtn")?.addEventListener("click", (e) => {
    e.preventDefault();
    handleLogout();
  });

  $("#refreshLoginCaptcha")?.addEventListener("click", () => setCaptcha("loginCaptchaCode"));
  $("#refreshRegisterCaptcha")?.addEventListener("click", () => setCaptcha("registerCaptchaCode"));
}

function initYear() {
  const y = $("#year");
  if (y) y.textContent = new Date().getFullYear();
}

function initBackToTop() {
  const btn = $("#backToTop");
  if (!btn) return;

  function updateVisibility() {
    if (window.scrollY > 400) {
      btn.classList.add("visible");
    } else {
      btn.classList.remove("visible");
    }
  }

  window.addEventListener("scroll", updateVisibility, { passive: true });
  updateVisibility();

  btn.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
}

function initMobileMenu() {
  const btn = document.getElementById("mobileMenuBtn");
  const menu = document.getElementById("mobileMenu");
  const overlay = document.getElementById("mobileMenuOverlay");
  if (!btn || !menu) return;

  function closeMenu() {
    menu.classList.remove("mobile-menu-open");
    if (overlay) overlay.classList.remove("mobile-menu-open");
    btn.setAttribute("aria-expanded", "false");
    menu.setAttribute("aria-hidden", "true");
    if (overlay) overlay.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  }

  function openMenu() {
    menu.classList.add("mobile-menu-open");
    if (overlay) overlay.classList.add("mobile-menu-open");
    btn.setAttribute("aria-expanded", "true");
    menu.setAttribute("aria-hidden", "false");
    if (overlay) overlay.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }

  function toggleMenu(e) {
    if (e) e.preventDefault();
    const open = !menu.classList.contains("mobile-menu-open");
    if (open) openMenu();
    else closeMenu();
  }

  btn.addEventListener("click", toggleMenu);

  if (overlay) overlay.addEventListener("click", closeMenu);

  menu.querySelectorAll(".nav-link").forEach((link) => {
    link.addEventListener("click", closeMenu);
  });
}

function initAnnounceBanner() {
  const banner = $("#announceBanner");
  const closeBtn = $("#announceClose");
  const storageKey = "wl-announce-dismissed";

  if (!banner || !closeBtn) return;
  if (localStorage.getItem(storageKey)) {
    banner.classList.add("hidden");
    return;
  }

  closeBtn.addEventListener("click", () => {
    banner.classList.add("announce-dismissed");
    setTimeout(() => {
      banner.classList.add("hidden");
      localStorage.setItem(storageKey, "1");
    }, 300);
  });
}

function initScrollAnimations() {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("animate-visible");
        }
      });
    },
    { threshold: 0.1, rootMargin: "0px 0px -40px 0px" }
  );

  document.querySelectorAll(".animate-on-scroll").forEach((el) => observer.observe(el));
}

document.addEventListener("DOMContentLoaded", () => {
  loadTheme();
  initThemeToggle();
  initScrollLinks();
  initModals();
  initAuth();
  initYear();
  initBackToTop();
  initMobileMenu();
  initAnnounceBanner();
  initScrollAnimations();

  setCaptcha("loginCaptchaCode");
  setCaptcha("registerCaptchaCode");
  updateAuthUI();
});

