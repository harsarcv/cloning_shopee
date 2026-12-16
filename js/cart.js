const cartContainer = document.getElementById("cartContainer");
const emptyCart = document.getElementById("emptyCart");

const selectAllTop = document.getElementById("selectAllTop");
const selectAllBottom = document.getElementById("selectAllBottom");
const deleteSelectedButton = document.getElementById("deleteSelected");

const selectedCount = document.getElementById("selectedCount");
const cartTotal = document.getElementById("cartTotal");
const checkoutButton = document.getElementById("checkoutButton");
const chooseImageFolder = document.getElementById("chooseImageFolder");
const coinInfo = document.getElementById("coinInfo");

const searchForm = document.querySelector('form[role="search"]');
const searchInput = document.getElementById("search-product");

let cart = JSON.parse(localStorage.getItem("cart")) || [];
let products = JSON.parse(localStorage.getItem("products")) || [];
let imageDirectory = null;
let searchQuery = "";

const formatRupiah = (number) => {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(number);
};

function saveCart() {
  localStorage.setItem("cart", JSON.stringify(cart));
}

function getProduct(productId) {
  return products.find((product) => String(product.id) === String(productId));
}

function getStoreName(item) {
  const product = getProduct(item.productId);
  return product?.store?.name || "Toko";
}

function getImageName(item) {
  const product = getProduct(item.productId);
  return item.image || product?.images?.[0] || "";
}

async function getImageUrl(item) {
  const imageName = getImageName(item);

  if (!imageName) return "";

  if (
    imageName.startsWith("http") ||
    imageName.startsWith("data:") ||
    imageName.startsWith("blob:")
  ) {
    return imageName;
  }

  if (!imageDirectory) return "";

  try {
    const fileHandle = await imageDirectory.getFileHandle(imageName);
    const file = await fileHandle.getFile();

    return URL.createObjectURL(file);
  } catch {
    return "";
  }
}

async function renderCart() {
  cartContainer.innerHTML = "";

  if (cart.length === 0) {
    emptyCart.classList.remove("hidden");
    updateSummary();
    return;
  }

  emptyCart.classList.add("hidden");

  const groupedCart = {};

  cart.forEach((item, index) => {
    const matchesSearch = String(item.name || "")
      .toLowerCase()
      .includes(searchQuery);

    if (!matchesSearch) return;

    const storeName = getStoreName(item);

    if (!groupedCart[storeName]) {
      groupedCart[storeName] = [];
    }

    groupedCart[storeName].push({
      ...item,
      index,
    });
  });

  if (Object.keys(groupedCart).length === 0) {
    cartContainer.innerHTML = `
      <div class="bg-surface py-12 text-center">
        <p class="text-sm text-content-muted">
          Produk tidak ditemukan.
        </p>
      </div>
    `;

    updateSummary();
    return;
  }

  for (const [storeName, items] of Object.entries(groupedCart)) {
    const storeSection = document.createElement("div");

    storeSection.className = "bg-surface p-4";

    const storeSelected = items.every((item) => item.selected);

    storeSection.innerHTML = `
      <div class="flex items-center gap-3 border-b border-border-subtle pb-4">
        <input
          type="checkbox"
          class="store-checkbox accent-primary"
          data-store="${escapeHTML(storeName)}"
          ${storeSelected ? "checked" : ""}
        />

        <span class="text-sm font-semibold">${escapeHTML(storeName)}</span>
      </div>

      <div class="space-y-4 pt-4">
        ${items
          .map(
            (item) => `
              <div class="grid grid-cols-[24px_minmax(0,1fr)] gap-3 border-b border-border-subtle px-1 pb-4 md:grid-cols-[34px_minmax(0,1fr)_130px_150px_130px_100px] md:items-center md:gap-0 md:px-0">

                <input
                  type="checkbox"
                  class="item-checkbox accent-primary"
                  data-index="${item.index}"
                  ${item.selected ? "checked" : ""}
                />

                <div class="flex min-w-0 items-center gap-4">
                  <img
                    id="cartImage-${item.index}"
                    class="h-20 w-20 shrink-0 bg-background object-cover"
                    alt="${escapeHTML(item.name)}"
                  />

                  <div class="min-w-0">
                    <p class="line-clamp-2 text-sm text-content-heading">
                      ${escapeHTML(item.name)}
                    </p>

                    <p class="mt-2 text-xs text-content-muted">
                      Variasi: ${escapeHTML(item.color || "-")}
                      ${item.size ? ` / ${escapeHTML(item.size)}` : ""}
                    </p>

                    <p class="mt-2 text-xs text-content-muted md:hidden">
                      ${formatRupiah(Number(item.price) || 0)}
                    </p>
                  </div>
                </div>

                <div class="col-start-2 text-sm md:col-start-auto md:text-center">
                  <span class="md:hidden text-content-muted">Harga: </span>
                  ${formatRupiah(Number(item.price) || 0)}
                </div>

                <div class="col-start-2 flex items-center gap-2 md:col-start-auto md:justify-center">
                  <button
                    class="quantity-button border border-border px-3 py-1"
                    data-action="decrease"
                    data-index="${item.index}"
                  >−</button>

                  <span class="min-w-6 text-center text-sm">
                    ${item.quantity}
                  </span>

                  <button
                    class="quantity-button border border-border px-3 py-1"
                    data-action="increase"
                    data-index="${item.index}"
                  >+</button>
                </div>

                <div class="col-start-2 text-sm font-medium text-primary md:col-start-auto md:text-center">
                  ${formatRupiah(
                    (Number(item.price) || 0) * (Number(item.quantity) || 0),
                  )}
                </div>

                <div class="col-start-2 flex text-xs md:col-start-auto md:justify-center">
                  <button
                    class="delete-button hover:text-primary"
                    data-index="${item.index}"
                  >Hapus</button>
                </div>
              </div>
            `,
          )
          .join("")}
      </div>
    `;

    cartContainer.appendChild(storeSection);
  }

  await loadCartImages();
  updateSummary();
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;",
    };

    return entities[character];
  });
}

