// uiStatus.js
export function setStatus(color, message, show = true) {
  let el = document.getElementById("status-message");

  if (!el) {
    el = document.createElement("div");
    el.id = "status-message";
    el.style.cssText = `
      position: fixed;
      top: 14px;
      left: 50%;
      transform: translateX(-50%);
      padding: 8px 14px;
      color: #fff;
      font-size: 14px;
      background: #444;
      border-radius: 6px;
      z-index: 9999;
      box-shadow: 0 2px 6px rgba(0,0,0,.3);
    `;
    document.body.appendChild(el);
  }

  el.style.backgroundColor = color;
  el.textContent = message;
  if (show) el.style.display = "block";
}

export function hideStatus() {
  const el = document.getElementById("status-message");
  if (el) el.style.display = "none";
}
