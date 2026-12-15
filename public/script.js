const CART_KEY = "peermart_cart";
const SESSION_KEY = "peermart_current_user";

const DEFAULT_SELLER = {
  name: "Avnish Singh",
  phone: "8624075235",
  address: "Gomti nagar",
  email: "avnishavs826@gmail.com",
  collegeId: "28014"
};

let productsCache = [];

function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key) ?? sessionStorage.getItem(key);
    const value = JSON.parse(raw);
    return value ?? fallback;
  } catch {
    return fallback;
  }
}

function getCart() {
  return readJSON(CART_KEY, []);
}

function saveCart(items) {
  localStorage.setItem(CART_KEY, JSON.stringify(items));
}

function getUser() {
  return readJSON(SESSION_KEY, null);
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[char]));
}

function toast(message) {
  const el = document.getElementById("toast");
  if (!el) return;

  el.textContent = message;
  el.classList.add("show");

  clearTimeout(window.peerToastTimer);
  window.peerToastTimer = setTimeout(() => {
    el.classList.remove("show");
  }, 2600);
}

function updateNav() {
  const user = getUser();

  const count = document.getElementById("count");
  if (count) count.textContent = getCart().length;

  const login = document.getElementById("loginLink");
  if (login) login.hidden = !!user;

  const listings = document.getElementById("myListingsLink");
  if (listings) listings.hidden = !user;

  const profile = document.getElementById("profileBtn");
  if (profile) {
    profile.hidden = !user;
    profile.textContent = "My Profile";
  }
}

async function fetchProductsFromServer() {
  try {
    const res = await fetch("/api/products", { cache: "no-store" });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !Array.isArray(data.products)) {
      toast(data.error || "Could not load listings from database.");
      return productsCache;
    }
    productsCache = data.products;
    return productsCache;
  } catch {
    toast("Network error while loading listings.");
    return productsCache;
  }
}

