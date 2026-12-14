document.addEventListener("DOMContentLoaded", function () {
  const recommendationList = document.getElementById("recommendationList");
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

      const imageName = Array.isArray(product.images) ? product.images[0] : "";

      const imageUrl = imageUrls.get(imageName);

      const imageHtml = imageUrl
        ? `<img
            class="w-full aspect-square object-cover"
            src="${imageUrl}"
            alt="${escapeHtml(product.name)}"
          />`
        : `<div class="w-full aspect-square bg-surface-subtle flex items-center justify-center text-xs text-content-muted">
            Foto produk
          </div>`;

      const item = document.createElement("li");

      item.innerHTML = `
        <article class="border border-border rounded-md overflow-hidden transition-all duration-200 ease-out hover:-translate-y-1 hover:shadow-md hover:border-border-strong">
          <a href="post.html?id=${encodeURIComponent(product.id)}" class="block">
            <div class="relative">
              ${imageHtml}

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
});
