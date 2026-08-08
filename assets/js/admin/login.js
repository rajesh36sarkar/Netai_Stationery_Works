import {
  auth, googleProvider, ADMIN_UIDS,
  signInWithEmailAndPassword, signInWithPopup, signOut, onAuthStateChanged,
} from "../firebase-config.js";

const form = document.getElementById("loginForm");
const errorBox = document.getElementById("loginError");
const btn = document.getElementById("loginBtn");
const btnLabel = document.getElementById("loginBtnLabel");
const googleBtn = document.getElementById("googleLoginBtn");

function isAllowedUser(user) {
  return Boolean(user) && ADMIN_UIDS.includes(user.uid);
}

function showError(message) {
  errorBox.textContent = message;
  errorBox.classList.remove("hidden");
}

// If a session already exists, verify that its Firebase UID is still
// authorized before sending it to the dashboard.
onAuthStateChanged(auth, async (user) => {
  if (!user) return;
  if (!isAllowedUser(user)) {
    await signOut(auth);
    return;
  }
  window.location.href = "dashboard.html";
});

/* ---------------- Email / password ---------------- */
form.addEventListener("submit", async (e) => {
  e.preventDefault();
  errorBox.classList.add("hidden");
  btn.disabled = true;
  btnLabel.innerHTML = spinnerHtml("Signing in...");

  const email = document.getElementById("email").value;
  const password = document.getElementById("password").value;

  try {
    const credential = await signInWithEmailAndPassword(auth, email, password);
    if (!isAllowedUser(credential.user)) {
      await signOut(auth);
      showError("This account is not authorized to access the admin panel.");
      return;
    }
    window.location.href = "dashboard.html";
  } catch (err) {
    console.error(err);
    showError("Login failed. Please check your credentials.");
  } finally {
    btn.disabled = false;
    btnLabel.textContent = "Sign In";
  }
});

/* ---------------- Google Sign-In ---------------- */
// Google sign-in is accepted only for an explicitly authorized Firebase UID.
googleBtn.addEventListener("click", async () => {
  errorBox.classList.add("hidden");

  googleBtn.disabled = true;
  const originalHtml = googleBtn.innerHTML;
  googleBtn.innerHTML = spinnerHtml("Signing in...", "#374151");

  try {
    const result = await signInWithPopup(auth, googleProvider);
    if (!isAllowedUser(result.user)) {
      await signOut(auth);
      showError("This account is not authorized to access the admin panel.");
      return;
    }
    window.location.href = "dashboard.html";
  } catch (err) {
    console.error(err);
    if (err.code !== "auth/popup-closed-by-user") {
      showError("Google sign-in failed. Please try again.");
    }
  } finally {
    googleBtn.disabled = false;
    googleBtn.innerHTML = originalHtml;
  }
});

function spinnerHtml(label, color = "#fff") {
  return `<span class="spinner" style="display:inline-block;width:16px;height:16px;border:2px solid ${color === "#fff" ? "rgba(255,255,255,0.5)" : "rgba(55,65,81,0.3)"};border-top-color:${color};border-radius:50%;animation:spin .7s linear infinite;margin-right:6px;vertical-align:-2px"></span>${label}`;
}

const style = document.createElement("style");
style.textContent = "@keyframes spin{to{transform:rotate(360deg)}}";
document.head.appendChild(style);
