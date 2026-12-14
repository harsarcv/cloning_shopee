const productForm = document.getElementById("productForm");
const productImages = document.getElementById("productImages");
const productImagePreview = document.getElementById("productImagePreview");
const productTableBody = document.getElementById("productTableBody");
const submitProductButton = document.getElementById("submitProductButton");
const selectImageFolderButton = document.getElementById(
  "selectImageFolderButton",
);

const selectedFolderName = document.getElementById("selectedFolderName");

let imageFolderHandle = null;

let products = JSON.parse(localStorage.getItem("products")) || [];
let editProductId = null;
let existingProductImages = [];

if (selectImageFolderButton) {
  selectImageFolderButton.addEventListener("click", async function () {
    if (!window.showDirectoryPicker) {
      alert("Browser tidak mendukung fitur pemilihan folder.");
      return;
    }

    try {
      imageFolderHandle = await window.showDirectoryPicker({
        mode: "readwrite",
      });

      selectedFolderName.innerHTML = `
        <span class=" font-medium">
          ${imageFolderHandle.name}
        </span>
      `;
    } catch (error) {
      console.error("Error memilih folder:", error);

      if (error.name !== "AbortError") {
        alert("Gagal memilih folder proyek.");
      }
    }
  });
}

//

async function getProductImageFolder() {
  if (!imageFolderHandle) {
    alert("Pilih folder proyek terlebih dahulu!");
    return null;
  }

  const assetsFolder = await imageFolderHandle.getDirectoryHandle("assets", {
    create: true,
  });

  const productFolder = await assetsFolder.getDirectoryHandle("produk", {
    create: true,
  });

  return productFolder;
}

//

async function saveProductImages(files) {
  const productFolder = await getProductImageFolder();

  if (!productFolder) {
    return [];
  }

  const savedImages = [];

  for (const file of files) {
    const fileExtension = file.name.split(".").pop();

    const fileName = `produk-${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 7)}.${fileExtension}`;

    const fileHandle = await productFolder.getFileHandle(fileName, {
      create: true,
    });

    const writable = await fileHandle.createWritable();

    await writable.write(file);

    await writable.close();

    savedImages.push(`assets/produk/${fileName}`);
  }

  return savedImages;
}

//

const cartCount = document.getElementById("cartCount");

if (cartCount) {
  const cart = JSON.parse(localStorage.getItem("cart")) || [];

  cartCount.textContent = cart.length;
}

let previewUrls = [];

if (productImages && productImagePreview) {
  productImages.addEventListener("change", function () {
    productImagePreview.innerHTML = "";

    previewUrls.forEach(function (url) {
      URL.revokeObjectURL(url);
    });

    previewUrls = [];

    const files = Array.from(productImages.files);

    if (files.length > 5) {
      alert("Maksimal upload 5 gambar!");
      productImages.value = "";
      return;
    }

    files.forEach(function (file) {
      if (!file.type.startsWith("image/")) {
        alert("File harus berupa gambar!");
        return;
      }

      const imageUrl = URL.createObjectURL(file);

      previewUrls.push(imageUrl);

      const img = document.createElement("img");

      img.src = imageUrl;
      img.alt = "Preview produk";
      img.className = "w-24 h-24 object-cover rounded border";

      productImagePreview.appendChild(img);
    });
  });
}

//

