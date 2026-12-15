const SESSION_KEY = "peermart_current_user";

function getSessionStore() {
  try {
    const testKey = "__peermart_storage_test__";
    localStorage.setItem(testKey, "1");
    localStorage.removeItem(testKey);
    return localStorage;
  } catch {
    return sessionStorage;
  }
}

function showMessage(id, message) {
  const element = document.getElementById(id);
  if (element) element.textContent = message;
}

const loginForm = document.getElementById("loginForm");
if (loginForm) {
  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    showMessage("loginError", "");

    const email = document.getElementById("loginEmail").value.trim().toLowerCase();
    const password = document.getElementById("loginPassword").value;

    try {
      const response = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password })
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.user) {
        showMessage("loginError", data.error || "Could not log in. Please try again.");
        return;
      }

      const store = getSessionStore();
      store.setItem(SESSION_KEY, JSON.stringify({
        name: data.user.name,
        phone: data.user.phone,
        address: data.user.address,
        email: data.user.email,
        collegeId: data.user.collegeId
      }));
      window.location.href = "index.html";
    } catch {
      showMessage("loginError", "Network error while logging in. Check your connection.");
    }
  });
}

const detailsForm = document.getElementById("detailsForm");
if (detailsForm) {
  let pendingDetails = null;

  detailsForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const details = {
      name: document.getElementById("fullName").value.trim(),
      phone: document.getElementById("phone").value.trim(),
      address: document.getElementById("address").value.trim(),
      email: document.getElementById("signupEmail").value.trim().toLowerCase(),
      collegeId: document.getElementById("collegeId").value.trim()
    };

    if (!/^[0-9]{5}$/.test(details.collegeId)) {
      showMessage("detailsError", "College ID must contain exactly 5 digits.");
      return;
    }

    pendingDetails = details;
    showMessage("detailsError", "");
    document.getElementById("detailsStep").hidden = true;
    document.getElementById("passwordStep").hidden = false;
    document.getElementById("newPassword").focus();
  });

  const backBtn = document.getElementById("backToDetails");
  if (backBtn) {
    backBtn.addEventListener("click", () => {
      document.getElementById("passwordStep").hidden = true;
      document.getElementById("detailsStep").hidden = false;
    });
  }

  const passwordForm = document.getElementById("passwordForm");
  if (passwordForm) {
    passwordForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      showMessage("passwordError", "");

      const password = document.getElementById("newPassword").value;
      const confirmation = document.getElementById("confirmPassword").value;

      if (!pendingDetails) {
        showMessage("passwordError", "Your details are missing. Please go back and enter them again.");
        return;
      }
      if (password.length !== 7) {
        showMessage("passwordError", "Your password must be exactly 7 characters long.");
        return;
      }
      if (password !== confirmation) {
        showMessage("passwordError", "The passwords do not match.");
        return;
      }

      try {
        const response = await fetch("/api/signup", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...pendingDetails, password })
        });

        const data = await response.json().catch(() => ({}));
        if (!response.ok) {
          showMessage("passwordError", data.error || "Could not create account.");
          return;
        }

        window.location.href = "login.html";
      } catch {
        showMessage("passwordError", "Network error while creating account. Please try again.");
      }
    });
  }
}