/* ---------- Config ---------- */
const IMAGE_MAX_WIDTH = 200;
const IMAGE_QUALITY = 0.8;

/* ---------- Data ---------- */
let products = [];
const API_URL = "https://fakestoreapi.com/products";

/* ---------- DOM Refs ---------- */
const refs = {
  productGrid: document.getElementById("product-grid"),
  viewList: document.getElementById("view-list"),
  viewAdd: document.getElementById("view-add"),
  viewEdit: document.getElementById("view-edit"),
  btnAddView: document.getElementById("btn-add-view"),
  formAdd: document.getElementById("form-add"),
  formEdit: document.getElementById("form-edit"),
  cancelAdd: document.getElementById("cancel-add"),
  cancelEdit: document.getElementById("cancel-edit"),
  headerEl: document.getElementById("main-header"),
  previewAdd: document.getElementById("preview-add"),
  previewEdit: document.getElementById("preview-edit"),
  previewAddContainer: document.getElementById("preview-add-container"),
  previewEditContainer: document.getElementById("preview-edit-container"),
  currentPhoto: document.getElementById("current-photo"),
};

/* ---------- Utilities ---------- */
const escapeHtml = (text) => {
  if (!text && text !== 0) return "";
  const div = document.createElement("div");
  div.textContent = String(text);
  return div.innerHTML;
};

const placeholderImg = () =>
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><rect fill="#eef6fb" width="100%" height="100%"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="#9ecfe9" font-family="Inter, Arial" font-size="14">No Image</text></svg>'
  );

const compressImage = (
  file,
  maxWidth = IMAGE_MAX_WIDTH,
  quality = IMAGE_QUALITY
) =>
  new Promise((resolve, reject) => {
    if (!file) return resolve(null);

    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const ratio = Math.min(1, maxWidth / img.width);
        canvas.width = img.width * ratio;
        canvas.height = img.height * ratio;

        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

        canvas.toBlob(
          (blob) => {
            if (blob) {
              const url = URL.createObjectURL(blob);
              resolve(url);
            } else {
              resolve(null);
            }
          },
          "image/jpeg",
          quality
        );
      };
      img.onerror = reject;
      img.src = e.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

/* ---------- View Handling ---------- */
const showView = (which) => {
  refs.viewList.classList.remove("active");
  refs.viewAdd.classList.remove("active");
  refs.viewEdit.classList.remove("active");

  if (which === "list") {
    refs.headerEl.style.display = "flex";
    refs.viewList.classList.add("active");
  } else if (which === "add") {
    refs.headerEl.style.display = "none";
    refs.viewAdd.classList.add("active");
  } else if (which === "edit") {
    refs.headerEl.style.display = "none";
    refs.viewEdit.classList.add("active");
  }
};

/* ---------- Render ---------- */
const renderCard = (p, idx) => {
  const card = document.createElement("div");
  card.className = "card";
  const imgSrc = p.img || placeholderImg();

  card.innerHTML = `
    <div class="card-head">
      <img src="${escapeHtml(
        imgSrc
      )}" class="product-icon" alt="Product Image" onerror="this.src='${placeholderImg()}'">
      <h3>${escapeHtml(p.name)}</h3>
    </div>
    <div class="card-body">
      <div class="card-info">
        <p><strong>Category:</strong> ${escapeHtml(p.category)}</p>
        <p><strong>Price:</strong> ${Number(p.price).toLocaleString("en-US", {
          minimumFractionDigits: 0,
          maximumFractionDigits: 2,
        })}</p>
        <div class="desc-line">
          <span class="label">Desc:</span>
          <span class="value">${escapeHtml(p.desc)}</span>
        </div>
      </div>
      <hr class="sep">
      <div class="actions">
        <button class="icon-btn btn-edit" data-idx="${idx}" title="Edit Product">
          <i class="ri-pencil-fill"></i>
        </button>
        <button class="icon-btn btn-delete" data-idx="${idx}" title="Delete Product">
          <i class="ri-delete-bin-fill"></i>
        </button>
      </div>
    </div>
  `;

  // Event listeners
  card
    .querySelector(".btn-edit")
    .addEventListener("click", () => editProduct(idx));
  card
    .querySelector(".btn-delete")
    .addEventListener("click", () => deleteProduct(idx));

  return card;
};

/* ---------- API Functions ---------- */
async function fetchProducts() {
  try {
    refs.productGrid.innerHTML =
      '<div class="loading">Loading products...</div>';

    const response = await fetch(API_URL);
    if (!response.ok) throw new Error("Failed to fetch products");

    const data = await response.json();

    products = data.map((item) => ({
      id: item.id,
      name: item.title,
      category: item.category,
      price: item.price,
      desc: item.description,
      img: item.image,
    }));

    renderProducts();
  } catch (error) {
    console.error("Error fetching products:", error);
    refs.productGrid.innerHTML =
      '<div class="loading" style="color: #ef4444;">Failed to load products. Please try again later.</div>';
  }
}

const renderProducts = () => {
  refs.productGrid.innerHTML = "";

  if (!products.length) {
    refs.productGrid.innerHTML =
      '<p style="color:var(--muted); text-align: center; padding: 40px;">No products yet. Click "+ Add Product" to create one.</p>';
    return;
  }

  products.forEach((p, idx) => {
    refs.productGrid.appendChild(renderCard(p, idx));
  });
};

async function addProduct(productData) {
  try {
    const response = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: productData.name,
        price: productData.price,
        description: productData.desc,
        image: productData.img || "https://via.placeholder.com/150",
        category: productData.category,
      }),
    });

    if (!response.ok) throw new Error("Failed to add product");

    const newProduct = await response.json();

    // Add to local array
    products.push({
      id: newProduct.id,
      name: productData.name,
      category: productData.category,
      price: productData.price,
      desc: productData.desc,
      img: productData.img || "https://via.placeholder.com/150",
    });

    renderProducts();
    return true;
  } catch (error) {
    console.error("Error adding product:", error);
    alert("Failed to add product. Please try again.");
    return false;
  }
}

