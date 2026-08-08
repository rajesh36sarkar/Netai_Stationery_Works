import {
  db, auth, collection, doc, getDocs, addDoc, updateDoc, deleteDoc,
  query, orderBy, serverTimestamp, onAuthStateChanged, signOut,
  updatePassword, updateProfile, uploadToCloudinary, deleteFromCloudinary,
} from "../firebase-config.js";

const primary = "#E09C27";

/* ---------------- Auth guard ---------------- */
onAuthStateChanged(auth, (user) => {
  if (!user) {
    window.location.href = "index.html";
    return;
  }
  document.getElementById("adminEmailLabel").textContent = user.displayName || user.email;
  document.getElementById("profileEmail").textContent = user.email;
  document.getElementById("profileNameInput").value = user.displayName || "";
  init();
});

document.getElementById("logoutBtn").addEventListener("click", async () => {
  await signOut(auth);
  window.location.href = "index.html";
});

/* ---------------- Sidebar / nav ---------------- */
const sidebar = document.getElementById("sidebar");
const backdrop = document.getElementById("sidebarBackdrop");
document.getElementById("sidebarOpenBtn").addEventListener("click", () => {
  sidebar.classList.add("open");
  backdrop.classList.remove("hidden");
});
document.getElementById("sidebarCloseBtn").addEventListener("click", closeSidebar);
backdrop.addEventListener("click", closeSidebar);
function closeSidebar() {
  sidebar.classList.remove("open");
  backdrop.classList.add("hidden");
}

const viewTitles = { dashboard: "Dashboard", products: "Products", orders: "Orders", messages: "Messages", profile: "Profile" };
document.querySelectorAll(".nav-item").forEach((item) => {
  item.addEventListener("click", () => {
    const view = item.getAttribute("data-view");
    document.querySelectorAll(".nav-item").forEach((n) => n.classList.remove("active"));
    item.classList.add("active");
    document.querySelectorAll(".view").forEach((v) => v.classList.remove("active"));
    document.getElementById(`view-${view}`).classList.add("active");
    document.getElementById("viewTitle").textContent = viewTitles[view];
    closeSidebar();
  });
});

/* ---------------- Toast ---------------- */
function toast(message, type = "success") {
  const el = document.createElement("div");
  el.className = "toast px-4 py-3 rounded-xl shadow-lg text-sm font-medium text-white";
  el.style.background = type === "success" ? "#16a34a" : type === "error" ? "#dc2626" : "#374151";
  el.textContent = message;
  document.getElementById("toastContainer").appendChild(el);
  setTimeout(() => el.remove(), 3000);
}

/* ---------------- Confirm modal ---------------- */
let confirmCallback = null;
function askConfirm(text, onConfirm) {
  document.getElementById("confirmModalText").textContent = text;
  confirmCallback = onConfirm;
  document.getElementById("confirmModalOverlay").classList.add("open");
}
document.getElementById("confirmCancelBtn").addEventListener("click", () => {
  document.getElementById("confirmModalOverlay").classList.remove("open");
  confirmCallback = null;
});
document.getElementById("confirmOkBtn").addEventListener("click", async () => {
  if (confirmCallback) await confirmCallback();
  document.getElementById("confirmModalOverlay").classList.remove("open");
  confirmCallback = null;
});

/* ================= DASHBOARD ================= */
async function loadDashboardStats() {
  try {
    const [productsSnap, ordersSnap, messagesSnap] = await Promise.all([
      getDocs(collection(db, "products")),
      getDocs(collection(db, "orders")),
      getDocs(collection(db, "contacts")),
    ]);
    document.getElementById("statProductsCount").textContent = productsSnap.size;
    document.getElementById("statOrdersCount").textContent = ordersSnap.size;
    document.getElementById("statMessagesCount").textContent = messagesSnap.size;

    const pending = ordersSnap.docs.filter((d) => (d.data().status || "pending") === "pending").length;
    document.getElementById("statPendingOrders").textContent = pending;

    const recent = messagesSnap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0))
      .slice(0, 5);
    const list = document.getElementById("recentMessagesList");
    list.innerHTML = recent.length
      ? recent.map((m) => `<div class="py-3 flex justify-between items-center"><div><p class="font-medium text-dark mb-0">${escapeHtml(m.name)}</p><p class="text-muted text-xs mb-0">${escapeHtml(m.subject || m.message?.slice(0, 60) || "")}</p></div><span class="badge-status" style="background:${m.read ? "#e5e7eb" : "#E09C2725"};color:${m.read ? "#6b7280" : primary}">${m.read ? "Read" : "New"}</span></div>`).join("")
      : `<p class="text-muted text-sm py-3">No messages yet.</p>`;
  } catch (err) {
    console.error(err);
  }
}