async function loadCartImages() {
  for (let index = 0; index < cart.length; index++) {
    const imageElement = document.getElementById(`cartImage-${index}`);

    if (!imageElement) continue;

    const imageUrl = await getImageUrl(cart[index]);

    if (imageUrl) {
      imageElement.src = imageUrl;
    }
  }
}

function updateSummary() {
  const selectedItems = cart.filter((item) => item.selected);

  const total = selectedItems.reduce((sum, item) => {
    return sum + (Number(item.price) || 0) * (Number(item.quantity) || 0);
  }, 0);

  selectedCount.textContent = selectedItems.length;
  cartTotal.textContent = formatRupiah(total);

  checkoutButton.disabled = selectedItems.length === 0;

  coinInfo.textContent =
    selectedItems.length > 0
      ? `${selectedItems.length} produk dipilih`
      : "Tidak ada produk yang dipilih";

  const allSelected = cart.length > 0 && cart.every((item) => item.selected);

  selectAllTop.checked = allSelected;
  selectAllBottom.checked = allSelected;
}

function selectAll(checked) {
  cart.forEach((item) => {
    item.selected = checked;
  });

  saveCart();
  renderCart();
}

searchForm.addEventListener("submit", (event) => {
  event.preventDefault();

  searchQuery = searchInput.value.trim().toLowerCase();

  renderCart();
});

selectAllTop.addEventListener("change", (event) => {
  selectAll(event.target.checked);
});

selectAllBottom.addEventListener("change", (event) => {
  selectAll(event.target.checked);
});

cartContainer.addEventListener("change", (event) => {
  if (event.target.classList.contains("item-checkbox")) {
    const index = Number(event.target.dataset.index);

    cart[index].selected = event.target.checked;

    saveCart();
    updateSummary();
  }

  if (event.target.classList.contains("store-checkbox")) {
    const storeName = event.target.dataset.store;

    cart.forEach((item) => {
      if (getStoreName(item) === storeName) {
        item.selected = event.target.checked;
      }
    });

    saveCart();
    renderCart();
  }
});

cartContainer.addEventListener("click", (event) => {
  const button = event.target.closest("button");

  if (!button) return;

  const index = Number(button.dataset.index);

  if (button.classList.contains("quantity-button")) {
    const action = button.dataset.action;

    if (action === "increase") {
      cart[index].quantity++;
    }

    if (action === "decrease") {
      if (cart[index].quantity <= 1) {
        cart.splice(index, 1);
      } else {
        cart[index].quantity--;
      }
    }

    saveCart();
    renderCart();
  }

  if (button.classList.contains("delete-button")) {
    cart.splice(index, 1);

    saveCart();
    renderCart();
  }
});

deleteSelectedButton.addEventListener("click", () => {
  cart = cart.filter((item) => !item.selected);

  saveCart();
  renderCart();
});

chooseImageFolder.addEventListener("click", async () => {
  try {
    imageDirectory = await window.showDirectoryPicker();

    await loadCartImages();
  } catch (error) {
    if (error.name !== "AbortError") {
      alert("Gagal memilih folder foto.");
    }
  }
});

checkoutButton.addEventListener("click", () => {
  const selectedItems = cart.filter((item) => item.selected);

  if (selectedItems.length === 0) return;

  localStorage.setItem("checkoutItems", JSON.stringify(selectedItems));

  alert("Produk berhasil dipilih untuk checkout.");
});

renderCart();
