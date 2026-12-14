document.addEventListener("DOMContentLoaded", function () {
  const productForm = document.getElementById("productForm");
  const productImages = document.getElementById("productImages");
  const productImagePreview = document.getElementById("productImagePreview");
  const productTableBody = document.getElementById("productTableBody");
  const submitProductButton = document.getElementById("submitProductButton");
  const selectImageFolderButton = document.getElementById(
    "selectImageFolderButton",
  );
  const selectedFolderName = document.getElementById("selectedFolderName");
  const resetProductButton = document.getElementById("resetProductButton");
  const productStockInput = document.getElementById("productStock");
  const variantStockInput = document.getElementById("variantStock");
  const cartCount = document.getElementById("cartCount");

  if (!productForm) return;

  let products = [];
  let editProductId = null;
  let existingProductImages = [];
  let imageFolderHandle = null;
  let previewUrls = [];

  const savedImageUrls = new Map();

  try {
    const storedProducts = JSON.parse(localStorage.getItem("products") || "[]");
    products = Array.isArray(storedProducts) ? storedProducts : [];
  } catch (error) {
    console.error("Gagal membaca localStorage:", error);
    products = [];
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

  function getInputValue(id) {
    const element = document.getElementById(id);

    if (!element) {
      throw new Error(`Elemen dengan ID "${id}" tidak ditemukan.`);
    }

    return element.value.trim();
  }

  function getNumberValue(id) {
    const value = getInputValue(id);
    return value === "" ? 0 : Number(value);
  }

  function getCommaSeparatedValues(id) {
    return getInputValue(id)
      .split(",")
      .map(function (item) {
        return item.trim();
      })
      .filter(Boolean);
  }

  function saveProductsToStorage(data) {
    try {
      localStorage.setItem("products", JSON.stringify(data));
    } catch (error) {
      throw new Error("Gagal menyimpan data ke localStorage: " + error.message);
    }
  }

  function clearPreviewUrls() {
    previewUrls.forEach(function (url) {
      URL.revokeObjectURL(url);
    });

    previewUrls = [];
  }

  function clearSavedImageUrls() {
    savedImageUrls.forEach(function (url) {
      URL.revokeObjectURL(url);
    });

    savedImageUrls.clear();
  }

  function createImageElement(src, alt) {
    const image = document.createElement("img");

    image.src = src;
    image.alt = alt || "Foto produk";
    image.className = "h-24 w-24 rounded border object-cover";

    return image;
  }

  async function requestFolderPermission(handle) {
    const options = { mode: "readwrite" };

    if ((await handle.queryPermission(options)) === "granted") {
      return true;
    }

    return (await handle.requestPermission(options)) === "granted";
  }

  async function selectProductImageFolder() {
    if (!window.showDirectoryPicker) {
      alert("Gunakan Chrome atau Edge melalui localhost atau HTTPS.");
      return;
    }

    try {
      const selectedHandle = await window.showDirectoryPicker({
        mode: "readwrite",
      });

      const permissionGranted = await requestFolderPermission(selectedHandle);

      if (!permissionGranted) {
        alert("Izin akses folder belum diberikan.");
        return;
      }

      imageFolderHandle = selectedHandle;

      if (selectedFolderName) {
        selectedFolderName.textContent =
          "Folder dipilih: " + imageFolderHandle.name;
      }

      await loadSavedProductImages();

      showProducts();
      renderEditImagePreview();

      alert("Folder berhasil dipilih!");
    } catch (error) {
      if (error.name !== "AbortError") {
        console.error("Gagal memilih folder:", error);
        alert(error.message || "Gagal memilih folder.");
      }
    }
  }

  async function loadSavedProductImages() {
    if (!imageFolderHandle) return;

    clearSavedImageUrls();

    for (const product of products) {
      const imageNames = Array.isArray(product.images) ? product.images : [];

      for (const imageName of imageNames) {
        try {
          const fileHandle = await imageFolderHandle.getFileHandle(imageName);
          const file = await fileHandle.getFile();

          savedImageUrls.set(imageName, URL.createObjectURL(file));
        } catch (error) {
          console.warn("Foto tidak ditemukan:", imageName);
        }
      }
    }
  }

  async function saveProductImages(files) {
    if (!imageFolderHandle) {
      throw new Error("Pilih folder tujuan foto terlebih dahulu.");
    }

    const permissionGranted = await requestFolderPermission(imageFolderHandle);

    if (!permissionGranted) {
      throw new Error("Izin akses folder tidak diberikan.");
    }

    const savedFileNames = [];

    for (const file of files) {
      if (!file.type.startsWith("image/")) {
        throw new Error(file.name + " bukan file gambar.");
      }

      const extension = file.name.includes(".")
        ? file.name
            .split(".")
            .pop()
            .toLowerCase()
            .replace(/[^a-z0-9]/g, "")
        : "jpg";

      const fileName = `produk-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${extension || "jpg"}`;

      const fileHandle = await imageFolderHandle.getFileHandle(fileName, {
        create: true,
      });

      const writable = await fileHandle.createWritable();

      try {
        await writable.write(file);
      } finally {
        await writable.close();
      }

      savedFileNames.push(fileName);
      savedImageUrls.set(fileName, URL.createObjectURL(file));
    }

    return savedFileNames;
  }

  function renderNewImagePreview(files) {
    productImagePreview.innerHTML = "";

    clearPreviewUrls();

    files.forEach(function (file) {
      if (!file.type.startsWith("image/")) return;

      const url = URL.createObjectURL(file);
      previewUrls.push(url);

      productImagePreview.appendChild(createImageElement(url, file.name));
    });
  }

  function renderEditImagePreview() {
    productImagePreview.innerHTML = "";

    clearPreviewUrls();

    existingProductImages.forEach(function (imageName) {
      const imageUrl = savedImageUrls.get(imageName);

      if (imageUrl) {
        productImagePreview.appendChild(
          createImageElement(imageUrl, imageName),
        );
      } else {
        const message = document.createElement("span");

        message.className = "text-xs text-gray-500";
        message.textContent = imageName + " (pilih folder foto untuk melihat)";

        productImagePreview.appendChild(message);
      }
    });
  }

  function showProducts() {
    productTableBody.innerHTML = "";

    products.forEach(function (product, index) {
      const colors = product.variants?.colors || [];
      const sizes = product.variants?.sizes || [];
      const category = product.specification?.category || "-";
      const price = Number(product.price || 0).toLocaleString("id-ID");

      const row = document.createElement("tr");

      row.innerHTML = `
        <td class="border p-3 text-center">
          ${index + 1}
        </td>

        <td class="border p-3 text-center">
          ${escapeHtml(product.name)}
        </td>

        <td class="border p-3 text-center">
          ${escapeHtml(category)}
        </td>

        <td class="border p-3 text-center">
          Rp${price}
        </td>

        <td class="border p-3 text-center">
          ${escapeHtml(colors.join(", "))} / ${escapeHtml(sizes.join(", "))}
        </td>

        <td class="border p-3 text-center">
          ${escapeHtml(product.sold ?? 0)}
        </td>

        <td class="border p-3 text-center">
          ${product.isFlashSale ? "Ya" : "Tidak"}
        </td>

        <td class="border p-3 text-center">
          <div class="flex justify-center gap-2">
            <button
              type="button"
              class="mr-1 rounded border px-2 py-1"
              onclick="editProduct(${Number(product.id)})"
            >
              Edit
            </button>

            <button
              type="button"
              class="rounded border px-2 py-1"
              onclick="deleteProduct(${Number(product.id)})"
            >
              Hapus
            </button>
          </div>
        </td>
      `;

      productTableBody.appendChild(row);
    });
  }

  if (selectImageFolderButton) {
    selectImageFolderButton.addEventListener("click", selectProductImageFolder);
  }

  if (productImages) {
    productImages.addEventListener("change", function () {
      const files = Array.from(productImages.files || []);
      const totalImages = existingProductImages.length + files.length;

      if (totalImages > 5) {
        alert("Maksimal 5 foto untuk satu produk.");

        productImages.value = "";
        renderEditImagePreview();

        return;
      }

      renderNewImagePreview(files);
    });
  }

  if (variantStockInput && productStockInput) {
    variantStockInput.addEventListener("input", function () {
      productStockInput.value = variantStockInput.value;
    });
  }

  if (cartCount) {
    try {
      const cart = JSON.parse(localStorage.getItem("cart") || "[]");
      cartCount.textContent = Array.isArray(cart) ? cart.length : 0;
    } catch (error) {
      cartCount.textContent = "0";
    }
  }

  productForm.addEventListener("submit", async function (event) {
    event.preventDefault();
    event.stopPropagation();

    const isEditing = editProductId !== null;
    const currentEditId = editProductId;

    if (submitProductButton) {
      submitProductButton.disabled = true;
      submitProductButton.textContent = "Menyimpan...";
    }

    try {
      const newFiles = Array.from(productImages.files || []);
      const totalImageCount = existingProductImages.length + newFiles.length;

      if (totalImageCount > 5) {
        throw new Error("Maksimal 5 foto untuk satu produk.");
      }

      if (totalImageCount === 0) {
        throw new Error("Silakan pilih minimal 1 foto produk.");
      }

      if (newFiles.length > 0 && !imageFolderHandle) {
        throw new Error("Pilih folder proyek terlebih dahulu.");
      }

      const colors = getCommaSeparatedValues("variantColor");
      const sizes = getCommaSeparatedValues("variantSize");

      if (colors.length === 0) {
        throw new Error("Warna produk harus diisi.");
      }

      if (sizes.length === 0) {
        throw new Error("Ukuran produk harus diisi.");
      }

      const product = {
        id: currentEditId || Date.now(),

        name: getInputValue("productName"),
        rating: getNumberValue("productRating"),
        reviewCount: getNumberValue("productReviewCount"),
        sold: getNumberValue("productSold"),
        price: getNumberValue("productPrice"),
        originalPrice: getNumberValue("productOriginalPrice"),

        store: {
          name: getInputValue("storeName"),
          status: getInputValue("storeStatus"),
          rating: getNumberValue("storeRating"),
          productCount: getNumberValue("storeProductCount"),
          joined: getInputValue("storeJoined"),
          followers: getNumberValue("storeFollowers"),
          chatResponse: getNumberValue("storeChatResponse"),
          chatTime: getInputValue("storeChatTime"),
        },

        specification: {
          category: getInputValue("productCategory"),
          brand: getInputValue("productBrand"),
          pattern: getInputValue("productPattern"),
          origin: getInputValue("productOrigin"),
          material: getInputValue("productMaterial"),
          shippedFrom: getInputValue("productShippedFrom"),
          description: getInputValue("productDescription"),
        },

        variants: {
          colors: colors,
          sizes: sizes,
        },

        stock: getNumberValue("variantStock"),
        images: [],
        isFlashSale: document.getElementById("productFlashSale").checked,
        status: getInputValue("productStatus"),
      };

      const newlySavedImages =
        newFiles.length > 0 ? await saveProductImages(newFiles) : [];

      product.images = [...existingProductImages, ...newlySavedImages];

      const updatedProducts = [...products];

      if (isEditing) {
        const productIndex = updatedProducts.findIndex(function (item) {
          return item.id === currentEditId;
        });

        if (productIndex === -1) {
          throw new Error("Produk yang ingin diperbarui tidak ditemukan.");
        }

        updatedProducts[productIndex] = product;
      } else {
        updatedProducts.push(product);
      }

      saveProductsToStorage(updatedProducts);

      products = updatedProducts;

      showProducts();
      resetForm();

      alert(
        isEditing
          ? "Produk berhasil diperbarui!"
          : "Produk berhasil ditambahkan!",
      );
    } catch (error) {
      console.error("Gagal menyimpan produk:", error);
      alert(error.message || "Terjadi kesalahan saat menyimpan produk.");
    } finally {
      if (submitProductButton) {
        submitProductButton.disabled = false;
        submitProductButton.textContent =
          editProductId === null ? "Simpan Produk" : "Simpan Perubahan";
      }
    }
  });

  function editProduct(id) {
    const product = products.find(function (item) {
      return item.id === id;
    });

    if (!product) return;

    editProductId = id;

    document.getElementById("productName").value = product.name || "";
    document.getElementById("productRating").value = product.rating ?? "";
    document.getElementById("productReviewCount").value =
      product.reviewCount ?? "";
    document.getElementById("productSold").value = product.sold ?? 0;
    document.getElementById("productPrice").value = product.price ?? "";
    document.getElementById("productOriginalPrice").value =
      product.originalPrice ?? "";

    document.getElementById("storeName").value = product.store?.name || "";
    document.getElementById("storeStatus").value = product.store?.status || "";
    document.getElementById("storeRating").value = product.store?.rating ?? "";
    document.getElementById("storeProductCount").value =
      product.store?.productCount ?? "";
    document.getElementById("storeJoined").value = product.store?.joined || "";
    document.getElementById("storeFollowers").value =
      product.store?.followers ?? "";
    document.getElementById("storeChatResponse").value =
      product.store?.chatResponse ?? "";
    document.getElementById("storeChatTime").value =
      product.store?.chatTime || "";

    document.getElementById("productCategory").value =
      product.specification?.category || "";
    document.getElementById("productBrand").value =
      product.specification?.brand || "";
    document.getElementById("productPattern").value =
      product.specification?.pattern || "";
    document.getElementById("productOrigin").value =
      product.specification?.origin || "";
    document.getElementById("productMaterial").value =
      product.specification?.material || "";
    document.getElementById("productShippedFrom").value =
      product.specification?.shippedFrom || "";
    document.getElementById("productDescription").value =
      product.specification?.description || "";

    document.getElementById("variantColor").value = (
      product.variants?.colors || []
    ).join(", ");

    document.getElementById("variantSize").value = (
      product.variants?.sizes || []
    ).join(", ");

    document.getElementById("variantStock").value = product.stock ?? 0;

    if (productStockInput) {
      productStockInput.value = product.stock ?? 0;
    }

    document.getElementById("productFlashSale").checked = Boolean(
      product.isFlashSale,
    );
    document.getElementById("productStatus").value = product.status || "active";

    existingProductImages = Array.isArray(product.images)
      ? [...product.images]
      : [];

    productImages.value = "";

    renderEditImagePreview();

    if (submitProductButton) {
      submitProductButton.textContent = "Simpan Perubahan";
    }

    productForm.scrollIntoView({
      behavior: "smooth",
    });
  }

  function deleteProduct(id) {
    if (!confirm("Yakin ingin menghapus produk ini?")) {
      return;
    }

    products = products.filter(function (product) {
      return product.id !== id;
    });

    saveProductsToStorage(products);
    showProducts();

    if (editProductId === id) {
      resetForm();
    }

    alert("Produk berhasil dihapus!");
  }

  function resetForm() {
    productForm.reset();

    if (productImagePreview) {
      productImagePreview.innerHTML = "";
    }

    clearPreviewUrls();

    existingProductImages = [];
    editProductId = null;

    if (productStockInput) {
      productStockInput.value = "";
    }

    if (submitProductButton) {
      submitProductButton.textContent = "Simpan Produk";
    }
  }

  if (resetProductButton) {
    resetProductButton.addEventListener("click", resetForm);
  }

  window.editProduct = editProduct;
  window.deleteProduct = deleteProduct;

  showProducts();
});
