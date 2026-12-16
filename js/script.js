document.addEventListener("DOMContentLoaded", function () {
  const cartCount = document.getElementById("cartCount");

  if (!cartCount) return;

  try {
    const cart = JSON.parse(localStorage.getItem("cart") || "[]");
    cartCount.textContent = Array.isArray(cart) ? cart.length : 0;
  } catch (error) {
    cartCount.textContent = "0";
  }
});
