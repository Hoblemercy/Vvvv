// ================= ANONYMOUS LINK SHEET =================
import { auth, firestore, db, ref, set, getDoc, doc } from "./firebase.js";

// SELECTORS
const openBtn = document.querySelector(".nav-btn[data-panel='anonymous']");
const overlay = document.querySelector(".overlay");
const sheet = document.getElementById("anonymousPanel");
const closeBtn = document.getElementById("sheetCloseBtn");

const revealBox = document.getElementById("anonLinkReveal");
const revealText = document.getElementById("anonLinkText");
const qrCanvas = document.getElementById("qrCodeCanvas");
const qrHint = document.getElementById("qrHint");

const copyBtn = document.getElementById("copyLink");
const waBtn = document.getElementById("shareWa");
const tgBtn = document.getElementById("shareTG");
const snapBtn = document.getElementById("shareSnap");
const nativeBtn = document.getElementById("shareNative");

// ================= SAFE TOAST ACCESS (NO UNINITIALIZED ERROR) =================
let showToast = window.showToast;
if (!showToast) {
  showToast = (msg, type = "info") => {
    console.log(`[Toast:${type}] ${msg}`);
  };
}

// ================= STATE =================
let cleanLink = "";

// ================= INIT ANON LINK =================
async function initAnonLink() {
  const user = auth.currentUser;
  if (!user) {
    showToast("Sign in first", "error");
    return;
  }
  
  try {
    // 1. Get username from Firestore (with fallback)
    let username = "user";
    try {
      const userDoc = await getDoc(doc(firestore, "users", user.uid));
      if (userDoc.exists()) {
        const data = userDoc.data();
        username = data.username || user.displayName || user.email?.split("@")[0] || "user";
      } else {
        username = user.displayName || user.email?.split("@")[0] || "user";
      }
    } catch (e) {
      console.warn("Firestore fetch failed, using fallback:", e);
      username = user.displayName || user.email?.split("@")[0] || "user";
    }
    
    // 2. Build clean link
    const base = new URL("/anon.html", location.href).href.split("?")[0];
    cleanLink = `${base}?${username}`;
    
    // 3. Map username → uid in RTDB
    try {
      await set(ref(db, `anon_usernames/${username}`), user.uid);
    } catch (e) {
      console.warn("RTDB mapping failed:", e);
    }
    
    // 4. Update UI
    revealLink(cleanLink);
    generateQR(cleanLink);
    
  } catch (e) {
    console.error("Anon link init failed:", e);
    showToast("Failed to load link", "error");
  }
}

// ================= QR CODE =================
function generateQR(url) {
  new QRious({
    element: qrCanvas,
    value: url,
    size: 140,
    level: "H"
  });
}

// ================= OPEN SHEET =================
openBtn.onclick = () => {
  document.body.classList.add("overlay-active");
  gsap.to(sheet, { y: 0, duration: 0.35, ease: "power3.out" });
  initAnonLink();
  try { navigator.vibrate?.(12); } catch (_) {}
};

// ================= CLOSE SHEET =================
function closeSheet() {
  gsap.to(sheet, { y: "100%", duration: 0.35, ease: "power3.in" });
  document.body.classList.remove("overlay-active");
  try { navigator.vibrate?.(8); } catch (_) {}
}
overlay.onclick = closeSheet;
closeBtn.onclick = closeSheet;

// ================= REVEAL LINK =================
function revealLink(link) {
  revealText.textContent = link;
  gsap.fromTo(revealBox, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.35 });
  gsap.fromTo(revealText, { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: 0.35, delay: 0.1 });
}

// ================= SHARE: COPY =================
copyBtn.onclick = async () => {
  await navigator.clipboard.writeText(cleanLink);
  try { navigator.vibrate?.(15); } catch (_) {}
  showToast("Link copied", "success");
};

// ================= SHARE: WHATSAPP =================
waBtn.onclick = () => {
  window.open(`https://wa.me/?text=${encodeURIComponent(cleanLink)}`, "_blank");
  try { navigator.vibrate?.(15); } catch (_) {}
  showToast("Shared on WhatsApp", "success");
};

// ================= SHARE: TELEGRAM =================
tgBtn.onclick = () => {
  tgBtn.classList.add("pulsing");
  setTimeout(() => tgBtn.classList.remove("pulsing"), 1200);
  window.open(
    `https://t.me/share/url?url=${encodeURIComponent(cleanLink)}&text=${encodeURIComponent("Send me a message")}`,
    "_blank"
  );
  try { navigator.vibrate?.(18); } catch (_) {}
  showToast("Shared on Telegram", "success");
};

// ================= SHARE: SNAPCHAT =================
snapBtn.onclick = async () => {
  snapBtn.classList.add("pulsing");
  setTimeout(() => snapBtn.classList.remove("pulsing"), 1200);
  try { navigator.vibrate?.(18); } catch (_) {}
  
  try { await navigator.clipboard.writeText(cleanLink); } catch (_) {}
  window.location.href = "snapchat://";
  
  setTimeout(() => showToast("Link copied — paste in Snapchat", "success"), 800);
};

// ================= SHARE: NATIVE =================
nativeBtn.onclick = async () => {
  nativeBtn.classList.add("splashing");
  setTimeout(() => nativeBtn.classList.remove("splashing"), 450);
  try { navigator.vibrate?.(15); } catch (_) {}
  
  if (navigator.share) {
    try {
      await navigator.share({
        title: "Anonymous Message",
        text: "Send me a message",
        url: cleanLink
      });
    } catch (err) {
      console.log("Native share failed:", err);
    }
  } else {
    await navigator.clipboard.writeText(cleanLink);
    showToast("Link copied", "success");
  }
};

// ================= QR TAP =================
qrCanvas.onclick = async () => {
  try { navigator.vibrate?.(12); } catch (_) {}
  if (navigator.share) {
    try {
      await navigator.share({
        title: "Anonymous Message",
        text: "Send me a message",
        url: cleanLink
      });
    } catch {
      window.open(cleanLink, "_blank");
    }
  } else {
    await navigator.clipboard.writeText(cleanLink);
    showToast("Link copied", "success");
  }
};
qrHint.onclick = () => qrCanvas.click();