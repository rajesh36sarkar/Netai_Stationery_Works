import { db, collection, addDoc, serverTimestamp } from "../firebase-config.js";

const form = document.getElementById("contactForm");
const submitBtn = document.getElementById("submitBtn");
const submitIcon = document.getElementById("submitIcon");
const submitLabel = document.getElementById("submitLabel");
const formAlert = document.getElementById("formAlert");

function showAlert(type, message) {
  formAlert.classList.remove("hidden");
  if (type === "success") {
    formAlert.className = "mt-3 p-3 rounded-xl text-sm flex items-center gap-2";
    formAlert.style.background = "#d1e7dd";
    formAlert.style.color = "#0f5132";
    formAlert.innerHTML = `<i class="fa-solid fa-circle-check"></i> ${message}`;
  } else {
    formAlert.className = "mt-3 p-3 rounded-xl text-sm";
    formAlert.style.background = "#f8d7da";
    formAlert.style.color = "#842029";
    formAlert.textContent = message;
  }
}

form?.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!form.checkValidity()) {
    form.reportValidity();
    return;
  }

  const data = Object.fromEntries(new FormData(form).entries());
  submitBtn.disabled = true;
  submitIcon.innerHTML = '<span class="spinner"></span>';
  submitLabel.textContent = "Sending...";
  formAlert.classList.add("hidden");

  try {
    await addDoc(collection(db, "contacts"), {
      name: data.name || "",
      email: data.email || "",
      phone: data.phone || "",
      subject: data.subject || "General Inquiry",
      message: data.message || "",
      read: false,
      replied: false,
      createdAt: serverTimestamp(),
    });

    // Best-effort email notification via PHP (won't block success if it fails/unavailable)
    fetch("php/send-contact-mail.php", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    }).catch(() => {});

    showAlert("success", "Message sent successfully! We'll get back to you soon.");
    form.reset();
  } catch (err) {
    console.error("Error sending message:", err);
    showAlert("error", "Failed to send message. Please try again.");
  } finally {
    submitBtn.disabled = false;
    submitIcon.innerHTML = '<i class="fa-solid fa-paper-plane"></i>';
    submitLabel.textContent = "Send Message";
  }
});
