import { db, collection, getDocs, query, where } from "../firebase-config.js";

const primary = "#E09C27";
const primaryHover = "#E5CD2F";

const categories = [
  { icon: "📓", name: "Notebooks", count: 120, color: primary },
  { icon: "🎨", name: "Drawing Books", count: 45, color: primaryHover },
  { icon: "📊", name: "Project Files", count: 35, color: primary },
  { icon: "📝", name: "Exercise Books", count: 80, color: primaryHover },
  { icon: "📒", name: "Diaries", count: 25, color: primary },
  { icon: "✏️", name: "Stationery Kits", count: 30, color: primaryHover },
];

function renderCategories() {
  const grid = document.getElementById("categoriesGrid");
  if (!grid) return;
  grid.innerHTML = categories
    .map(
      (c, i) => `
    <div class="lift-card text-center p-4 rounded-2xl border cursor-pointer animate-on-scroll" style="box-shadow:0 4px 12px rgba(0,0,0,0.03); transition-delay:${i * 70}ms">
      <div style="font-size:40px;margin-bottom:16px">${c.icon}</div>
      <h3 class="font-semibold mb-1 text-[16px] text-dark">${c.name}</h3>
      <p class="text-muted text-sm mb-3">${c.count}+ Products</p>
      <a href="products.html" class="font-medium inline-flex items-center gap-1 text-[13px] no-underline" style="color:${c.color}">
        Explore <i class="fa-solid fa-arrow-right"></i>
      </a>
    </div>`
    )
    .join("");
  document.querySelectorAll(".animate-on-scroll").forEach((el) => {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((e) => e.isIntersecting && e.target.classList.add("animate-in"));
    }, { threshold: 0.15 });
    observer.observe(el);
  });
}

async function loadFeaturedProducts() {
  try {
    const q = query(collection(db, "products"), where("featured", "==", true), where("isActive", "==", true));
    const snap = await getDocs(q);
    let products = snap.docs.map((d) => ({ id: d.id, ...d.data() }));

    // Fallback: if no featured flagged products yet, just grab up to 6 active products
    if (products.length === 0) {
      const allSnap = await getDocs(query(collection(db, "products"), where("isActive", "==", true)));
      products = allSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
    }
    products = products.slice(0, 6);
    if (products.length === 0) return;

    document.getElementById("featuredSection")?.classList.remove("hidden");
    const statProducts = document.getElementById("statProducts");
    if (statProducts) statProducts.textContent = `${products.length}+`;

    const grid = document.getElementById("featuredProductsGrid");
    grid.innerHTML = products
      .map((p, i) => {
        const img = p.images?.[0]?.url || "assets/images/others/mc4.jpeg";
        const pages = p.variants?.[0]?.pages || "N/A";
        return `
        <div class="lift-card bg-white rounded-2xl overflow-hidden animate-on-scroll animate-in" style="box-shadow:0 4px 12px rgba(0,0,0,0.05); transition-delay:${i * 90}ms">
          <div class="relative group" style="aspect-ratio:1;overflow:hidden">
            <img src="${img}" alt="${p.name}" class="w-full h-full object-cover transition-transform duration-500" />
            <div class="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity" style="background:rgba(0,0,0,0.5)">
              <a href="products.html" class="rounded-full px-4 py-2 text-white" style="background:${primary}">View Product</a>
            </div>
          </div>
          <div class="p-3">
            <span class="uppercase font-semibold text-[12px]" style="color:${primary}">${p.category || ""}</span>
            <h4 class="font-semibold my-2 text-dark">${p.name}</h4>
            <p class="mb-0 text-muted text-[14px]">${pages} Pages</p>
          </div>
        </div>`;
      })
      .join("");
  } catch (err) {
    console.error("Error fetching featured products:", err);
  }
}

renderCategories();
loadFeaturedProducts();
