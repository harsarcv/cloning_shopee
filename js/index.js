document.addEventListener("DOMContentLoaded", function () {
  const recommendationList = document.getElementById("recommendationList");
  const bestSellingList = document.getElementById("bestSellingList");
  const selectFolderButton = document.getElementById("selectHomeImageFolder");

  if (!recommendationList) return;

  let products = [];
  let imageFolderHandle = null;
  const imageUrls = new Map();

  try {
    const storedProducts = JSON.parse(localStorage.getItem("products") || "[]");
    products = Array.isArray(storedProducts) ? storedProducts : [];
  } catch (error) {
    console.error("Gagal membaca data produk:", error);
  }

  function formatPrice(value) {
    return "Rp" + Number(value || 0).toLocaleString("id-ID");
  }

  function formatCount(value) {
    const number = Number(value || 0);

    if (number >= 1000) {
      return (
        (number / 1000).toLocaleString("id-ID", {
          maximumFractionDigits: 1,
        }) + "RB+"
      );
    }

    return number.toLocaleString("id-ID");
  }

  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, function (character) {
      const entities = {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      };

      return entities[character];
    });
  }

  function getProductImage(product) {
    const imageName = Array.isArray(product.images) ? product.images[0] : "";
    const imageUrl = imageUrls.get(imageName);

    return imageUrl
      ? `<img class="w-full aspect-square object-cover" src="${imageUrl}" alt="${escapeHtml(product.name)}" />`
      : `<div class="w-full aspect-square bg-surface-subtle flex items-center justify-center text-xs text-content-muted">Foto produk</div>`;
  }

  function renderRecommendations() {
    const activeProducts = products.filter(function (product) {
      return product.status === "active";
    });

    recommendationList.innerHTML = "";

    if (activeProducts.length === 0) {
      recommendationList.innerHTML = `
        <li class="col-span-full py-10 text-center text-sm text-content-muted">
          Belum ada produk yang tersedia.
        </li>
      `;
      return;
    }

    activeProducts.forEach(function (product) {
      const originalPrice = Number(product.originalPrice || 0);
      const price = Number(product.price || 0);

      const discount =
        originalPrice > price && originalPrice > 0
          ? Math.round((1 - price / originalPrice) * 100)
          : 0;

      const item = document.createElement("li");

      item.innerHTML = `
        <article class="border border-border rounded-md overflow-hidden transition-all duration-200 ease-out hover:-translate-y-1 hover:shadow-md hover:border-border-strong">
          <a href="detail.html?id=${encodeURIComponent(product.id)}" class="block">
            <div class="relative">
              ${getProductImage(product)}
              ${
                discount > 0
                  ? `<span class="absolute top-1 right-0 bg-primary text-content-inverse text-xs px-1">-${discount}%</span>`
                  : ""
              }
            </div>

            <div class="p-2 bg-surface">
              <h3 class="text-xs sm:text-sm text-content-strong line-clamp-2">
                ${escapeHtml(product.name)}
              </h3>

              <div class="flex flex-wrap items-center justify-between gap-1 mt-2 sm:mt-3">
                <p class="text-xs sm:text-sm text-primary">
                  ${formatPrice(product.price)}
                </p>

                <p class="text-[10px] sm:text-xs text-content-body">
                  ${formatCount(product.sold)} terjual
                </p>
              </div>

              <p class="text-[10px] text-content-subtle mt-1">
                ${escapeHtml(product.specification?.shippedFrom || "-")}
              </p>
            </div>
          </a>
        </article>
      `;

      recommendationList.appendChild(item);
    });
  }

  function renderFlashSale() {
    const flashSaleList = document.getElementById("flashSaleList");

    if (!flashSaleList) return;

    const flashSaleProducts = products.filter(function (product) {
      return product.status === "active" && product.isFlashSale === true;
    });

    flashSaleList.innerHTML = "";

    if (flashSaleProducts.length === 0) {
      flashSaleList.innerHTML = `
      <li class="col-span-full py-10 text-center text-sm text-content-muted">
        Belum ada produk Flash Sale.
      </li>
    `;
      return;
    }

    flashSaleProducts.forEach(function (product) {
      const originalPrice = Number(product.originalPrice || 0);
      const price = Number(product.price || 0);

      const discount =
        originalPrice > price && originalPrice > 0
          ? Math.round((1 - price / originalPrice) * 100)
          : 0;

      const item = document.createElement("li");

      item.innerHTML = `
      <article>
        <a href="detail.html?id=${encodeURIComponent(product.id)}" class="block">
          <div class="relative">
            ${getProductImage(product)}

            ${
              discount > 0
                ? `<span class="absolute top-1 left-0 bg-danger-dark text-content-inverse text-xs px-1">${discount}% OFF</span>`
                : ""
            }
          </div>

          <h3 class="sr-only">${escapeHtml(product.name)}</h3>

          <p class="text-center text-sm sm:text-lg text-primary font-semibold mt-2 sm:mt-3">
            ${formatPrice(product.price)}
          </p>

          ${
            originalPrice > price && originalPrice > 0
              ? `<p class="text-center text-xs text-content-subtle line-through">${formatPrice(originalPrice)}</p>`
              : ""
          }
        </a>

        <p class="mt-2 rounded-full bg-primary-soft text-content-inverse text-xs font-bold text-center">
          ${formatCount(product.sold)} TERJUAL
        </p>
      </article>
    `;

      flashSaleList.appendChild(item);
    });
  }

  function renderBestSelling() {
    if (!bestSellingList) return;

    const bestSellingProducts = products
      .filter(function (product) {
        return product.status === "active";
      })
      .sort(function (a, b) {
        return Number(b.sold || 0) - Number(a.sold || 0);
      })
      .slice(0, 6);

    bestSellingList.innerHTML = "";

    if (bestSellingProducts.length === 0) {
      bestSellingList.innerHTML = `
        <li class="col-span-full py-10 text-center text-sm text-content-muted">
          Belum ada produk terlaris.
        </li>
      `;
      return;
    }

    bestSellingProducts.forEach(function (product, index) {
      const item = document.createElement("li");

      item.innerHTML = `
        <article class="border border-border rounded-md overflow-hidden transition-all duration-200 ease-out hover:-translate-y-1 hover:shadow-md hover:border-border-strong">
          <a href="detail.html?id=${encodeURIComponent(product.id)}" class="block">
            <div class="relative">
              ${getProductImage(product)}

              <span class="absolute top-0 left-0 bg-linear-to-b from-secondary to-secondary-light text-content-inverse text-xs font-bold px-2 py-2">
                TOP ${index + 1}
              </span>

              <p class="absolute bottom-0 left-0 w-full bg-overlay/30 text-content-inverse text-xs font-semibold text-center py-1">
                ${formatCount(product.sold)} terjual
              </p>
            </div>
            <h3 class="mt-2 mb-4 sm:mt-4 px-2 text-xs sm:text-sm font-semibold text-content-secondary line-clamp-2 h-9 sm:h-10 overflow-hidden leading-4 sm:leading-5">
              ${escapeHtml(product.name)}
            </h3>

            <p class="px-2 pb-2 text-xs sm:text-sm text-primary font-semibold">
              ${formatPrice(product.price)}
            </p>
          </a>
        </article>
      `;

      bestSellingList.appendChild(item);
    });
  }

  async function selectImageFolder() {
    if (!window.showDirectoryPicker) {
      alert("Gunakan Chrome atau Edge melalui localhost.");
      return;
    }

    try {
      imageFolderHandle = await window.showDirectoryPicker({
        mode: "read",
      });

      imageUrls.forEach(function (url) {
        URL.revokeObjectURL(url);
      });

      imageUrls.clear();

      for (const product of products) {
        const images = Array.isArray(product.images) ? product.images : [];

        for (const imageName of images) {
          if (imageUrls.has(imageName)) continue;

          try {
            const fileHandle = await imageFolderHandle.getFileHandle(imageName);
            const file = await fileHandle.getFile();

            imageUrls.set(imageName, URL.createObjectURL(file));
          } catch (error) {
            console.warn("Foto tidak ditemukan:", imageName);
          }
        }
      }

      renderRecommendations();
      renderBestSelling();
      renderFlashSale();
    } catch (error) {
      if (error.name !== "AbortError") {
        console.error("Gagal memuat foto:", error);
        alert("Gagal memuat foto produk.");
      }
    }
  }

  if (selectFolderButton) {
    selectFolderButton.addEventListener("click", selectImageFolder);
  }

  renderRecommendations();
  renderBestSelling();
  renderFlashSale();
});
