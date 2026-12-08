// Smart Shopping List — plain JavaScript, data saved in localStorage

const STORAGE_KEY = "smart-shopping-list";

let items = loadItems();
let currentFilter = "all";
let editingId = null;

// Elements
const form = document.getElementById("itemForm");
const nameInput = document.getElementById("name");
const qtyInput = document.getElementById("quantity");
const priceInput = document.getElementById("price");
const categoryInput = document.getElementById("category");
const submitBtn = document.getElementById("submitBtn");
const cancelBtn = document.getElementById("cancelEdit");
const formTitle = document.getElementById("formTitle");
const listEl = document.getElementById("list");
const emptyEl = document.getElementById("empty");
const emptyText = document.getElementById("emptyText");
const searchInput = document.getElementById("search");
const toastEl = document.getElementById("toast");

// ---------- Storage ----------
function loadItems() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

function saveItems() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    /* storage unavailable — list still works for this visit */
  }
}

// ---------- Helpers ----------
const money = (n) =>
  "₹" + Number(n).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const itemTotal = (item) => item.quantity * item.price;

function showToast(message) {
  toastEl.textContent = message;
  toastEl.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toastEl.classList.remove("show"), 1800);
}

const icons = {
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5L20 7"/></svg>',
  edit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>',
  trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/></svg>',
};

// ---------- Add / Edit ----------
form.addEventListener("submit", (e) => {
  e.preventDefault();

  const name = nameInput.value.trim();
  const quantity = Math.max(1, parseInt(qtyInput.value, 10) || 1);
  const price = Math.max(0, parseFloat(priceInput.value) || 0);
  const category = categoryInput.value;

  if (!name) {
    nameInput.focus();
    return;
  }

  if (editingId) {
    const item = items.find((i) => i.id === editingId);
    if (item) Object.assign(item, { name, quantity, price, category });
    showToast("Item updated");
    resetForm();
  } else {
    items.unshift({
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      name,
      quantity,
      price,
      category,
      purchased: false,
    });
    showToast(`"${name}" added`);
    form.reset();
    qtyInput.value = 1;
    nameInput.focus();
  }

  saveItems();
  render();
});

function startEdit(id) {
  const item = items.find((i) => i.id === id);
  if (!item) return;
  editingId = id;
  nameInput.value = item.name;
  qtyInput.value = item.quantity;
  priceInput.value = item.price || "";
  categoryInput.value = item.category;
  formTitle.textContent = "Edit item";
  submitBtn.textContent = "Save changes";
  cancelBtn.classList.remove("hidden");
  form.scrollIntoView({ behavior: "smooth", block: "center" });
  nameInput.focus();
}

function resetForm() {
  editingId = null;
  form.reset();
  qtyInput.value = 1;
  formTitle.textContent = "Add an item";
  submitBtn.textContent = "Add item";
  cancelBtn.classList.add("hidden");
}

cancelBtn.addEventListener("click", resetForm);

// Quantity stepper buttons
document.querySelectorAll(".step").forEach((btn) => {
  btn.addEventListener("click", () => {
    const next = (parseInt(qtyInput.value, 10) || 1) + Number(btn.dataset.step);
    qtyInput.value = Math.max(1, next);
  });
});

// ---------- List actions ----------
function togglePurchased(id) {
  const item = items.find((i) => i.id === id);
  if (!item) return;
  item.purchased = !item.purchased;
  saveItems();
  render();
}

function deleteItem(id) {
  const item = items.find((i) => i.id === id);
  items = items.filter((i) => i.id !== id);
  if (editingId === id) resetForm();
  saveItems();
  render();
  if (item) showToast(`"${item.name}" deleted`);
}

document.getElementById("clearPurchased").addEventListener("click", () => {
  const count = items.filter((i) => i.purchased).length;
  if (!count) return showToast("No purchased items to clear");
  items = items.filter((i) => !i.purchased);
  saveItems();
  render();
  showToast(`Cleared ${count} purchased item${count > 1 ? "s" : ""}`);
});

listEl.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-action]");
  if (!btn) return;
  const id = btn.closest(".item").dataset.id;
  if (btn.dataset.action === "toggle") togglePurchased(id);
  if (btn.dataset.action === "edit") startEdit(id);
  if (btn.dataset.action === "delete") deleteItem(id);
});

// ---------- Filters ----------
document.querySelectorAll(".tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach((t) => t.classList.remove("active"));
    tab.classList.add("active");
    currentFilter = tab.dataset.filter;
    render();
  });
});

searchInput.addEventListener("input", render);

// ---------- Render ----------
function render() {
  const query = searchInput.value.trim().toLowerCase();

  const visible = items.filter((item) => {
    if (currentFilter === "pending" && item.purchased) return false;
    if (currentFilter === "purchased" && !item.purchased) return false;
    if (query && !item.name.toLowerCase().includes(query)) return false;
    return true;
  });

  // Pending items first, purchased at the bottom
  visible.sort((a, b) => a.purchased - b.purchased);

  listEl.innerHTML = "";
  visible.forEach((item) => {
    const li = document.createElement("li");
    li.className = "item" + (item.purchased ? " done" : "");
    li.dataset.id = item.id;
    li.innerHTML = `
      <button class="check" data-action="toggle" aria-label="Mark as ${item.purchased ? "pending" : "purchased"}">${icons.check}</button>
      <div class="item-main">
        <div class="item-name"></div>
        <div class="item-meta">
          <span class="tag"></span>
          <span>${item.quantity} × ${money(item.price)}</span>
        </div>
      </div>
      <div class="item-total">${money(itemTotal(item))}</div>
      <div class="actions">
        <button class="icon-btn" data-action="edit" aria-label="Edit item">${icons.edit}</button>
        <button class="icon-btn delete" data-action="delete" aria-label="Delete item">${icons.trash}</button>
      </div>`;
    // Set user text safely (no HTML injection)
    li.querySelector(".item-name").textContent = item.name;
    li.querySelector(".tag").textContent = item.category;
    listEl.appendChild(li);
  });

  // Empty state
  const isEmpty = visible.length === 0;
  emptyEl.classList.toggle("hidden", !isEmpty);
  if (isEmpty) {
    if (items.length === 0) emptyText.textContent = "Your list is empty. Add your first item above.";
    else if (query) emptyText.textContent = "No items match your search.";
    else if (currentFilter === "pending") emptyText.textContent = "All done — nothing pending! 🎉";
    else emptyText.textContent = "Nothing purchased yet.";
  }

  updateSummary();
}

function updateSummary() {
  const total = items.reduce((sum, i) => sum + itemTotal(i), 0);
  const spent = items.filter((i) => i.purchased).reduce((sum, i) => sum + itemTotal(i), 0);
  const purchasedCount = items.filter((i) => i.purchased).length;
  const pct = items.length ? Math.round((purchasedCount / items.length) * 100) : 0;

  document.getElementById("totalCost").textContent = money(total);
  document.getElementById("spentCost").textContent = money(spent);
  document.getElementById("remainingCost").textContent = money(total - spent);

  document.getElementById("countAll").textContent = items.length;
  document.getElementById("countPending").textContent = items.length - purchasedCount;
  document.getElementById("countPurchased").textContent = purchasedCount;

  document.getElementById("progressLabel").textContent = `${purchasedCount} of ${items.length} items bought`;
  document.getElementById("progressPct").textContent = pct + "%";
  document.getElementById("progressBar").style.width = pct + "%";
}

render();
