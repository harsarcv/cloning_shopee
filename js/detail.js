document.addEventListener("DOMContentLoaded", function () {
  const params = new URLSearchParams(window.location.search);
  const productId = Number(params.get("id"));
  const products = JSON.parse(localStorage.getItem("products") || "[]");
  const product = products.find(function (item) {
    return Number(item.id) === productId;
  });

  if (!product) {
    alert("Produk tidak ditemukan. Silakan buka produk dari halaman utama.");
    return;
  }

  const formatPrice = function (value) {
    return "Rp" + Number(value || 0).toLocaleString("id-ID");
  };

  const formatCount = function (value) {
    return Number(value || 0).toLocaleString("id-ID");
  };

  const formatRibuan = function (value) {
    const number = Number(value) || 0;

    if (number >= 1000) {
      return (
        (number / 1000).toLocaleString("id-ID", {
          maximumFractionDigits: 1,
        }) + "rb"
      );
    }

    return number.toString();
  };

  const setText = function (id, value) {
    const element = document.getElementById(id);
    if (element) element.textContent = value ?? "-";
  };

  setText("breadcrumbProductName", product.name);
  setText("detailProductName", product.name);
  setText("detailProductRating", product.rating);
  setText("detailReviewCount", formatRibuan(product.reviewCount));
  setText("detailSold", formatRibuan(product.sold));
  setText("detailProductPrice", formatPrice(product.price));
  setText(
    "detailOriginalPrice",
    product.originalPrice ? formatPrice(product.originalPrice) : "",
  );

  const discount =
    product.originalPrice > product.price && product.originalPrice > 0
      ? Math.round((1 - product.price / product.originalPrice) * 100)
      : 0;

  setText("detailDiscount", discount ? "-" + discount + "%" : "");
  setText("detailStock", "Tersedia " + formatCount(product.stock));

  const quantityElement = document.getElementById("detailQuantity");
  const decreaseButton = document.getElementById("decreaseQuantity");
  const increaseButton = document.getElementById("increaseQuantity");

  let quantity = 1;
  const maxStock = Math.max(0, Number(product.stock) || 0);

  function updateQuantity() {
    quantityElement.textContent = quantity;

    decreaseButton.disabled = quantity <= 1;
    increaseButton.disabled = quantity >= maxStock || maxStock === 0;

    decreaseButton.classList.toggle("opacity-40", decreaseButton.disabled);
    increaseButton.classList.toggle("opacity-40", increaseButton.disabled);
  }

  decreaseButton.addEventListener("click", function () {
    if (quantity > 1) {
      quantity--;
      updateQuantity();
    }
  });

  increaseButton.addEventListener("click", function () {
    if (quantity < maxStock) {
      quantity++;
      updateQuantity();
    }
  });

  if (maxStock === 0) {
    quantity = 0;
  }

  updateQuantity();

  setText("detailStoreName", product.store?.name || "Nama Toko");

  const storeValues = [
    formatRibuan(product.store?.rating),
    formatCount(product.store?.productCount),
    (product.store?.chatResponse ?? 0) + "%",
    product.store?.chatTime || "-",
    product.store?.joined || "-",
    formatRibuan(product.store?.followers),
  ];

  document
    .querySelectorAll("#detailStoreStats span")
    .forEach(function (element, index) {
      if (storeValues[index] !== undefined) {
        element.textContent = storeValues[index];
      }
    });

  const specification = product.specification || {};

  setText("detailCategory", specification.category);
  setText("detailBrand", specification.brand);
  setText("detailPattern", specification.pattern);
  setText("detailOrigin", specification.origin);
  setText("detailMaterial", specification.material);
  setText("detailShippedFrom", specification.shippedFrom);
  setText(
    "detailAvailability",
    Number(product.stock) > 0 ? "TERSEDIA" : "STOK HABIS",
  );

  const description = document.getElementById("detailDescription");

  if (description) {
    description.textContent =
      product.specification?.description || "Belum ada deskripsi produk.";

    description.className = "p-4 text-sm leading-7 whitespace-pre-line";
  }

  const colorContainer = document.getElementById("productColorOptions");
  const sizeContainer = document.getElementById("productSizeOptions");

  function renderOptions(container, values, name) {
    if (!container) return;

    container.innerHTML = "";

    (Array.isArray(values) ? values : []).forEach(function (value, index) {
      const label = document.createElement("label");
      label.className = "cursor-pointer";

      const input = document.createElement("input");
      input.type = "radio";
      input.name = name;
      input.value = value;
      input.className = "peer sr-only";
      input.checked = false;

      const span = document.createElement("span");

      span.className =
        name === "warna"
          ? "block border px-3 sm:px-4 py-2 sm:py-3 text-xs sm:text-sm hover:border-primary peer-checked:border-primary peer-checked:text-primary"
          : "flex items-center justify-center border w-12 sm:w-16 h-9 sm:h-10 text-xs sm:text-sm hover:border-primary peer-checked:border-primary peer-checked:text-primary";

      span.textContent = value;

      label.append(input, span);
      container.appendChild(label);
    });
  }

  renderOptions(colorContainer, product.variants?.colors, "warna");
  renderOptions(sizeContainer, product.variants?.sizes, "ukuran");

  const mainImage = document.getElementById("mainProductImage");
  const thumbnails = document.getElementById("productThumbnails");

  const imageNames = Array.isArray(product.images)
    ? product.images.filter(Boolean).slice(0, 5)
    : [];

  let currentImageUrls = [];

  if (mainImage) {
    mainImage.removeAttribute("src");
    mainImage.alt = "Pilih folder foto produk untuk melihat gambar";
  }

  if (thumbnails) {
    thumbnails.innerHTML = "";
  }

  function clearCurrentImageUrls() {
    currentImageUrls.forEach(function (url) {
      URL.revokeObjectURL(url);
    });

    currentImageUrls = [];
  }

  function renderThumbnails(urls) {
    if (!mainImage || !thumbnails || urls.length === 0) return;

    mainImage.src = urls[0];
    mainImage.alt = product.name || "Foto produk";
    thumbnails.innerHTML = "";
    thumbnails.style.gridTemplateColumns = `repeat(${urls.length}, minmax(0, 1fr))`;

    urls.forEach(function (url, index) {
      const image = document.createElement("img");

      image.src = url;
      image.alt = "Foto produk " + (index + 1);
      image.className =
        "w-full aspect-square object-contain cursor-pointer " +
        (index === 0
          ? "border-2 border-primary"
          : "border border-border-subtle");

      image.addEventListener("click", function () {
        mainImage.src = url;

        thumbnails.querySelectorAll("img").forEach(function (thumbnail) {
          thumbnail.className =
            "w-full aspect-square object-contain border border-border-subtle cursor-pointer";
        });

        image.className =
          "w-full aspect-square object-contain border-2 border-primary cursor-pointer";
      });

      thumbnails.appendChild(image);
    });
  }

  const folderButton = document.createElement("button");

  folderButton.type = "button";
  folderButton.textContent = "Pilih folder foto produk";
  folderButton.className = "mt-3 text-xs text-link underline cursor-pointer";

  if (thumbnails) {
    thumbnails.after(folderButton);
  }

  folderButton.addEventListener("click", async function () {
    if (!imageNames.length) {
      alert(
        "Produk ini belum memiliki foto yang tersimpan dari halaman admin.",
      );
      return;
    }

    if (!window.showDirectoryPicker) {
      alert(
        "Browser ini belum mendukung pemilihan folder. Gunakan Chrome atau Edge melalui localhost.",
      );
      return;
    }

    try {
      const folder = await window.showDirectoryPicker({
        mode: "read",
      });

      const urls = [];
      const missingFiles = [];

      for (const fileName of imageNames) {
        try {
          const fileHandle = await folder.getFileHandle(fileName);
          const file = await fileHandle.getFile();

          urls.push(URL.createObjectURL(file));
        } catch (error) {
          missingFiles.push(fileName);
        }
      }

      if (urls.length === 0) {
        alert(
          "Foto tidak ditemukan. Pastikan kamu memilih folder yang sama dengan folder foto yang dipilih saat menambahkan produk di admin.",
        );
        return;
      }

      clearCurrentImageUrls();
      currentImageUrls = urls;
      renderThumbnails(currentImageUrls);

      folderButton.textContent = "Pilih ulang folder foto";

      if (missingFiles.length > 0) {
        alert("Sebagian foto tidak ditemukan: " + missingFiles.join(", "));
      }
    } catch (error) {
      if (error.name !== "AbortError") {
        console.error("Gagal memuat foto produk:", error);
        alert(
          "Foto gagal dimuat. Pastikan kamu memilih folder foto produk yang benar.",
        );
      }
    }
  });

  const addToCartButton = Array.from(document.querySelectorAll("button")).find(
    function (button) {
      return button.textContent.trim() === "Masukkan Keranjang";
    },
  );

  const cartCountElement = document.getElementById("cartCount");

  function getCart() {
    return JSON.parse(localStorage.getItem("cart") || "[]");
  }

  function updateCartCount() {
    const cart = getCart();

    const totalVariations = cart.length;

    if (cartCountElement) {
      cartCountElement.textContent = totalVariations;
    }
  }

  function getSelectedVariant(name) {
    const selected = document.querySelector(
      'input[name="' + name + '"]:checked',
    );

    return selected ? selected.value : "";
  }

  if (addToCartButton) {
    addToCartButton.addEventListener("click", function () {
      if (maxStock <= 0) {
        alert("Maaf, stok produk sedang habis.");
        return;
      }

      const selectedColor = getSelectedVariant("warna");
      const selectedSize = getSelectedVariant("ukuran");

      const availableColors = product.variants?.colors || [];
      const availableSizes = product.variants?.sizes || [];

      if (availableColors.length > 0 && !selectedColor) {
        alert("Silakan pilih warna produk terlebih dahulu.");
        return;
      }

      if (availableSizes.length > 0 && !selectedSize) {
        alert("Silakan pilih ukuran produk terlebih dahulu.");
        return;
      }

      if (quantity < 1 || quantity > maxStock) {
        alert("Jumlah pesanan melebihi stok yang tersedia.");
        return;
      }

      const cart = getCart();

      const existingItem = cart.find(function (item) {
        return (
          Number(item.productId) === Number(product.id) &&
          item.color === selectedColor &&
          item.size === selectedSize
        );
      });

      if (existingItem) {
        if (existingItem.quantity + quantity > maxStock) {
          alert("Jumlah produk di keranjang melebihi stok tersedia.");
          return;
        }

        existingItem.quantity += quantity;
      } else {
        cart.push({
          productId: product.id,
          name: product.name,
          price: Number(product.price),
          image: product.images?.[0] || "",
          color: selectedColor,
          size: selectedSize,
          quantity: quantity,
          stock: maxStock,
        });
      }

      localStorage.setItem("cart", JSON.stringify(cart));
      updateCartCount();

      alert("Produk berhasil ditambahkan ke keranjang!");
    });
  }

  const buyNowButton = Array.from(document.querySelectorAll("button")).find(
    function (button) {
      return button.textContent.trim() === "Beli Sekarang";
    },
  );

  if (buyNowButton) {
    buyNowButton.addEventListener("click", function () {
      if (maxStock <= 0) {
        alert("Maaf, stok produk sedang habis.");
        return;
      }

      const selectedColor = getSelectedVariant("warna");
      const selectedSize = getSelectedVariant("ukuran");

      const availableColors = product.variants?.colors || [];
      const availableSizes = product.variants?.sizes || [];

      if (availableColors.length > 0 && !selectedColor) {
        alert("Silakan pilih warna produk terlebih dahulu.");
        return;
      }

      if (availableSizes.length > 0 && !selectedSize) {
        alert("Silakan pilih ukuran produk terlebih dahulu.");
        return;
      }

      if (quantity < 1 || quantity > maxStock) {
        alert("Jumlah pesanan melebihi stok yang tersedia.");
        return;
      }

      const buyNowItem = {
        productId: product.id,
        name: product.name,
        price: Number(product.price),
        image: product.images?.[0] || "",
        color: selectedColor,
        size: selectedSize,
        quantity: quantity,
        stock: maxStock,
      };

      localStorage.setItem("buyNowItem", JSON.stringify(buyNowItem));

      alert("Produk berhasil disiapkan untuk pembelian!");
    });
  }

  updateCartCount();
});