if (productForm) {
  productForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const newFiles = Array.from(productImages.files);

    let savedImages = existingProductImages;

    if (newFiles.length > 0) {
      if (!imageFolderHandle) {
        alert("Pilih folder proyek terlebih dahulu!");
        return;
      }

      if (newFiles.length > 5) {
        alert("Maksimal upload 5 gambar!");
        return;
      }

      try {
        savedImages = await saveProductImages(newFiles);
      } catch (error) {
        console.error("Gagal menyimpan gambar:", error);
        alert("Gagal menyimpan gambar produk!");
        return;
      }
    }

    if (savedImages.length === 0) {
      alert("Silakan pilih minimal 1 gambar produk!");
      return;
    }

    const product = {
      id: editProductId || Date.now(),
      name: document.getElementById("productName").value,
      category: document.getElementById("productCategory").value,
      price: Number(document.getElementById("productPrice").value),
      originalPrice:
        Number(document.getElementById("productOriginalPrice").value) || 0,
      sold: Number(document.getElementById("productSold").value) || 0,
      description: document.getElementById("productDescription").value,
      images: savedImages,
      variants: [
        {
          color: document.querySelector(".variant-color").value,
          size: document.querySelector(".variant-size").value,
          stock: Number(document.querySelector(".variant-stock").value),
        },
      ],
    };

    if (editProductId === null) {
      products.push(product);
      alert("Produk berhasil ditambahkan!");
    } else {
      const index = products.findIndex(function (item) {
        return item.id === editProductId;
      });

      if (index !== -1) {
        products[index] = product;
      }

      alert("Produk berhasil diperbarui!");
    }

    localStorage.setItem("products", JSON.stringify(products));

    showProducts();
    resetForm();
  });
}

//

function showProducts() {
  if (!productTableBody) {
    return;
  }
  productTableBody.innerHTML = "";

  products.forEach(function (product, index) {
    const row = document.createElement("tr");

    row.innerHTML = `
      <td class="p-3 text-center border">${index + 1}</td>

      <td class="p-3 border">
        <img
          src="${product.images[0]}"
          alt="${product.name}"
          class="w-16 h-16 object-cover rounded border mx-auto"
        >
      </td>

      <td class="p-3 text-center border">${product.name}</td>
      <td class="p-3 text-center border">${product.category}</td>

      <td class="p-3 text-center border">
        Rp${product.price.toLocaleString("id-ID")}
      </td>

      <td class="p-3 text-center border">
        ${product.variants[0].color} / ${product.variants[0].size}
      </td>

      <td class="p-3 text-center border">${product.sold}</td>

      <td class="p-3 text-center border">
        <button
          class="border rounded px-2 py-1 mr-1"
          onclick="editProduct(${product.id})"
        >
          Edit
        </button>

        <button
          class="border rounded px-2 py-1"
          onclick="deleteProduct(${product.id})"
        >
          Hapus
        </button>
      </td>
    `;

    productTableBody.appendChild(row);
  });
}

//

function deleteProduct(id) {
  const confirmDelete = confirm("Yakin ingin menghapus produk ini?");

  if (confirmDelete) {
    products = products.filter(function (product) {
      return product.id !== id;
    });

    localStorage.setItem("products", JSON.stringify(products));

    showProducts();

    if (editProductId === id) {
      resetForm();
    }

    alert("Produk berhasil dihapus!");
  }
}

//

function editProduct(id) {
  const product = products.find(function (item) {
    return item.id === id;
  });

  if (!product) {
    return;
  }

  editProductId = id;

  document.getElementById("productName").value = product.name;
  document.getElementById("productCategory").value = product.category;
  document.getElementById("productPrice").value = product.price;
  document.getElementById("productOriginalPrice").value = product.originalPrice;
  document.getElementById("productSold").value = product.sold;

  document.getElementById("productDescription").value = product.description;

  document.querySelector(".variant-color").value = product.variants[0].color;

  document.querySelector(".variant-size").value = product.variants[0].size;

  document.querySelector(".variant-stock").value = product.variants[0].stock;

  existingProductImages = product.images || [];

  productImages.value = "";
  productImagePreview.innerHTML = "";

  existingProductImages.forEach(function (imagePath) {
    const img = document.createElement("img");

    img.src = imagePath;
    img.alt = product.name;
    img.className = "w-24 h-24 object-cover rounded border";

    productImagePreview.appendChild(img);
  });

  submitProductButton.textContent = "Simpan Perubahan";

  productForm.scrollIntoView({
    behavior: "smooth",
  });
}

//

function resetForm() {
  productForm.reset();

  productImagePreview.innerHTML = "";

  existingProductImages = [];

  editProductId = null;

  submitProductButton.textContent = "Simpan Produk";
}

if (productTableBody) {
  showProducts();
}
//