function escapeHtml(str = "") {
  return String(str).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

/* ================= PRODUCTS ================= */
let allProducts = [];
let uploadedImages = []; // {public_id, url}
let originalImages = [];
let variantRowCount = 0;
let fieldRowCount = 0;

async function loadProducts() {
  try {
    const snap = await getDocs(collection(db, "products"));
    allProducts = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    renderProductsTable(allProducts);
  } catch (err) {
    console.error(err);
    toast("Failed to load products", "error");
  }
}

function renderProductsTable(products) {
  const tbody = document.getElementById("productsTableBody");
  const empty = document.getElementById("productsEmptyState");
  if (!products.length) {
    tbody.innerHTML = "";
    empty.classList.remove("hidden");
    return;
  }
  empty.classList.add("hidden");
  tbody.innerHTML = products
    .map(
      (p) => `
    <tr class="table-row border-b">
      <td class="p-3"><img src="${p.images?.[0]?.url || "https://via.placeholder.com/50"}" class="w-12 h-12 rounded-lg object-cover" /></td>
      <td class="p-3 font-medium text-dark">${escapeHtml(p.name)}</td>
      <td class="p-3 text-muted">${escapeHtml(p.category || "")}</td>
      <td class="p-3 text-muted">${p.variants?.length || 0}</td>
      <td class="p-3"><span class="badge-status" style="background:${p.isActive ? "#dcfce7" : "#fee2e2"};color:${p.isActive ? "#16a34a" : "#dc2626"}">${p.isActive ? "Active" : "Inactive"}</span></td>
      <td class="p-3 whitespace-nowrap">
        <button class="edit-product-btn text-primary font-medium mr-3" data-id="${p.id}">Edit</button>
        <button class="delete-product-btn text-red-600 font-medium" data-id="${p.id}">Delete</button>
      </td>
    </tr>`
    )
    .join("");

  tbody.querySelectorAll(".edit-product-btn").forEach((btn) => btn.addEventListener("click", () => openProductModal(btn.getAttribute("data-id"))));
  tbody.querySelectorAll(".delete-product-btn").forEach((btn) =>
    btn.addEventListener("click", () => {
      const id = btn.getAttribute("data-id");
      askConfirm("Delete this product? This cannot be undone.", async () => {
        try {
          await deleteDoc(doc(db, "products", id));
          toast("Product deleted");
          loadProducts();
        } catch (err) {
          console.error(err);
          toast("Failed to delete product", "error");
        }
      });
    })
  );
}

document.getElementById("productSearchInput").addEventListener("input", (e) => {
  const s = e.target.value.toLowerCase();
  renderProductsTable(allProducts.filter((p) => p.name?.toLowerCase().includes(s) || p.category?.toLowerCase().includes(s)));
});

function addVariantRow(v = {}) {
  variantRowCount++;
  const row = document.createElement("div");
  row.className = "grid grid-cols-4 gap-2 items-center";
  row.innerHTML = `
    <input placeholder="Size" value="${v.size || ""}" class="variant-size rounded-lg border px-2 py-1.5 text-sm" style="border-color:#e5e7eb" />
    <input placeholder="Type" value="${v.type || ""}" class="variant-type rounded-lg border px-2 py-1.5 text-sm" style="border-color:#e5e7eb" />
    <input placeholder="Pages" type="number" value="${v.pages || ""}" class="variant-pages rounded-lg border px-2 py-1.5 text-sm" style="border-color:#e5e7eb" />
    <button type="button" class="remove-row-btn text-red-600 text-sm">Remove</button>
  `;
  row.querySelector(".remove-row-btn").addEventListener("click", () => row.remove());
  document.getElementById("variantsContainer").appendChild(row);
}

function addFieldRow(f = {}) {
  fieldRowCount++;
  const row = document.createElement("div");
  row.className = "grid grid-cols-3 gap-2 items-center";
  row.innerHTML = `
    <input placeholder="Key (e.g. Price)" value="${f.key || ""}" class="field-key rounded-lg border px-2 py-1.5 text-sm" style="border-color:#e5e7eb" />
    <input placeholder="Value" value="${f.value || ""}" class="field-value rounded-lg border px-2 py-1.5 text-sm" style="border-color:#e5e7eb" />
    <button type="button" class="remove-row-btn text-red-600 text-sm">Remove</button>
  `;
  row.querySelector(".remove-row-btn").addEventListener("click", () => row.remove());
  document.getElementById("fieldsContainer").appendChild(row);
}

document.getElementById("addVariantBtn").addEventListener("click", () => addVariantRow());
document.getElementById("addFieldBtn").addEventListener("click", () => addFieldRow());

function renderImagePreviews() {
  const container = document.getElementById("productImagePreviews");
  container.innerHTML = uploadedImages
    .map(
      (img, i) => `<div class="relative"><img src="${img.url}" class="w-16 h-16 rounded-lg object-cover" /><button type="button" data-i="${i}" class="remove-image-btn absolute -top-2 -right-2 w-5 h-5 rounded-full bg-red-600 text-white text-xs">&times;</button></div>`
    )
    .join("");
  container.querySelectorAll(".remove-image-btn").forEach((btn) =>
    btn.addEventListener("click", () => {
      uploadedImages.splice(Number(btn.getAttribute("data-i")), 1);
      renderImagePreviews();
    })
  );
}

document.getElementById("productImageInput").addEventListener("change", async (e) => {
  const files = Array.from(e.target.files || []);
  if (!files.length) return;
  toast("Uploading images...", "info");
  for (const file of files) {
    try {
      const result = await uploadToCloudinary(file);
      uploadedImages.push(result);
    } catch (err) {
      console.error(err);
      toast("Image upload failed — check your Cloudinary settings in firebase-config.js", "error");
    }
  }
  renderImagePreviews();
  e.target.value = "";
});

function openProductModal(id = null) {
  const form = document.getElementById("productForm");
  form.reset();
  uploadedImages = [];
  originalImages = [];
  document.getElementById("variantsContainer").innerHTML = "";
  document.getElementById("fieldsContainer").innerHTML = "";
  document.getElementById("productId").value = "";
  document.getElementById("productActive").checked = true;

  if (id) {
    const p = allProducts.find((x) => x.id === id);
    if (p) {
      document.getElementById("productModalTitle").textContent = "Edit Product";
      document.getElementById("productId").value = p.id;
      document.getElementById("productName").value = p.name || "";
      document.getElementById("productCategory").value = p.category || "";
      document.getElementById("productBadge").value = p.badge || "";
      document.getElementById("productDescription").value = p.description || "";
      document.getElementById("productFeatured").checked = !!p.featured;
      document.getElementById("productActive").checked = p.isActive !== false;
      uploadedImages = [...(p.images || [])];
      originalImages = [...(p.images || [])];
      (p.variants || []).forEach((v) => addVariantRow(v));
      (p.dynamicFields || []).forEach((f) => addFieldRow(f));
    }
  } else {
    document.getElementById("productModalTitle").textContent = "Add Product";
    addVariantRow();
  }
  renderImagePreviews();
  document.getElementById("productModalOverlay").classList.add("open");
}

document.getElementById("addProductBtn").addEventListener("click", () => openProductModal());
document.getElementById("closeProductModalBtn").addEventListener("click", () => document.getElementById("productModalOverlay").classList.remove("open"));
document.getElementById("cancelProductBtn").addEventListener("click", () => document.getElementById("productModalOverlay").classList.remove("open"));

document.getElementById("productForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const saveBtn = document.getElementById("saveProductBtn");
  saveBtn.disabled = true;
  saveBtn.innerHTML = '<span class="spinner-sm"></span> Saving...';

  const variants = Array.from(document.querySelectorAll("#variantsContainer > div")).map((row) => ({
    size: row.querySelector(".variant-size").value,
    type: row.querySelector(".variant-type").value,
    pages: Number(row.querySelector(".variant-pages").value) || undefined,
  }));
  const dynamicFields = Array.from(document.querySelectorAll("#fieldsContainer > div")).map((row) => ({
    key: row.querySelector(".field-key").value,
    value: row.querySelector(".field-value").value,
  }));

  const id = document.getElementById("productId").value;
  const payload = {
    name: document.getElementById("productName").value,
    category: document.getElementById("productCategory").value,
    badge: document.getElementById("productBadge").value,
    description: document.getElementById("productDescription").value,
    images: uploadedImages,
    variants,
    dynamicFields,
    featured: document.getElementById("productFeatured").checked,
    isActive: document.getElementById("productActive").checked,
    updatedAt: serverTimestamp(),
  };

  try {
    if (id) {
      await updateDoc(doc(db, "products", id), payload);
      const retainedPublicIds = new Set(uploadedImages.map((image) => image.public_id));
      const removedImages = originalImages.filter((image) => !retainedPublicIds.has(image.public_id));
      const deletionResults = await Promise.allSettled(removedImages.map((image) => deleteFromCloudinary(image.public_id)));
      if (deletionResults.some((result) => result.status === "rejected")) {
        console.error("Some removed product images could not be deleted", deletionResults);
        toast("Product updated, but some old images could not be deleted", "error");
      }
      toast("Product updated");
    } else {
      payload.createdAt = serverTimestamp();
      await addDoc(collection(db, "products"), payload);
      toast("Product created");
    }
    document.getElementById("productModalOverlay").classList.remove("open");
    loadProducts();
  } catch (err) {
    console.error(err);
    toast("Failed to save product", "error");
  } finally {
    saveBtn.disabled = false;
    saveBtn.textContent = "Save Product";
  }
});

