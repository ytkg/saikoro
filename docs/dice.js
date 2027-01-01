document.querySelector("#roll").addEventListener("click", () => {
  const number = 1 + Math.floor(Math.random() * 6);
  document.querySelectorAll(".shop").forEach((shop, i) => {
    shop.classList.toggle("selected", i + 1 === number);
  });
  const shopName = document.querySelector("#shop-" + number + " h3").textContent;
  const result = document.querySelector("#result");
  result.hidden = false;
  result.textContent = number + " の目： " + shopName;
});
