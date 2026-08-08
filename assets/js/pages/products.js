import { db, collection, getDocs, query, where } from "../firebase-config.js";

const primary = "#E09C27";
const primaryHover = "#E5CD2F";

let allProducts = [];
let filteredProducts = [];
let selectedCategory = "all";
let searchTerm = "";
let viewMode = "grid";
let currentProduct = null;
let currentImageIndex = 0;

const grid = document.getElementById("productsGrid");
const loadingState = document.getElementById("loadingState");
const emptyState = document.getElementById("emptyState");
const categoryFilters = document.getElementById("categoryFilters");
const searchInput = document.getElementById("searchInput");
const clearSearchBtn = document.getElementById("clearSearchBtn");
const gridViewBtn = document.getElementById("gridViewBtn");
const listViewBtn = document.getElementById("listViewBtn");

function getPrimaryImage(p) {
  return p.images?.[0]?.url || "https://via.placeholder.com/300x250?text=No+Image";
}
function getPriceDisplay(p) {
  const priceField = p.dynamicFields?.find((f) => f.key?.toLowerCase() === "price");
  return priceField?.value || "Price on Request";
}
function getMinPages(p) {
  if (!p.variants?.length) return null;
  const pages = p.variants.map((v) => v.pages).filter(Boolean);
  return pages.length ? Math.min(...pages) : null;
}

async function fetchProducts() {
  try {
    const snap = await getDocs(query(collection(db, "products"), where("isActive", "==", true)));
    allProducts = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    renderCategoryFilters();
    filterProducts();
  } catch (err) {
    console.error("Error fetching products:", err);
    allProducts = [];
    filterProducts();
  } finally {
    loadingState.classList.add("hidden");
  }
}

function renderCategoryFilters() {
  const categories = ["all", ...new Set(allProducts.map((p) => p.category).filter(Boolean))];
  categoryFilters.innerHTML = categories
    .map((cat) => {
      const active = cat === selectedCategory;
      const style = active ? `background:linear-gradient(135deg,${primary},${primaryHover});border:none;color:#fff` : "background:#f3f4f6;color:#374151";
      return `<button data-cat="${cat}" class="cat-btn rounded-full px-3 py-1.5 text-sm capitalize" style="${style}">${cat === "all" ? "All Products" : cat}</button>`;
    })
    .join("");
  categoryFilters.querySelectorAll(".cat-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      selectedCategory = btn.getAttribute("data-cat");
      renderCategoryFilters();
      filterProducts();
    });
  });
}

function filterProducts() {
  let filtered = [...allProducts];
  if (selectedCategory !== "all") filtered = filtered.filter((p) => p.category === selectedCategory);
  if (searchTerm) {
    const s = searchTerm.toLowerCase();
    filtered = filtered.filter(
      (p) =>
        p.name?.toLowerCase().includes(s) ||
        p.description?.toLowerCase().includes(s) ||
        p.category?.toLowerCase().includes(s)
    );
  }
  filteredProducts = filtered;
  renderProducts();
}

function renderProducts() {
  if (filteredProducts.length === 0) {
    grid.innerHTML = "";
    emptyState.classList.remove("hidden");
    return;
  }
  emptyState.classList.add("hidden");

  grid.className = viewMode === "grid" ? "grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4" : "flex flex-col gap-3";

  grid.innerHTML = filteredProducts
    .map((p, index) => {
      const img = getPrimaryImage(p);
      const minPages = getMinPages(p);
      const extraImages = p.images?.length > 1 ? `<span class="absolute bottom-0 right-0 m-2 px-2 py-1 rounded-full text-white text-xs" style="background:#1a1a2e">+${p.images.length - 1}</span>` : "";
      const desc = (p.description || "").slice(0, 80);

      if (viewMode === "list") {
        return `
        <div class="product-card bg-white border rounded-2xl overflow-hidden flex" data-id="${p.id}">
          <div class="relative flex-shrink-0" style="width:200px;min-height:150px">
            <img src="${img}" class="w-full h-full object-cover" alt="${p.name}" />
            ${extraImages}
          </div>
          <div class="p-4 flex-1">
            <span class="inline-block mb-2 px-2.5 py-1 rounded-full text-[11px] font-semibold uppercase" style="background:${primary}20;color:${primary}">${p.category || ""}</span>
            <h3 class="font-bold mb-2 text-dark text-lg">${p.name}</h3>
            <p class="text-muted text-sm mb-3">${desc}...</p>
            <div class="flex gap-3 mb-3 text-xs text-muted">
              ${minPages ? `<span><i class="fa-solid fa-box"></i> ${minPages}+ Pages</span>` : ""}
              <span><i class="fa-solid fa-layer-group"></i> ${p.variants?.length || 0} Variants</span>
            </div>
            <div class="flex justify-between items-center pt-3 border-t">
              <span class="font-bold text-primary text-lg">${getPriceDisplay(p)}</span>
              <button class="rounded-full px-3 py-1.5 text-sm border hover:bg-primary hover:text-white transition-all" style="border-color:${primary};color:${primary}">Inquiry</button>
            </div>
          </div>
        </div>`;
      }

      return `
      <div class="product-card bg-white border rounded-2xl overflow-hidden" data-id="${p.id}">
        <div class="relative" style="aspect-ratio:1">
          <img src="${img}" class="w-full h-full object-cover" alt="${p.name}" />
          ${extraImages}
          <div class="quick-view-overlay absolute inset-0 flex items-center justify-center" style="background:rgba(0,0,0,0.6)">
            <span class="quick-view-btn rounded-full px-4 py-2 text-white inline-flex items-center gap-2" style="background:${primary}">Quick View <i class="fa-solid fa-arrow-right"></i></span>
          </div>
        </div>
        <div class="p-4">
          <span class="inline-block mb-2 px-2.5 py-1 rounded-full text-[11px] font-semibold uppercase" style="background:${primary}20;color:${primary}">${p.category || ""}</span>
          <h3 class="font-bold mb-2 text-dark text-lg">${p.name}</h3>
          <p class="text-muted text-sm mb-3">${desc}...</p>
          <div class="flex gap-3 mb-3 text-xs text-muted">
            ${minPages ? `<span><i class="fa-solid fa-box"></i> ${minPages}+ Pages</span>` : ""}
            <span><i class="fa-solid fa-layer-group"></i> ${p.variants?.length || 0} Variants</span>
          </div>
          <div class="flex justify-between items-center pt-3 border-t">
            <span class="font-bold text-primary text-lg">${getPriceDisplay(p)}</span>
            <button class="rounded-full px-3 py-1.5 text-sm border hover:bg-primary hover:text-white transition-all" style="border-color:${primary};color:${primary}">Inquiry</button>
          </div>
        </div>
      </div>`;
    })
    .join("");

  grid.querySelectorAll(".product-card").forEach((card) => {
    card.addEventListener("click", () => openModal(card.getAttribute("data-id")));
  });
}