/* ================= ORDERS ================= */
const ORDER_STATUSES = ["pending", "processing", "shipped", "delivered", "cancelled"];
const statusColors = {
  pending: "#f59e0b1a,#b45309",
  processing: "#3b82f61a,#1d4ed8",
  shipped: "#8b5cf61a,#6d28d9",
  delivered: "#16a34a1a,#15803d",
  cancelled: "#dc26261a,#b91c1c",
};

async function loadOrders() {
  try {
    const snap = await getDocs(collection(db, "orders"));
    const orders = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    const tbody = document.getElementById("ordersTableBody");
    const empty = document.getElementById("ordersEmptyState");
    if (!orders.length) {
      tbody.innerHTML = "";
      empty.classList.remove("hidden");
      return;
    }
    empty.classList.add("hidden");
    tbody.innerHTML = orders
      .map((o) => {
        const [bg, fg] = (statusColors[o.status] || statusColors.pending).split(",");
        const date = o.createdAt?.seconds ? new Date(o.createdAt.seconds * 1000).toLocaleDateString() : "-";
        return `
        <tr class="table-row border-b">
          <td class="p-3 font-medium text-dark">${escapeHtml(o.shippingAddress?.name || o.customerName || "Guest")}</td>
          <td class="p-3 text-muted">${o.orderItems?.length || 0} items</td>
          <td class="p-3 text-muted">&#8377;${o.totalPrice || o.prices?.total || 0}</td>
          <td class="p-3">
            <select class="order-status-select badge-status border-0" data-id="${o.id}" style="background:${bg};color:${fg}">
              ${ORDER_STATUSES.map((s) => `<option value="${s}" ${o.status === s ? "selected" : ""}>${s}</option>`).join("")}
            </select>
          </td>
          <td class="p-3 text-muted">${date}</td>
          <td class="p-3"><button class="delete-order-btn text-red-600 font-medium" data-id="${o.id}">Delete</button></td>
        </tr>`;
      })
      .join("");

    tbody.querySelectorAll(".order-status-select").forEach((sel) =>
      sel.addEventListener("change", async () => {
        try {
          await updateDoc(doc(db, "orders", sel.getAttribute("data-id")), { status: sel.value });
          toast("Order status updated");
          loadOrders();
        } catch (err) {
          console.error(err);
          toast("Failed to update order", "error");
        }
      })
    );
    tbody.querySelectorAll(".delete-order-btn").forEach((btn) =>
      btn.addEventListener("click", () => {
        askConfirm("Delete this order?", async () => {
          await deleteDoc(doc(db, "orders", btn.getAttribute("data-id")));
          toast("Order deleted");
          loadOrders();
        });
      })
    );
  } catch (err) {
    console.error(err);
  }
}

