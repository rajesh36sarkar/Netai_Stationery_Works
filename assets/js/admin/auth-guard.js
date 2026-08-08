import { auth, ADMIN_UIDS, onAuthStateChanged, signOut } from "../firebase-config.js";

export function requireAuth(onReady) {
  onAuthStateChanged(auth, async (user) => {
    if (!user || !ADMIN_UIDS.includes(user.uid)) {
      if (user) await signOut(auth);
      window.location.href = "index.html";
      return;
    }
    onReady(user);
  });
}

export function wireLogout(selector = "#logoutBtn") {
  document.querySelectorAll(selector).forEach((btn) => {
    btn.addEventListener("click", async () => {
      await signOut(auth);
      window.location.href = "index.html";
    });
  });
}
