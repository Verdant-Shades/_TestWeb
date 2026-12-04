"use strict";

const products = [
  { id: "linen-tote", name: "Everyday Linen Tote", category: "Accessories", price: 420, tag: "Bestseller", image: "https://images.unsplash.com/photo-1590874103328-eac38a683ce7?auto=format&fit=crop&w=800&q=85", alt: "Natural linen tote bag on a light background" },
  { id: "ceramic-mug", name: "Morning Ritual Mug", category: "Home", price: 280, tag: "A little ritual", image: "https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?auto=format&fit=crop&w=800&q=85", alt: "Handmade ceramic mug on a wooden table" },
  { id: "field-notes", name: "Field Notes Journal", category: "Stationery", price: 190, tag: "Made for ideas", image: "https://images.unsplash.com/photo-1531346878377-a5be20888e57?auto=format&fit=crop&w=800&q=85", alt: "Open notebook with a pen and stationery" },
  { id: "sunny-vase", name: "Sunday Stoneware Vase", category: "Home", price: 650, tag: "Small batch", image: "https://images.unsplash.com/photo-1578500494198-246f612d3b3d?auto=format&fit=crop&w=800&q=85", alt: "Sculptural ceramic vase with dried flowers" },
  { id: "soft-socks", name: "Cloud-soft Crew Socks", category: "Accessories", price: 160, tag: "Soft days ahead", image: "https://images.unsplash.com/photo-1586350977771-b3b0abd50c82?auto=format&fit=crop&w=800&q=85", alt: "Soft neutral-colored socks folded together" },
  { id: "daily-candle", name: "Slow Morning Candle", category: "Home", price: 340, tag: "Slow down", image: "https://images.unsplash.com/photo-1603006905003-be475563bc59?auto=format&fit=crop&w=800&q=85", alt: "A candle glowing in a warm, calm room" },
  { id: "sun-print", name: "A Little More Sun Print", category: "Art", price: 520, tag: "Good energy", image: "https://images.unsplash.com/photo-1579783902614-a3fb3927b6a5?auto=format&fit=crop&w=800&q=85", alt: "Colorful framed art print on a gallery wall" },
  { id: "pocket-pouch", name: "Pocket-sized Pouch", category: "Accessories", price: 310, tag: "Easy favorite", image: "https://images.unsplash.com/photo-1591561954557-26941169b49e?auto=format&fit=crop&w=800&q=85", alt: "Small everyday pouch in a warm neutral color" },
  { id: "plant-mister", name: "Sunday Plant Mister", category: "Home", price: 240, tag: "For your greens", image: "https://images.unsplash.com/photo-1416879595882-3373a0480b5b?auto=format&fit=crop&w=800&q=85", alt: "Green houseplants in a bright, sunlit space" },
  { id: "color-pencils", name: "Daydream Color Pencils", category: "Stationery", price: 220, tag: "Color outside", image: "https://images.unsplash.com/photo-1513364776144-60967b0f800f?auto=format&fit=crop&w=800&q=85", alt: "Colorful art supplies arranged on a desk" }
];

const STARTING_BALANCE = 5000;
const STORAGE_KEYS = { balance: "shelf.balance", history: "shelf.history" };
const currency = new Intl.NumberFormat("en-US");
const productGrid = document.querySelector("#product-grid");
const categoryList = document.querySelector("#category-list");
const searchInput = document.querySelector("#search-input");
const cartPanel = document.querySelector("#cart-panel");
const drawerScrim = document.querySelector("#drawer-scrim");
const cartItems = document.querySelector("#cart-items");
const cartEmpty = document.querySelector("#cart-empty");
const cartFooter = document.querySelector("#cart-footer");
const checkoutError = document.querySelector("#checkout-error");
const toast = document.querySelector("#toast");

let balance = loadBalance();
let purchaseHistory = loadHistory();
let cart = new Map();
let activeCategory = "All";
let toastTimeout;

function loadBalance() {
  const savedBalance = localStorage.getItem(STORAGE_KEYS.balance);
  if (savedBalance === null) return STARTING_BALANCE;
  const parsedBalance = Number(savedBalance);
  if (!Number.isSafeInteger(parsedBalance) || parsedBalance < 0) {
    console.warn("Saved SHELF balance was invalid. Starting with the default balance.");
    return STARTING_BALANCE;
  }
  return parsedBalance;
}

function loadHistory() {
  const savedHistory = localStorage.getItem(STORAGE_KEYS.history);
  if (savedHistory === null) return [];
  try {
    const parsedHistory = JSON.parse(savedHistory);
    if (!Array.isArray(parsedHistory)) throw new TypeError("Purchase history must be an array.");
    return parsedHistory.filter((purchase) =>
      purchase &&
      typeof purchase.id === "string" &&
      typeof purchase.date === "string" &&
      Number.isSafeInteger(purchase.total) &&
      Array.isArray(purchase.items) &&
      purchase.items.every((item) =>
        item &&
        typeof item.name === "string" &&
        Number.isSafeInteger(item.quantity) &&
        item.quantity > 0
      )
    );
  } catch (error) {
    console.warn("Saved SHELF purchase history could not be read.", error);
    return [];
  }
}