/* ================= MESSAGES ================= */
async function loadMessages() {
  try {
    const snap = await getDocs(collection(db, "contacts"));
    const messages = snap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
    const list = document.getElementById("messagesList");
    const empty = document.getElementById("messagesEmptyState");
    if (!messages.length) {
      list.innerHTML = "";
      empty.classList.remove("hidden");
      return;
    }
    empty.classList.add("hidden");
    list.innerHTML = messages
      .map((m) => {
        const date = m.createdAt?.seconds ? new Date(m.createdAt.seconds * 1000).toLocaleString() : "";
        return `
        <div class="bg-white rounded-2xl p-4 shadow-sm">
          <div class="flex justify-between items-start gap-3 flex-wrap">
            <div>
              <p class="font-semibold text-dark mb-1">${escapeHtml(m.name)} <span class="text-muted font-normal text-xs">&lt;${escapeHtml(m.email)}&gt;</span></p>
              <p class="text-muted text-xs mb-2">${escapeHtml(m.phone || "")} ${date ? "· " + date : ""}</p>
              <p class="text-dark font-medium text-sm mb-1">${escapeHtml(m.subject || "General Inquiry")}</p>
              <p class="text-muted text-sm mb-0">${escapeHtml(m.message)}</p>
            </div>
            <div class="flex flex-col gap-2 items-end">
              <span class="badge-status" style="background:${m.read ? "#e5e7eb" : "#E09C2725"};color:${m.read ? "#6b7280" : primary}">${m.read ? "Read" : "New"}</span>
              <div class="flex gap-2">
                ${!m.read ? `<button class="mark-read-btn text-xs font-medium text-primary" data-id="${m.id}">Mark Read</button>` : ""}
                <button class="delete-message-btn text-xs font-medium text-red-600" data-id="${m.id}">Delete</button>
              </div>
            </div>
          </div>
        </div>`;
      })
      .join("");

    list.querySelectorAll(".mark-read-btn").forEach((btn) =>
      btn.addEventListener("click", async () => {
        await updateDoc(doc(db, "contacts", btn.getAttribute("data-id")), { read: true });
        loadMessages();
        loadDashboardStats();
      })
    );
    list.querySelectorAll(".delete-message-btn").forEach((btn) =>
      btn.addEventListener("click", () => {
        askConfirm("Delete this message?", async () => {
          await deleteDoc(doc(db, "contacts", btn.getAttribute("data-id")));
          toast("Message deleted");
          loadMessages();
          loadDashboardStats();
        });
      })
    );
  } catch (err) {
    console.error(err);
  }
}

