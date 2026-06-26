/* ============================================================
   PopX — app.js
   Plain JavaScript "backend": all signup/login/profile data is
   kept in the browser's localStorage, so this whole project runs
   by just double-clicking index.html — no server, no npm install.
   (Swap the functions in the "DATA LAYER" section for real
   fetch()/API calls later if you add a backend.)
   ============================================================ */

/* ---------------------- DATA LAYER ---------------------- */

const DB_KEY = "popx_users";       // array of all signed-up users
const SESSION_KEY = "popx_session"; // email of the logged-in user

function getUsers() {
  return JSON.parse(localStorage.getItem(DB_KEY) || "[]");
}

function saveUsers(users) {
  localStorage.setItem(DB_KEY, JSON.stringify(users));
}

function findUserByEmail(email) {
  return getUsers().find(
    (u) => u.email.toLowerCase() === String(email).toLowerCase()
  );
}

function signupUser({ fullName, phoneNumber, email, password, companyName, isAgency }) {
  if (!fullName || !phoneNumber || !email || !password) {
    return { ok: false, message: "Please fill in all the required (*) fields." };
  }
  if (findUserByEmail(email)) {
    return { ok: false, message: "An account with this email already exists." };
  }

  const user = {
    fullName,
    phoneNumber,
    email,
    password, // NOTE: demo only — plain client storage, never do this in production
    companyName: companyName || "",
    isAgency: isAgency === "Yes",
    avatar: "",
    bio:
      "Lorem Ipsum Dolor Sit Amet, Consetetur Sadipscing Elitr, Sed Diam Nonumy Eirmod Tempor Invidunt Ut Labore Et Dolore Magna Aliquyam Erat, Sed Diam",
    createdAt: new Date().toISOString(),
  };

  const users = getUsers();
  users.push(user);
  saveUsers(users);
  localStorage.setItem(SESSION_KEY, email);
  return { ok: true, user };
}

function loginUser(email, password) {
  if (!email || !password) {
    return { ok: false, message: "Email address and password are required." };
  }
  const user = findUserByEmail(email);
  if (!user) {
    return { ok: false, message: "No account found with this email." };
  }
  if (user.password !== password) {
    return { ok: false, message: "Incorrect password. Please try again." };
  }
  localStorage.setItem(SESSION_KEY, email);
  return { ok: true, user };
}

function getCurrentUser() {
  const email = localStorage.getItem(SESSION_KEY);
  if (!email) return null;
  return findUserByEmail(email) || null;
}

function updateCurrentUser(updates) {
  const email = localStorage.getItem(SESSION_KEY);
  if (!email) return null;
  const users = getUsers();
  const idx = users.findIndex((u) => u.email.toLowerCase() === email.toLowerCase());
  if (idx === -1) return null;
  users[idx] = { ...users[idx], ...updates };
  saveUsers(users);
  return users[idx];
}

function logoutUser() {
  localStorage.removeItem(SESSION_KEY);
}

function requireAuth() {
  if (!getCurrentUser()) {
    window.location.href = "login.html";
    return false;
  }
  return true;
}

/* ---------------------- UI HELPERS ---------------------- */

function showToast(message) {
  let toast = document.querySelector(".popx-toast");
  if (!toast) {
    toast = document.createElement("div");
    toast.className = "popx-toast";
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => toast.classList.remove("show"), 2200);
}

function setLoading(button, isLoading, idleText) {
  if (isLoading) {
    button.dataset.idleText = idleText || button.textContent;
    button.disabled = true;
    button.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Please wait...';
  } else {
    button.disabled = false;
    button.textContent = button.dataset.idleText || idleText || button.textContent;
  }
}

/* ---------------------- PAGE INITIALIZERS ---------------------- */

function initSignupPage() {
  const form = document.getElementById("signupForm");
  const errorBox = document.getElementById("signupError");
  const submitBtn = document.getElementById("signupSubmit");

  function refreshButtonState() {
    const required = ["fullName", "phoneNumber", "email", "password"];
    const allFilled = required.every((id) => form.elements[id].value.trim() !== "");
    submitBtn.disabled = !allFilled;
  }

  form.addEventListener("input", refreshButtonState);
  refreshButtonState();

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    errorBox.classList.add("d-none");

    const data = {
      fullName: form.elements["fullName"].value.trim(),
      phoneNumber: form.elements["phoneNumber"].value.trim(),
      email: form.elements["email"].value.trim(),
      password: form.elements["password"].value,
      companyName: form.elements["companyName"].value.trim(),
      isAgency: form.elements["isAgency"].value,
    };

    setLoading(submitBtn, true, "Create Account");
    // setTimeout simulates a network call so the spinner is visible
    setTimeout(() => {
      const result = signupUser(data);
      setLoading(submitBtn, false, "Create Account");

      if (!result.ok) {
        errorBox.textContent = result.message;
        errorBox.classList.remove("d-none");
        return;
      }
      window.location.href = "account.html";
    }, 500);
  });
}

function initLoginPage() {
  const form = document.getElementById("loginForm");
  const errorBox = document.getElementById("loginError");
  const submitBtn = document.getElementById("loginSubmit");

  function refreshButtonState() {
    const allFilled =
      form.elements["email"].value.trim() !== "" && form.elements["password"].value.trim() !== "";
    submitBtn.disabled = !allFilled;
  }

  form.addEventListener("input", refreshButtonState);
  refreshButtonState();

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    errorBox.classList.add("d-none");

    const email = form.elements["email"].value.trim();
    const password = form.elements["password"].value;

    setLoading(submitBtn, true, "Login");
    setTimeout(() => {
      const result = loginUser(email, password);
      setLoading(submitBtn, false, "Login");

      if (!result.ok) {
        errorBox.textContent = result.message;
        errorBox.classList.remove("d-none");
        return;
      }
      window.location.href = "account.html";
    }, 400);
  });
}

function initAccountPage() {
  if (!requireAuth()) return;

  const user = getCurrentUser();

  document.getElementById("profileName").textContent = user.fullName;
  document.getElementById("profileEmail").textContent = user.email;
  document.getElementById("bioText").value = user.bio || "";

  const avatarImg = document.getElementById("avatarImg");
  avatarImg.src =
    user.avatar ||
    "https://api.dicebear.com/7.x/initials/svg?seed=" + encodeURIComponent(user.fullName);

  // Save bio when the user clicks out of the textarea
  document.getElementById("bioText").addEventListener("blur", (e) => {
    updateCurrentUser({ bio: e.target.value });
    showToast("Bio updated");
  });

  // Avatar upload -> convert to base64 and store
  document.getElementById("avatarInput").addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      updateCurrentUser({ avatar: reader.result });
      avatarImg.src = reader.result;
      showToast("Profile photo updated");
    };
    reader.readAsDataURL(file);
  });

  document.getElementById("logoutBtn").addEventListener("click", () => {
    logoutUser();
    window.location.href = "login.html";
  });
}