async function updateProduct(index, productData) {
  try {
    const product = products[index];

    const response = await fetch(`${API_URL}/${product.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: productData.name,
        price: productData.price,
        description: productData.desc,
        image: productData.img,
        category: productData.category,
      }),
    });

    if (!response.ok) throw new Error("Failed to update product");

    // Update local array
    products[index] = {
      ...products[index],
      name: productData.name,
      category: productData.category,
      price: productData.price,
      desc: productData.desc,
      img: productData.img,
    };

    renderProducts();
    return true;
  } catch (error) {
    console.error("Error updating product:", error);
    alert("Failed to update product. Please try again.");
    return false;
  }
}

async function deleteProduct(index) {
  if (!Number.isInteger(index) || index < 0 || index >= products.length) return;

  const product = products[index];
  const confirmDelete = confirm(
    `Are you sure you want to delete "${product.name}"?`
  );

  if (!confirmDelete) return;

  try {
    const response = await fetch(`${API_URL}/${product.id}`, {
      method: "DELETE",
    });

    if (!response.ok) throw new Error("Failed to delete product");

    // Remove from local array
    products.splice(index, 1);
    renderProducts();
  } catch (error) {
    console.error("Error deleting product:", error);
    alert("Failed to delete product. Please try again.");
  }
}

function editProduct(index) {
  if (!Number.isInteger(index) || index < 0 || index >= products.length) return;

  const product = products[index];

  // Fill form with product data
  refs.formEdit.elements.index.value = index;
  refs.formEdit.elements.name.value = product.name;
  refs.formEdit.elements.category.value = product.category;
  refs.formEdit.elements.price.value = product.price;
  refs.formEdit.elements.desc.value = product.desc;
  refs.formEdit.elements.imgFile.value = "";

  // Show current photo
  refs.currentPhoto.src = product.img || placeholderImg();
  refs.currentPhoto.onerror = () => {
    refs.currentPhoto.src = placeholderImg();
  };

  // Hide preview
  refs.previewEditContainer.style.display = "none";

  showView("edit");
  window.scrollTo(0, 0);
}

/* ---------- Form Handlers ---------- */
refs.formAdd.addEventListener("submit", async (e) => {
  e.preventDefault();

  const formData = new FormData(refs.formAdd);
  const file = formData.get("imgFile");

  let imageUrl = null;
  if (file && file.size > 0) {
    try {
      imageUrl = await compressImage(file);
    } catch (error) {
      console.warn("Image compression failed:", error);
    }
  }

  const productData = {
    name: formData.get("name").trim(),
    category: formData.get("category").trim(),
    price: parseFloat(formData.get("price")),
    desc: formData.get("desc").trim(),
    img: imageUrl,
  };

  const success = await addProduct(productData);

  if (success) {
    refs.formAdd.reset();
    refs.previewAddContainer.style.display = "none";
    showView("list");
  }
});

refs.formEdit.addEventListener("submit", async (e) => {
  e.preventDefault();

  const formData = new FormData(refs.formEdit);
  const index = parseInt(formData.get("index"));
  const file = formData.get("imgFile");

  let imageUrl = products[index].img;
  if (file && file.size > 0) {
    try {
      imageUrl = await compressImage(file);
    } catch (error) {
      console.warn("Image compression failed:", error);
    }
  }

  const productData = {
    name: formData.get("name").trim(),
    category: formData.get("category").trim(),
    price: parseFloat(formData.get("price")),
    desc: formData.get("desc").trim(),
    img: imageUrl,
  };

  const success = await updateProduct(index, productData);

  if (success) {
    refs.formEdit.reset();
    refs.previewEditContainer.style.display = "none";
    showView("list");
  }
});

/* ---------- Image Preview ---------- */
refs.formAdd.elements.imgFile.addEventListener("change", async (e) => {
  const file = e.target.files[0];
  if (file) {
    try {
      const url = await compressImage(file);
      if (url) {
        refs.previewAdd.src = url;
        refs.previewAddContainer.style.display = "grid";
      }
    } catch (error) {
      console.warn("Preview failed:", error);
    }
  } else {
    refs.previewAddContainer.style.display = "none";
  }
});

refs.formEdit.elements.imgFile.addEventListener("change", async (e) => {
  const file = e.target.files[0];
  if (file) {
    try {
      const url = await compressImage(file);
      if (url) {
        refs.previewEdit.src = url;
        refs.previewEditContainer.style.display = "grid";
      }
    } catch (error) {
      console.warn("Preview failed:", error);
    }
  } else {
    refs.previewEditContainer.style.display = "none";
  }
});

/* ---------- Button Handlers ---------- */
refs.btnAddView.addEventListener("click", () => {
  refs.formAdd.reset();
  refs.previewAddContainer.style.display = "none";
  showView("add");
  window.scrollTo(0, 0);
});

refs.cancelAdd.addEventListener("click", () => {
  refs.formAdd.reset();
  refs.previewAddContainer.style.display = "none";
  showView("list");
});

refs.cancelEdit.addEventListener("click", () => {
  refs.formEdit.reset();
  refs.previewEditContainer.style.display = "none";
  showView("list");
});

/* ---------- Sidebar Navigation ---------- */
document.querySelectorAll(".sidebar-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelector(".sidebar-btn.active")?.classList.remove("active");
    btn.classList.add("active");
  });
});

/* ---------- Initialize ---------- */
fetchProducts();
showView("list");