/* ================= PROFILE ================= */
document.getElementById("saveProfileBtn").addEventListener("click", async () => {
  try {
    const displayName = document.getElementById("profileNameInput").value.trim();
    await updateProfile(auth.currentUser, { displayName });
    document.getElementById("adminEmailLabel").textContent = displayName || auth.currentUser.email;
    toast("Profile updated");
  } catch (err) {
    console.error(err);
    toast("Failed to update profile", "error");
  }
});

document.getElementById("changePasswordBtn").addEventListener("click", async () => {
  const newPassword = document.getElementById("newPasswordInput").value;
  if (!newPassword || newPassword.length < 6) {
    toast("Password must be at least 6 characters", "error");
    return;
  }
  try {
    await updatePassword(auth.currentUser, newPassword);
    toast("Password updated");
    document.getElementById("newPasswordInput").value = "";
  } catch (err) {
    console.error(err);
    toast("Failed to update password. Please sign out and sign in again, then retry.", "error");
  }
});

/* ================= INIT ================= */
function init() {
  loadDashboardStats();
  loadProducts();
  loadOrders();
  loadMessages();
}

document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  const productModal = document.getElementById("productModalOverlay");
  const confirmModal = document.getElementById("confirmModalOverlay");
  if (confirmModal.classList.contains("open")) {
    confirmModal.classList.remove("open");
    confirmCallback = null;
  } else if (productModal.classList.contains("open")) {
    productModal.classList.remove("open");
  }
});
