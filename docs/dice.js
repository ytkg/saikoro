const dialog = document.querySelector("#station-dialog");
const content = document.querySelector("#dialog-content");

document.querySelectorAll(".station").forEach(station => {
  station.addEventListener("click", () => {
    content.replaceChildren(document.getElementById(station.dataset.station).content.cloneNode(true));
    dialog.showModal();
    dialog.scrollTop = 0;
  });
});

document.querySelector("#close-dialog").addEventListener("click", () => dialog.close());

dialog.addEventListener("click", event => {
  if (event.target === dialog) {
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  }
  if (event.target.id !== "roll") return;
  const number = 1 + Math.floor(Math.random() * 6);
  const shops = content.querySelectorAll(".shop");
  shops.forEach((shop, i) => shop.classList.toggle("selected", i + 1 === number));
  const result = content.querySelector("#result");
  result.hidden = false;
  result.textContent = number + " の目： " + shops[number - 1].querySelector("h3").textContent;
});

dialog.addEventListener("close", () => content.replaceChildren());