function openModal(id) {
  currentProduct = filteredProducts.find((p) => p.id === id);
  if (!currentProduct) return;
  currentImageIndex = 0;
  renderModal();
  document.getElementById("productModal").classList.add("open");
  document.body.style.overflow = "hidden";
}

function closeModal() {
  document.getElementById("productModal").classList.remove("open");
  document.body.style.overflow = "";
  currentProduct = null;
}

function renderModal() {
  const p = currentProduct;
  document.getElementById("modalCategory").textContent = p.category || "";
  document.getElementById("modalName").textContent = p.name;
  document.getElementById("modalDescription").textContent = p.description || "";
  document.getElementById("modalMainImage").src = p.images?.[currentImageIndex]?.url || getPrimaryImage(p);
  document.getElementById("modalMainImage").alt = p.name;

  const thumbs = document.getElementById("modalThumbnails");
  if (p.images?.length > 1) {
    thumbs.innerHTML = p.images
      .map(
        (img, i) => `<img src="${img.url}" data-i="${i}" class="thumb rounded-xl cursor-pointer ${i === currentImageIndex ? "thumb-active" : ""}" style="width:65px;height:65px;object-fit:cover;border:3px solid transparent;opacity:${i === currentImageIndex ? 1 : 0.7}" />`
      )
      .join("");
    thumbs.querySelectorAll(".thumb").forEach((t) => {
      t.addEventListener("click", () => {
        currentImageIndex = Number(t.getAttribute("data-i"));
        renderModal();
      });
    });
  } else {
    thumbs.innerHTML = "";
  }

  const variantsBody = document.getElementById("modalVariants");
  variantsBody.innerHTML = (p.variants || [])
    .map((v) => `<tr class="border-b"><td class="py-1.5">${v.size || ""}</td><td class="py-1.5">${v.type || ""}</td><td class="py-1.5">${v.pages || ""}</td></tr>`)
    .join("");

  const dynamicFieldsEl = document.getElementById("modalDynamicFields");
  if (p.dynamicFields?.length) {
    dynamicFieldsEl.innerHTML =
      `<h4 class="font-semibold mb-2 text-dark text-[16px]">Additional Details</h4>` +
      p.dynamicFields.map((f) => `<div class="flex py-2 border-b"><span class="font-medium w-[110px] text-dark">${f.key}:</span><span class="text-muted">${f.value}</span></div>`).join("");
  } else {
    dynamicFieldsEl.innerHTML = "";
  }
}

// Wire up controls
searchInput?.addEventListener("input", (e) => {
  searchTerm = e.target.value;
  clearSearchBtn.classList.toggle("hidden", !searchTerm);
  filterProducts();
});
clearSearchBtn?.addEventListener("click", () => {
  searchTerm = "";
  searchInput.value = "";
  clearSearchBtn.classList.add("hidden");
  filterProducts();
});
gridViewBtn?.addEventListener("click", () => {
  viewMode = "grid";
  gridViewBtn.style.background = `linear-gradient(135deg,${primary},${primaryHover})`;
  gridViewBtn.classList.add("text-white");
  listViewBtn.style.background = "";
  listViewBtn.classList.remove("text-white");
  renderProducts();
});
listViewBtn?.addEventListener("click", () => {
  viewMode = "list";
  listViewBtn.style.background = `linear-gradient(135deg,${primary},${primaryHover})`;
  listViewBtn.classList.add("text-white");
  gridViewBtn.style.background = "";
  gridViewBtn.classList.remove("text-white");
  renderProducts();
});
document.getElementById("closeModalBtn")?.addEventListener("click", closeModal);
document.getElementById("productModal")?.addEventListener("click", (e) => {
  if (e.target.id === "productModal") closeModal();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && document.getElementById("productModal").classList.contains("open")) closeModal();
});

fetchProducts();