function formatCoins(amount) {
  return `${currency.format(amount)} Coins`;
}

function setBalance(nextBalance) {
  localStorage.setItem(STORAGE_KEYS.balance, String(nextBalance));
  balance = nextBalance;
  document.querySelector("#balance").textContent = formatCoins(balance);
}

function renderCategories() {
  const categories = ["All", ...new Set(products.map((product) => product.category))];
  categoryList.replaceChildren();
  categories.forEach((category) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `category-button${category === activeCategory ? " is-active" : ""}`;
    button.textContent = category;
    button.setAttribute("aria-pressed", String(category === activeCategory));
    button.addEventListener("click", () => {
      activeCategory = category;
      renderCategories();
      renderProducts();
    });
    categoryList.append(button);
  });
}

function renderProducts() {
  const query = searchInput.value.trim().toLocaleLowerCase();
  const filteredProducts = products.filter((product) => {
    const matchesCategory = activeCategory === "All" || product.category === activeCategory;
    const matchesQuery = `${product.name} ${product.category}`.toLocaleLowerCase().includes(query);
    return matchesCategory && matchesQuery;
  });

  productGrid.replaceChildren();
  filteredProducts.forEach((product) => {
    const card = document.createElement("article");
    card.className = "product-card";

    const imageWrap = document.createElement("div");
    imageWrap.className = "product-image-wrap";
    const image = document.createElement("img");
    image.className = "product-image";
    image.src = product.image;
    image.alt = product.alt;
    image.loading = "lazy";
    imageWrap.append(image);

    const tag = document.createElement("span");
    tag.className = "product-tag";
    tag.textContent = product.tag;
    imageWrap.append(tag);

    const addButton = document.createElement("button");
    addButton.className = "add-button";
    addButton.type = "button";
    addButton.textContent = "+";
    addButton.setAttribute("aria-label", `Add ${product.name} to cart`);
    addButton.addEventListener("click", () => addToCart(product.id));
    imageWrap.append(addButton);

    const info = document.createElement("div");
    info.className = "product-info";
    const details = document.createElement("div");
    const name = document.createElement("h3");
    name.textContent = product.name;
    const category = document.createElement("p");
    category.className = "product-category";
    category.textContent = product.category;
    details.append(name, category);

    const price = document.createElement("span");
    price.className = "product-price";
    price.textContent = formatCoins(product.price);
    info.append(details, price);
    card.append(imageWrap, info);
    productGrid.append(card);
  });

  document.querySelector("#result-count").textContent = `${filteredProducts.length} ${filteredProducts.length === 1 ? "find" : "finds"}`;
  document.querySelector("#empty-state").hidden = filteredProducts.length !== 0;
}

function addToCart(productId) {
  cart.set(productId, (cart.get(productId) || 0) + 1);
  renderCart();
  showToast(`${products.find((product) => product.id === productId).name} added to your cart.`);
}

function changeQuantity(productId, amount) {
  const nextQuantity = (cart.get(productId) || 0) + amount;
  if (nextQuantity <= 0) cart.delete(productId);
  else cart.set(productId, nextQuantity);
  renderCart();
}

function removeFromCart(productId) {
  cart.delete(productId);
  renderCart();
}

function renderCart() {
  cartItems.replaceChildren();
  const entries = [...cart.entries()];
  const itemCount = entries.reduce((sum, [, quantity]) => sum + quantity, 0);
  const total = entries.reduce((sum, [id, quantity]) => {
    const product = products.find((item) => item.id === id);
    return sum + product.price * quantity;
  }, 0);

  document.querySelector("#cart-count").textContent = String(itemCount);
  document.querySelector("#cart-total").textContent = formatCoins(total);
  cartEmpty.hidden = entries.length !== 0;
  cartFooter.hidden = entries.length === 0;
  checkoutError.hidden = true;
  document.querySelector("#checkout-button").disabled = total > balance;

  entries.forEach(([id, quantity]) => {
    const product = products.find((item) => item.id === id);
    const row = document.createElement("article");
    row.className = "cart-item";
    const image = document.createElement("img");
    image.src = product.image;
    image.alt = "";
    image.loading = "lazy";

    const details = document.createElement("div");
    details.className = "cart-item-details";
    const text = document.createElement("div");
    const name = document.createElement("h3");
    name.textContent = product.name;
    const price = document.createElement("p");
    price.textContent = `${formatCoins(product.price)} each`;
    text.append(name, price);

    const quantityControl = document.createElement("div");
    quantityControl.className = "quantity-control";
    const decrease = document.createElement("button");
    decrease.type = "button";
    decrease.textContent = "−";
    decrease.setAttribute("aria-label", `Decrease ${product.name} quantity`);
    decrease.addEventListener("click", () => changeQuantity(id, -1));
    const quantityLabel = document.createElement("span");
    quantityLabel.textContent = String(quantity);
    const increase = document.createElement("button");
    increase.type = "button";
    increase.textContent = "+";
    increase.setAttribute("aria-label", `Increase ${product.name} quantity`);
    increase.addEventListener("click", () => changeQuantity(id, 1));
    quantityControl.append(decrease, quantityLabel, increase);
    details.append(text, quantityControl);

    const end = document.createElement("div");
    end.className = "cart-item-end";
    const lineTotal = document.createElement("strong");
    lineTotal.textContent = formatCoins(product.price * quantity);
    const remove = document.createElement("button");
    remove.className = "remove-item";
    remove.type = "button";
    remove.textContent = "Remove";
    remove.setAttribute("aria-label", `Remove ${product.name} from cart`);
    remove.addEventListener("click", () => removeFromCart(id));
    end.append(lineTotal, remove);
    row.append(image, details, end);
    cartItems.append(row);
  });
}