async function setProductStatusOnServer(productId, nextStatus) {
  const res = await fetch(`/api/products/${encodeURIComponent(productId)}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status: nextStatus })
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || "Failed to update listing status.");
  }
}

function isListingUnavailable(item) {
  return item.status === "sold" || item.status === "exchanged";
}

// Marketplace page
if (document.getElementById("products")) {
  let activeCategory = "All";
  let activeProductId = null;

  const productsRoot = document.getElementById("products");
  const searchInput = document.getElementById("search");
  const modal = document.getElementById("modal");
  const modalBody = document.getElementById("modalBody");
  const modalTitle = document.getElementById("modalTitle");

  function renderProducts() {
    const query = (searchInput?.value || "").trim().toLowerCase();
    const currentUser = getUser();
    const loggedInEmail = String(currentUser?.email || "").toLowerCase();

    const visible = productsCache.filter((item) => {
      const sellerEmail = String(
        item.ownerEmail || item.owner?.email || ""
      ).toLowerCase();

      const isOwnListing = loggedInEmail !== "" && sellerEmail === loggedInEmail;

      return (
        !isOwnListing &&
        !isListingUnavailable(item) &&
        (activeCategory === "All" || item.c === activeCategory) &&
        (
          String(item.t || "").toLowerCase().includes(query) ||
          String(item.c || "").toLowerCase().includes(query)
        )
      );
    });

    productsRoot.innerHTML = visible.length
      ? visible.map((item) => `
          <article class="card">
            <div class="pic" style="background:${escapeHTML(item.b || "#fff0d8")}">
              ${escapeHTML(item.e || "📦")}
            </div>

            <div class="cardbody">
              <div class="meta">
                <label>${escapeHTML(item.c)}</label>
                <b>${Number(item.p) ? `₹${Number(item.p)}` : "FREE"}</b>
              </div>

              <h3>${escapeHTML(item.t)}</h3>
              <p>${escapeHTML(item.d || "Student listing")}</p>

              <button class="buy" onclick="openBuyOptions(${Number(item.id)})">
                ${Number(item.p) ? "Buy Now" : "Get Item"}
              </button>
            </div>
          </article>
        `).join("")
      : "<p>No items found.</p>";
  }

  window.openBuyOptions = function(id) {
    const item = productsCache.find((product) => Number(product.id) === Number(id));
    if (!item) return;

    if (isListingUnavailable(item)) {
      toast("This item is no longer available.");
      renderProducts();
      return;
    }

    const user = getUser();
    const sellerEmail = String(item.ownerEmail || item.owner?.email || "").toLowerCase();
    if (user?.email && sellerEmail === String(user.email).toLowerCase()) {
      toast("You cannot buy or exchange your own listing.");
      return;
    }

    activeProductId = item.id;
    modalTitle.textContent = `Choose for ${item.t}`;

    modalBody.innerHTML = `
      <div class="purchase-choice">
        <button class="btn wide" onclick="choosePay()">
          Pay ${Number(item.p) ? `₹${Number(item.p)}` : "₹0 (Free)"}
        </button>

        <button class="outline wide" onclick="showExchangeForm()">
          Exchange
        </button>
      </div>

      <p class="purchase-note">
        Confirming removes the item from active marketplace listings for other students.
      </p>
    `;

    modal.classList.add("show");
  };

  window.choosePay = async function() {
    const item = productsCache.find((product) => Number(product.id) === Number(activeProductId));
    if (!item) return;

    try {
      await setProductStatusOnServer(item.id, "sold");
      item.status = "sold";

      const cart = getCart();
      cart.push({
        ...item,
        cartId: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
        method: "Pay",
        amount: Number(item.p) || 0,
        exchangeItem: ""
      });
      saveCart(cart);

      await fetchProductsFromServer();
      renderProducts();
      updateNav();
      closeModal();

      toast(
        Number(item.p)
          ? `Payment choice for ₹${Number(item.p)} added to cart and listing marked unavailable.`
          : "Free item added to your cart and listing marked unavailable."
      );
    } catch (err) {
      toast(err.message || "Could not complete purchase.");
    }
  };

  window.showExchangeForm = function() {
    modalBody.innerHTML = `
      <form id="exchangeForm" class="exchange-form">
        <label for="exchangeItem">
          Enter the item you want to exchange
        </label>

        <input
          id="exchangeItem"
          name="exchangeItem"
          maxlength="100"
          placeholder="e.g. Chemistry textbook"
          required
        >

        <button class="btn wide" type="submit">
          Confirm Exchange
        </button>

        <p class="purchase-note">
          This marks the item as exchanged and removes it from active listings.
        </p>
      </form>
    `;

    document.getElementById("exchangeForm").addEventListener("submit", async (event) => {
      event.preventDefault();

      const offered = document.getElementById("exchangeItem").value.trim();
      if (!offered) return;

      const item = productsCache.find((product) => Number(product.id) === Number(activeProductId));
      if (!item) return;

      try {
        await setProductStatusOnServer(item.id, "exchanged");
        item.status = "exchanged";

        const cart = getCart();
        cart.push({
          ...item,
          cartId: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
          method: "Exchange",
          amount: 0,
          exchangeItem: offered
        });
        saveCart(cart);

        await fetchProductsFromServer();
        renderProducts();
        updateNav();
        closeModal();

        toast(`${item.t} marked as exchanged. Coordinate the handover with the seller.`);
      } catch (err) {
        toast(err.message || "Could not complete exchange.");
      }
    });
  };

  function closeModal() {
    modal.classList.remove("show");
  }

  window.closeModal = closeModal;

  modal.addEventListener("click", (event) => {
    if (event.target === modal) closeModal();
  });

  document.querySelectorAll(".cats button").forEach((button) => {
    button.addEventListener("click", () => {
      document.querySelectorAll(".cats button").forEach((el) => el.classList.remove("active"));
      button.classList.add("active");
      activeCategory = button.dataset.cat;
      renderProducts();
    });
  });

  searchInput?.addEventListener("input", renderProducts);

  const profileBtn = document.getElementById("profileBtn");
  profileBtn?.addEventListener("click", () => {
    const user = getUser();
    if (!user) {
      window.location.href = "login.html";
      return;
    }

    modalTitle.textContent = "Student Profile";
    modalBody.innerHTML = `
      <p><b>Name:</b> ${escapeHTML(user.name)}</p>
      <p><b>Phone:</b> ${escapeHTML(user.phone || "Not provided")}</p>
      <p><b>Address:</b> ${escapeHTML(user.address || "Not provided")}</p>
      <p><b>Email:</b> ${escapeHTML(user.email)}</p>
      <p><b>College ID:</b> ${escapeHTML(user.collegeId)}</p>

      <button class="outline wide" onclick="logoutUser()">
        Log out
      </button>
    `;

    modal.classList.add("show");
  });

  window.logoutUser = function() {
    localStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(SESSION_KEY);
    window.location.reload();
  };

  document.getElementById("form")?.addEventListener("submit", async (event) => {
    event.preventDefault();

    const user = getUser();
    if (!user) {
      toast("Please log in before publishing a listing.");
      window.location.href = "login.html";
      return;
    }

    const title = document.getElementById("title").value.trim();
    const category = document.getElementById("category").value;
    const price = Number(document.getElementById("price").value) || 0;
    const listingType = document.getElementById("type").value;
    const condition = document.getElementById("condition").value;
    const description = document.getElementById("desc")?.value.trim() || "";

    if (!title || !category) return;

    try {
      const res = await fetch("/api/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          category,
          price,
          listingType,
          condition,
          description,
          owner: user
        })
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast(data.error || "Could not publish listing.");
        return;
      }

      event.target.reset();
      activeCategory = "All";
      document.querySelectorAll(".cats button").forEach((button) => {
        button.classList.toggle("active", button.dataset.cat === "All");
      });

      await fetchProductsFromServer();
      renderProducts();
      toast("Listing published successfully!");
      document.getElementById("market")?.scrollIntoView({ behavior: "smooth" });
    } catch {
      toast("Network error while publishing listing.");
    }
  });

  document.getElementById("ordersBtn")?.addEventListener("click", () => {
    window.location.href = "cart.html";
  });

  (async () => {
    await fetchProductsFromServer();
    renderProducts();
    updateNav();
  })();
}

// Cart page
if (document.getElementById("cartItems")) {
  const cartItemsRoot = document.getElementById("cartItems");

  function renderCart() {
    const cart = getCart();

    const count = document.getElementById("cartCount");
    if (count) count.textContent = cart.length;

    if (!cart.length) {
      cartItemsRoot.innerHTML = `
        <div class="empty-state">
          <h2>Your cart is empty</h2>
          <p>Browse the marketplace and choose Pay or Exchange on an item.</p>
          <a class="btn" href="index.html#market">Explore Marketplace</a>
        </div>
      `;
      const totalEl = document.getElementById("cartTotal");
      if (totalEl) totalEl.textContent = "₹0";
      return;
    }

    cartItemsRoot.innerHTML = cart.map((item) => `
      <article class="cart-item">
        <div class="cart-item-main">
          <div class="cart-emoji">${escapeHTML(item.e || "📦")}</div>

          <div>
            <h3>${escapeHTML(item.t)}</h3>
            <p>${escapeHTML(item.c)} · ${escapeHTML(item.d || "Student listing")}</p>
            <p>
              <b>Selection:</b>
              ${escapeHTML(item.method)}
              ${
                item.method === "Exchange"
                  ? ` — offered: ${escapeHTML(item.exchangeItem)}`
                  : ` — ₹${Number(item.amount) || 0}`
              }
            </p>
          </div>
        </div>

        <div class="seller-contact">
          <b>Seller</b>
          <span>${escapeHTML(item.owner?.name || DEFAULT_SELLER.name)}</span>
          <a href="tel:${escapeHTML(item.owner?.phone || DEFAULT_SELLER.phone)}">
            ${escapeHTML(item.owner?.phone || DEFAULT_SELLER.phone)}
          </a>
        </div>

        <button
          class="remove-btn"
          onclick="removeCartItem('${String(item.cartId).replace(/'/g, "\\'")}')"
        >
          Remove
        </button>
      </article>
    `).join("");

    const total = cart.reduce(
      (sum, item) => sum + (item.method === "Pay" ? Number(item.amount || 0) : 0),
      0
    );
    const totalEl = document.getElementById("cartTotal");
    if (totalEl) totalEl.textContent = `₹${total}`;
  }

  window.removeCartItem = function(cartId) {
    saveCart(getCart().filter((item) => item.cartId !== cartId));
    renderCart();
    updateNav();
  };

  document.getElementById("clearCart")?.addEventListener("click", () => {
    saveCart([]);
    renderCart();
    updateNav();
  });

  renderCart();
  updateNav();
}

// My Listings page
if (document.getElementById("myListings")) {
  const root = document.getElementById("myListings");
  const user = getUser();

  if (!user) {
    root.innerHTML = `
      <div class="empty-state">
        <h2>Please log in</h2>
        <p>Log in to view and manage your listings.</p>
        <a class="btn" href="login.html">Login</a>
      </div>
    `;
  } else {
    window.deleteMyListing = async function(productId) {
      try {
        const res = await fetch(`/api/products/${encodeURIComponent(productId)}`, {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ownerEmail: user.email })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          alert(data.error || "Could not remove listing.");
          return;
        }
        await fetchProductsFromServer();
        renderMyListings();
      } catch {
        alert("Network error while removing listing.");
      }
    };

    function renderMyListings() {
      const own = productsCache.filter((item) =>
        !item.isDefault &&
        String(item.ownerEmail || item.owner?.email || "").toLowerCase() ===
        String(user.email).toLowerCase()
      );

      root.innerHTML = own.length
        ? own.map((item) => {
            const statusLabel =
              item.status === "exchanged"
                ? "Exchanged"
                : item.status === "sold"
                ? "Sold / Claimed"
                : "Available";

            return `
              <article class="my-listing-item">
                <div class="cart-item-main">
                  <div class="cart-emoji">${escapeHTML(item.e || "📦")}</div>

                  <div>
                    <h3>${escapeHTML(item.t)}</h3>
                    <p>
                      ${escapeHTML(item.c)} ·
                      ${Number(item.p) ? `₹${Number(item.p)}` : "FREE"}
                    </p>
                    <p>${escapeHTML(item.d || "")}</p>
                    <p><b>Status:</b> ${statusLabel}</p>
                  </div>
                </div>

                <button
                  class="remove-btn"
                  type="button"
                  onclick="deleteMyListing(${Number(item.id)})"
                >
                  Remove
                </button>
              </article>
            `;
          }).join("")
        : `
          <div class="empty-state">
            <h2>No listings yet</h2>
            <p>Items you publish will appear here.</p>
            <a class="btn" href="index.html#sell">Create a listing</a>
          </div>
        `;
    }

    (async () => {
      await fetchProductsFromServer();
      renderMyListings();
    })();
  }

  updateNav();
}