function renderHistory() {
  const historyList = document.querySelector("#history-list");
  historyList.replaceChildren();
  if (purchaseHistory.length === 0) {
    const empty = document.createElement("p");
    empty.className = "history-empty";
    empty.textContent = "Your story starts with your first purchase.";
    historyList.append(empty);
    return;
  }

  purchaseHistory.slice(0, 5).forEach((purchase) => {
    const entry = document.createElement("article");
    entry.className = "history-entry";
    const details = document.createElement("div");
    const title = document.createElement("h3");
    title.className = "history-entry-title";
    title.textContent = purchase.items.map((item) => item.name).join(", ");
    const itemCount = purchase.items.reduce((sum, item) => sum + item.quantity, 0);
    const meta = document.createElement("p");
    meta.className = "history-entry-meta";
    meta.textContent = `${itemCount} ${itemCount === 1 ? "item" : "items"}`;
    details.append(title, meta);

    const total = document.createElement("strong");
    total.className = "history-entry-total";
    total.textContent = `− ${formatCoins(purchase.total)}`;
    const date = document.createElement("p");
    date.className = "history-entry-date";
    date.textContent = new Date(purchase.date).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" });
    entry.append(details, total, date);
    historyList.append(entry);
  });
}

function openCart() {
  cartPanel.classList.add("is-open");
  cartPanel.setAttribute("aria-hidden", "false");
  drawerScrim.hidden = false;
  requestAnimationFrame(() => drawerScrim.classList.add("is-visible"));
  document.body.classList.add("cart-open");
  document.querySelector("#cart-trigger").setAttribute("aria-expanded", "true");
  document.querySelector("#close-cart").focus();
}

function closeCart() {
  cartPanel.classList.remove("is-open");
  cartPanel.setAttribute("aria-hidden", "true");
  drawerScrim.classList.remove("is-visible");
  document.body.classList.remove("cart-open");
  document.querySelector("#cart-trigger").setAttribute("aria-expanded", "false");
  window.setTimeout(() => {
    if (!cartPanel.classList.contains("is-open")) drawerScrim.hidden = true;
  }, 250);
  document.querySelector("#cart-trigger").focus();
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("is-visible");
  window.clearTimeout(toastTimeout);
  toastTimeout = window.setTimeout(() => toast.classList.remove("is-visible"), 2600);
}

function checkout() {
  if (cart.size === 0) return;
  const total = [...cart.entries()].reduce((sum, [id, quantity]) => {
    return sum + products.find((product) => product.id === id).price * quantity;
  }, 0);
  if (total > balance) {
    checkoutError.textContent = `You need ${formatCoins(total - balance)} more to complete this purchase.`;
    checkoutError.hidden = false;
    return;
  }

  const items = [...cart.entries()].map(([id, quantity]) => ({
    name: products.find((product) => product.id === id).name,
    quantity
  }));
  const purchase = { id: `${Date.now()}`, date: new Date().toISOString(), total, items };
  const nextHistory = [purchase, ...purchaseHistory].slice(0, 30);
  localStorage.setItem(STORAGE_KEYS.history, JSON.stringify(nextHistory));
  setBalance(balance - total);
  purchaseHistory = nextHistory;
  cart.clear();
  renderCart();
  renderHistory();
  closeCart();
  showToast(`Purchase confirmed! ${formatCoins(total)} spent. Enjoy your finds.`);
}

searchInput.addEventListener("input", renderProducts);
document.querySelector("#cart-trigger").addEventListener("click", openCart);
document.querySelector("#close-cart").addEventListener("click", closeCart);
document.querySelector("#continue-shopping").addEventListener("click", closeCart);
document.querySelector("#checkout-button").addEventListener("click", checkout);
drawerScrim.addEventListener("click", closeCart);
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && cartPanel.classList.contains("is-open")) closeCart();
  if (event.key === "/" && document.activeElement !== searchInput && !event.ctrlKey && !event.metaKey && !event.altKey) {
    event.preventDefault();
    searchInput.focus();
  }
});

document.querySelector("#balance").textContent = formatCoins(balance);
renderCategories();
renderProducts();
renderCart();
renderHistory();
