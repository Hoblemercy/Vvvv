// ================= FIREBASE =================
import {
  auth,
  db,
  firestore,
  onAuthStateChanged,
  signOut,
  ref,
  push,
  set,
  get,
  onValue,
  update,
  doc,
  getDoc,
  setDoc,
  getToken,
  messaging
} from "./firebase.js";

import { onMessage } from "https://www.gstatic.com/firebasejs/12.4.0/firebase-messaging.js";

// ================= TOAST CONTAINER =================
// === TOAST CONTAINER (GLOBAL & REUSABLE) ===
let toastContainer = document.getElementById("toastContainer");
if (!toastContainer) {
  toastContainer = document.createElement("div");
  toastContainer.id = "toastContainer";
  toastContainer.style.cssText = `
    position:fixed;top:20px;right:20px;z-index:9999;
    display:flex;flex-direction:column;gap:10px;max-height:90vh;overflow-y:auto;
    pointer-events:none;
  `;
  document.body.appendChild(toastContainer);
}


// ================= GLOBALS =================
let currentUserId = null;
let userProfile = { username: "Anonymous", image: "avatar.jpg" };
let currentProfilePicUrl = "avatar.jpg";
let inboxListener = null;
let insightsListener = null;
let notificationsListener = null;
let fcmToken = null;
const messageSound = new Audio("/notify.mp3");

// ================= DOM =================
const content = document.getElementById("content");
const dashboard = document.getElementById("dashboard");
const themeToggle = document.querySelector(".theme-toggle");
const profileBtn = document.getElementById("profileBtn");
const profileEditor = document.getElementById("profileEditor");
const saveProfile = document.getElementById("saveProfile");
const editDisplay = document.getElementById("editDisplay");
const editPic = document.getElementById("editPic");
const profilePic = document.getElementById("profilePic");
const profileName = document.getElementById("profileName");
const loadingOverlay = document.getElementById("loadingOverlay");
const modalOverlay = document.getElementById("modalOverlay");
const modalBody = document.getElementById("modalBody");
const modalClose = document.getElementById("modalClose");

// ================= THEME TOGGLE =================
if (themeToggle) {
  themeToggle.addEventListener("click", () => {
    document.body.classList.toggle("light-mode");
    const isLight = document.body.classList.contains("light-mode");
    localStorage.setItem("theme", isLight ? "light" : "dark");
    themeToggle.querySelector("i").className = isLight ? "fas fa-moon" : "fas fa-sun";
  });

  const saved = localStorage.getItem("theme");
  if (saved === "light" || (!saved && window.matchMedia("(prefers-color-scheme: light)").matches)) {
    document.body.classList.add("light-mode");
    themeToggle.querySelector("i").className = "fas fa-moon";
  }
}

// ================= STATUS LIGHT =================
const statusLight = document.createElement("div");
statusLight.id = "authStatusLight";
statusLight.innerHTML = `<div class="light yellow"></div><div class="status-text">Initializing...</div><div class="spinner"></div>`;
document.body.appendChild(statusLight);

const setStatus = (color, text, spinner = false) => {
  statusLight.querySelector(".light").className = `light ${color}`;
  statusLight.querySelector(".status-text").textContent = text;
  statusLight.querySelector(".spinner").style.display = spinner ? "inline-block" : "none";
  statusLight.style.opacity = "1";
  statusLight.style.display = "flex";
};
const hideStatus = () => {
  statusLight.style.opacity = "0";
  setTimeout(() => statusLight.style.display = "none", 300);
};

async function showToast(msg, type = "info") {
  const t = document.createElement("div");
  t.className = `toast ${type}`;
  t.style.cssText = `
    background: rgba(30,30,30,0.95); color: #fff; padding: 14px 18px; border-radius: 12px;
    box-shadow: 0 4px 15px rgba(0,0,0,0.4); min-width: 280px; display: flex;
    justify-content: space-between; align-items: center; backdrop-filter: blur(10px);
    pointer-events: auto; font-size: 15px; opacity: 0; transform: translateX(120%);
    transition: all 0.4s ease; border-left: 4px solid #a855ff;
  `;
  
  const colors = { success: "#28a745", error: "#dc3545", info: "#a855ff" };
  t.style.borderLeftColor = colors[type] || "#a855ff";
  
  t.innerHTML = `<span>${msg}</span><button class="toast-close">×</button>`;
  const container = getToastContainer();
  container.appendChild(t);
  
  requestAnimationFrame(() => {
    t.style.opacity = "1";
    t.style.transform = "translateX(0)";
  });
  
  const close = () => {
    t.style.opacity = "0";
    t.style.transform = "translateX(120%)";
    setTimeout(() => t.remove(), 400);
  };
  t.querySelector(".toast-close").onclick = close;
  setTimeout(close, 4000);
}

// Expose globally for other modules
window.getToastContainer = () => toastContainer;
window.showToast = showToast; // 

// ================= PROFILE FUNCTIONS =================
async function fetchUserProfile(uid) {
  try {
    const snap = await getDoc(doc(firestore, "users", uid));
    const data = snap.data() || {};
    const username = data.username || "Anonymous";
    const pic = data.profilePicUrl || "avatar.jpg";

    profileName.textContent = username;
    profilePic.src = pic;
    editDisplay.value = username;
    currentProfilePicUrl = pic;
    userProfile = { username, pic };
  } catch (err) {
    console.error("Profile load error:", err);
    profileName.textContent = "Error";
  }
}

editPic.addEventListener("change", () => {
  const file = editPic.files[0];
  if (file) {
    const reader = new FileReader();
    reader.onload = e => profilePic.src = e.target.result;
    reader.readAsDataURL(file);
  }
});

async function uploadImageToCloudinary(file) {
  const form = new FormData();
  form.append("file", file);
  form.append("upload_preset", "anonconnect");
  const res = await fetch("https://api.cloudinary.com/v1_1/dgv2mud8m/image/upload", {
    method: "POST",
    body: form
  });
  const data = await res.json();
  if (!data.secure_url) throw new Error(data.error?.message || "Upload failed");
  return data.secure_url;
}

saveProfile.addEventListener("click", async () => {
  const username = editDisplay.value.trim();
  const file = editPic.files[0];
  if (!username) return showToast("Enter a username", "error");

  const user = auth.currentUser;
  if (!user) return showToast("Not signed in", "error");

  try {
    let picUrl = currentProfilePicUrl;
    if (file) {
      loadingOverlay.style.display = "flex";
      picUrl = await uploadImageToCloudinary(file);
    }

    await setDoc(doc(firestore, "users", user.uid), { username, profilePicUrl: picUrl }, { merge: true });

    profileName.textContent = username;
    profilePic.src = picUrl;
    currentProfilePicUrl = picUrl;
    profileEditor.classList.remove("show");
    showToast("Profile saved!", "success");
  } catch (err) {
    showToast("Save failed: " + err.message, "error");
  } finally {
    loadingOverlay.style.display = "none";
  }
});

profileBtn.addEventListener("click", () => profileEditor.classList.toggle("show"));

// ================= FCM SETUP =================
async function initFCM() {
  if (!('serviceWorker' in navigator) || !messaging) {
    showToast('Push not supported', 'info');
    return false;
  }

  try {
    const reg = await navigator.serviceWorker.register('/firebase-messaging-sw.js');
    const perm = await Notification.requestPermission();
    if (perm !== 'granted') return false;

    const token = await getToken(messaging, {
      vapidKey: 'BDr0_ll74ZErRJthUPo3SRpgZrPKvv3KRomupJ_Iqe32Yql9ltwOXjqem2bB-xiuNkpiqqgZA0KotfCPANYUqM0',
      serviceWorkerRegistration: reg
    });

    if (token && currentUserId) {
      await setDoc(doc(firestore, 'users', currentUserId), { fcmToken: token }, { merge: true });
      showToast('Push enabled!', 'success');
      setupFCMForeground();
      return true;
    }
  } catch (err) {
    console.error('FCM error:', err);
  }
  return false;
}

function setupFCMForeground() {
  if (!messaging) return;
  onMessage(messaging, (payload) => {
    const title = payload.notification?.title || 'New Alert';
    const body = payload.notification?.body || '';
    showToast(`${title}: ${body}`, 'success');
    messageSound.currentTime = 0;
    messageSound.play().catch(() => {});
  });
}

// ================= DASHBOARD CARDS =================
function attachDashCards(uid) {
  const inboxBadge = document.querySelector('.dash-card[data-panel="inbox"] .unread-badge') || createBadge('.dash-card[data-panel="inbox"]');
  const notifBadge = document.querySelector('.dash-card[data-panel="notifications"] .unread-badge') || createBadge('.dash-card[data-panel="notifications"]');
  const insightsBadge = document.querySelector('.dash-card[data-panel="insights"] .unread-badge') || createBadge('.dash-card[data-panel="insights"]');

  document.querySelectorAll(".dash-card").forEach(card => {
    const panel = card.dataset.panel;
    card.onclick = async () => {
      const title = card.querySelector("h3").textContent;
      const icon = card.querySelector("i").outerHTML;
      
      if (panel === "notifications") {
        const modal = document.getElementById("notificationsModal");
        modal.classList.remove("hidden");
        modal.classList.add("show");
        document.body.style.overflow = "hidden";
        
        const container = document.getElementById("notificationsContainer");
        container.innerHTML = `<div class="modal-loading">Loading…</div>`;
        await loadNotifications(container, uid);
        
        document.getElementById("clearNotifsBtn")?.addEventListener("click", () => clearAllNotifications(uid));
      }
      else {
        modalBody.innerHTML = `
          <div class="card-modal-header">
            <div>${icon}<h2>${title}</h2></div>
          </div>
          <div class="modal-loading">Loading…</div>
        `;
        
        modalOverlay.classList.remove("hidden");
        modalOverlay.classList.add("show");
        document.body.style.overflow = "hidden";
        
        try {
          switch (panel) {
            case "inbox":
              await loadInbox(modalBody, uid, inboxBadge);
              break;
            case "insights":
              await loadInsights(modalBody, uid);
              break;
            case "settings":
              loadSettings(modalBody);
              break;
            default:
              modalBody.innerHTML += `<p class="empty">Coming soon.</p>`;
          }
        } catch (e) {
          modalBody.innerHTML += `<p class="error">Error: ${e.message}</p>`;
          showToast("Load failed", "error");
        }
      }
    };
  });

  // Close modals
  modalClose?.addEventListener("click", closeModal);
  modalOverlay?.addEventListener("click", e => e.target === modalOverlay && closeModal());

  document.querySelector(".modal-close-btn")?.addEventListener("click", () => {
    const modal = document.getElementById("notificationsModal");
    modal.classList.remove("show");
    modal.classList.add("hidden");
    document.body.style.overflow = "";
  });
}

function createBadge(selector) {
  const card = document.querySelector(selector);
  if (!card) return null;
  
  const badge = document.createElement("span");
  badge.className = "unread-badge";
  badge.style.cssText = `
    position: absolute; top: 10px; right: 10px; background: #a855ff; color: #fff;
    font-size: 11px; font-weight: bold; min-width: 18px; height: 18px; border-radius: 9px;
    display: flex; align-items: center; justify-content: center; padding: 0 6px; pointer-events: none;
  `;
  card.style.position = "relative";
  card.appendChild(badge);
  return badge;
}

// ================= REALTIME LISTENERS =================
function startRealtimeInbox(uid, badge) {
  if (inboxListener) inboxListener();
  
  const inboxRef = ref(db, `users/${uid}/inbox`);
  inboxListener = onValue(inboxRef, snap => {
    const msgs = snap.val() || {};
    const unread = Object.values(msgs).filter(m => !m.read).length;

    badge.textContent = unread || "";
    badge.style.display = unread ? "flex" : "none";

    Object.entries(msgs).forEach(([id, m]) => {
      if (!m.read && !m.notified) {
        showToast(`New message: "${m.text.substring(0, 30)}..."`, "success");
        messageSound.currentTime = 0;
        messageSound.play().catch(() => {});
        update(ref(db, `users/${uid}/inbox/${id}`), { notified: true });
      }
    });
  });
}




function startRealtimeNotifications(uid) {
  if (notificationsListener) notificationsListener();
  const notifRef = ref(db, `users/${uid}/notifications`);
  const badge = document.getElementById("notifBadge");

  notificationsListener = onValue(notifRef, snap => {
    const data = snap.val() || {};
    const unread = Object.values(data).filter(n => !n.read && !n.permanent).length;
    if (badge) {
      badge.textContent = unread > 99 ? "99+" : unread;
      badge.style.display = unread ? "flex" : "none";
    }
  });
}

// ================= REALTIME INSIGHTS + TOAST + SOUND =================
function startRealtimeInsights(uid, insightsContainer, insightsBadge) {
  if (insightsListener) insightsListener();
  const clicksRef = ref(db, `users/${uid}/insights/clicks`);
  let previousClicks = {};

  insightsListener = onValue(clicksRef, snap => {
    const clicks = snap.val() || {};
    const newEntries = Object.entries(clicks).filter(([id, c]) => !previousClicks[id] && !c.notified);

    newEntries.forEach(([id, c]) => {
      const action = c.sentMessage ? "sent a message" : "opened your link";
      showToast(`Someone ${action}!`, "info");
      messageSound.currentTime = 0;
      messageSound.play().catch(() => {});
      update(ref(db, `users/${uid}/insights/clicks/${id}`), { notified: true });
    });

    // Update badge (unseen)
    const unseen = Object.values(clicks).filter(c => !c.seen).length;
    insightsBadge.textContent = unseen || "";
    insightsBadge.style.display = unseen ? "flex" : "none";

    // Live render insights
    renderInsightsTable(insightsContainer, clicks, uid);

    previousClicks = clicks;
  });
}

// ================= LIVE RENDER INSIGHTS =================
async function renderInsightsTable(container, clicksObj, uid) {
  try {
    const inboxSnap = await get(ref(db, `users/${uid}/inbox`));
    const inboxMsgs = inboxSnap.val() || {};

    const totalClicks = Object.keys(clicksObj).length;
    const sent = Object.values(clicksObj).filter(c => c.sentMessage).length;
    const noMessage = totalClicks - sent;
    const totalMessages = Object.keys(inboxMsgs).length;

    container.innerHTML = `
      <div style="padding:20px;background:rgba(255,255,255,.1);border-radius:12px;margin:10px 0;">
        <h3 style="text-align:center;margin-bottom:20px;color:#a855ff;">Anonymous Link Insights</h3>
        <table style="width:100%;border-collapse:collapse;font-size:14px;color:#fff;">
          <thead><tr style="background:rgba(168,85,255,.3);">
            <th style="padding:10px;text-align:left;">Metric</th>
            <th style="padding:10px;text-align:right;">Count</th>
          </tr></thead>
          <tbody>
            <tr><td style="padding:10px;"><strong>Total Clicks</strong></td>
                <td style="padding:10px;text-align:right;font-weight:bold;">${totalClicks}</td></tr>
            <tr><td style="padding:10px;"><strong>Sent Message</strong></td>
                <td style="padding:10px;text-align:right;color:#28a745;">${sent}</td></tr>
            <tr><td style="padding:10px;"><strong>No Message</strong></td>
                <td style="padding:10px;text-align:right;color:#ffc107;">${noMessage}</td></tr>
            <tr style="background:rgba(255,255,255,.05);">
                <td style="padding:10px;"><strong>Total Messages</strong></td>
                <td style="padding:10px;text-align:right;color:#dc3545;">${totalMessages}</td></tr>
          </tbody>
        </table>
      </div>
    `;
  } catch (e) {
    container.innerHTML = `<p class="error">Insights failed: ${e.message}</p>`;
  }
}

// ================= PANEL LOADERS =================
async function loadInbox(container, uid, badge) {
  const snap = await get(ref(db, `users/${uid}/inbox`));
  const msgs = snap.val() || {};
  const entries = Object.entries(msgs).reverse();

  if (!entries.length) {
    container.innerHTML = `<p class="empty">No messages yet</p>`;
    return;
  }

  let html = `<div class="inbox-list">`;
  const toMarkRead = [];

  entries.forEach(([id, m]) => {
    if (!m.read) toMarkRead.push(id);
    html += `
      <div class="msg-item ${m.read ? "" : "unread"}">
        <p><strong>${m.from || "Anonymous"}</strong></p>
        <p>${m.text}</p>
        <small>${new Date(m.time).toLocaleString()}</small>
      </div>
    `;
  });
  html += `</div>`;
  container.innerHTML = html;
  
  document.querySelectorAll('.msg-item').forEach(el => {
  el.onclick = () => openMessagePopup(el.dataset.id, {
    text: el.querySelector('p:nth-of-type(2)').textContent,
    from: el.dataset.from || null,
    time: el.querySelector('small').textContent
  });
});

  if (toMarkRead.length) {
    const updates = {};
    toMarkRead.forEach(id => updates[`inbox/${id}/read`] = true);
    await update(ref(db, `users/${uid}`), updates);
    badge.textContent = "";
    badge.style.display = "none";
    showToast(`${toMarkRead.length} message(s) read`, "success");
  }
}

let currentMsgId = null;
let currentFromUid = null;

function openMessagePopup(id, msg) {
  currentMsgId   = id;
  currentFromUid = msg.from;

  document.getElementById('msgFrom').textContent = msg.from ? 'Replyable User' : 'Anonymous';
  document.getElementById('msgText').textContent = msg.text;
  document.getElementById('msgTime').textContent = msg.time;

  document.getElementById('replyBtn').style.display = msg.from ? 'inline-block' : 'none';
  const popup = document.getElementById('msgPopup');
  popup.classList.add('show');
  document.body.style.overflow = 'hidden';
}
function closeMessagePopup() {
  const popup = document.getElementById('msgPopup');
  popup.classList.remove('show');
  document.body.style.overflow = '';
}
document.getElementById('closePopup').onclick = closeMessagePopup;
document.getElementById('msgPopup').onclick = e => e.target===document.getElementById('msgPopup') && closeMessagePopup();

document.getElementById('replyBtn').onclick = () => {
  const txt = prompt('Reply:');
  if (!txt?.trim()) return;
  const r = push(ref(db, `users/${currentFromUid}/inbox`));
  set(r, {text:txt, from:auth.currentUser.uid, time:Date.now(), read:false, notified:false})
    .then(()=>{showToast('Reply sent','success');playSound();closeMessagePopup();})
    .catch(()=>{showToast('Reply failed','error');});
};

document.getElementById('downloadBtn').onclick = () => {
  html2canvas(document.getElementById('msgContent')).then(c=>{
    const a=document.createElement('a');a.download='message.png';a.href=c.toDataURL();a.click();
  });
};

async function loadInsights(container, uid) {
  const insightsContainer = container;
  const insightsBadge = document.querySelector('.dash-card[data-panel="insights"] .unread-badge');
  await renderInsightsTable(insightsContainer, {}, uid); // initial
  startRealtimeInsights(uid, insightsContainer, insightsBadge);
}

async function loadNotifications(container, uid) {
  if (!uid) return;
  
  const notifRef = ref(db, `users/${uid}/notifications`);
  const snap = await get(notifRef);
  const notifs = snap.val() || {};
  
  const sorted = Object.entries(notifs)
    .sort((a, b) => b[1].time - a[1].time);
  
  if (sorted.length === 0) {
    container.innerHTML = `<p class="empty">No notifications</p>`;
    return;
  }
  
  let html = `
    <div class="notif-actions" style="display:none;">
      <button id="deleteSelectedBtn">Delete Selected</button>
      <button id="clearNotifsBtn">Delete All</button>
    </div>
    <div class="notif-list">
  `;
  
  const toMark = [];
  
  for (const [id, n] of sorted) {
    const timeStr = new Date(n.time).toLocaleString();
    const icon = n.type === "success" ? "✓" : n.type === "error" ? "✕" : "ℹ";
    
    if (!n.read && !n.permanent) toMark.push(id);
    
    html += `
      <div class="notif-item ${n.read ? "" : "unread"}">
        <input type="checkbox" class="notif-check" data-id="${id}" ${n.permanent ? "disabled" : ""}>
        
        <div class="notif-icon">${icon}</div>
        <div class="notif-content">
          <div class="notif-msg">${n.message}</div>
          <div class="notif-time">${timeStr}</div>
          ${n.permanent ? `<span class="badge">Permanent</span>` : ""}
        </div>
      </div>
    `;
  }
  
  html += `</div>`;
  container.innerHTML = html;
  
  // Mark unread as read
  if (toMark.length > 0) {
    const updates = {};
    toMark.forEach(id => updates[`notifications/${id}/read`] = true);
    await update(ref(db, `users/${uid}`), updates);
  }
  
  // Attach action buttons
  document.getElementById("deleteSelectedBtn").onclick = () => deleteSelectedNotifications(uid);
  document.getElementById("clearNotifsBtn").onclick = () => clearAllNotifications(uid);
}

async function deleteSelectedNotifications(uid) {
  const checks = [...document.querySelectorAll(".notif-check:checked")];
  
  if (checks.length === 0) {
    showToast("No notifications selected", "info");
    return;
  }
  
  const updates = {};
  checks.forEach(ch => {
    const id = ch.dataset.id;
    updates[`notifications/${id}`] = null;
  });
  
  await update(ref(db, `users/${uid}`), updates);
  
  showToast(`${checks.length} notification(s) deleted ✅`, "success");
  
  loadNotifications(document.getElementById("notificationsContainer"), uid);
}


// ========== CLEAR ALL NOTIFICATIONS ==========
async function clearAllNotifications(uid) {
  if (!uid) return;
  
  const yes = confirm("Clear ALL non-permanent notifications?");
  if (!yes) return;
  
  try {
    const notifRef = ref(db, `users/${uid}/notifications`);
    const snap = await get(notifRef);
    
    if (!snap.exists()) {
      showToast("No notifications to clear", "info");
      return;
    }
    
    const updates = {};
    let count = 0;
    
    snap.forEach(child => {
      const data = child.val();
      if (!data.permanent) {
        updates[`notifications/${child.key}`] = null;
        count++;
      }
    });
    
    if (count > 0) {
      await update(ref(db, `users/${uid}`), updates);
      showToast(`${count} notification(s) cleared`, "success");
      
      // Refresh UI
      loadNotifications(document.getElementById("notificationsContainer"), uid);
    } else {
      showToast("Nothing to clear", "info");
    }
  } catch (err) {
    console.error("Clear-all error:", err);
    showToast("Failed to clear", "error");
  }
}

// ========== BIND BUTTON ==========
document.getElementById("clearNotifsBtn").addEventListener("click", () => {
  const uid = auth.currentUser?.uid;
  clearAllNotifications(uid);
});

// ================= AUTH & INIT =================
document.addEventListener("DOMContentLoaded", () => {
  setStatus("orange", "Checking session…", true);

  onAuthStateChanged(auth, async user => {
    if (user) {
      currentUserId = user.uid;
      setStatus("green", "Welcome back");

      await fetchUserProfile(user.uid);
      attachDashCards(user.uid);
      await initFCM();

      setTimeout(() => {
        hideStatus();
        showWelcomeIfNewUser(user.uid);

        const inboxBadge = document.querySelector('.dash-card[data-panel="inbox"] .unread-badge');
        const notifBadge = document.querySelector('.dash-card[data-panel="notifications"] .unread-badge');

        startRealtimeInbox(user.uid, inboxBadge);
        startRealtimeNotifications(user.uid);
      }, 500);
    } else {
      setStatus("red", "Redirecting…");
      setTimeout(() => window.location.href = "index.html", 700);
    }
  });
});


function loadSettings(container) {
  const username = auth.currentUser?.displayName || userProfile.username;
  container.innerHTML = `
    <div style="padding:20px; text-align:center;">
      <p style="margin-bottom:15px; font-size:16px;">
        Signed in as <strong>${username}</strong>
      </p>
      <a id="signOutBtn" href="#" style="padding:12px 24px; background:blueviolet; color:#fff; border:none; border-radius:8px; font-size:16px; cursor:pointer; text-decoration:none;">
        Sign Out
      </a>
    </div>
  `;

  container.querySelector("#signOutBtn").addEventListener("click", async (e) => {
    e.preventDefault();
    if (!confirm("Sign out?")) return;

    showToast("Signing out...", "info");
    try {
      await signOut(auth);
      localStorage.clear();
      setTimeout(() => window.location.href = "index.html", 600);
    } catch (err) {
      showToast("Sign out failed", "error");
    }
  });
}


// ================= WELCOME MODAL =================
function showWelcomeIfNewUser(uid) {
  const key = `welcome_shown_${uid}`;
  if (localStorage.getItem(key) === "true") return;
  
  const overlay = document.createElement("div");
  overlay.className = "welcome-overlay";
  overlay.innerHTML = `
      <div class="welcome-modal">
        <button class="welcome-close">X</button>
        <h1>Welcome to Anon Group Chat !</h1>
        <p>This is a safe and friendly space where you can have fun and connect with new people anonymously.<br>
           You can choose whether or not to reveal your real identity.</p>
        <p>Browse the groups below to find the ones that best match your interests, and please make sure to read the
           <strong>Terms and Conditions</strong> for each group before joining. 
           <strong style="padding-left:10px;">Thank you!</strong>
           <span style="color:#a855ff;font-style:italic;">(Optional) You’re welcome to join multiple groups.</span></p>
        <h2 style="text-align:left;margin:20px 0 12px;">Terms and Conditions</h2>
        <ul>
          <li>By accessing or using Anon Group Chat, you agree to comply with and be bound by these Terms and Conditions.</li>
          <li>Anon Group Chat reserves the right to modify or update these Terms and Conditions at any time without prior notice.</li>
          <li>You must be at least 18 years of age to use this platform.</li>
        </ul>
        <div class="dont-show">
          <input type="checkbox" id="dontShowWelcome">
          <label>Don't show this again</label>
        </div>
        <button class="welcome-agree">I Agree</button>
      </div>
  `;
  document.body.appendChild(overlay);
  requestAnimationFrame(() => overlay.classList.add("show"));
  
  const accept = () => {
    if (overlay.querySelector("#dontShowWelcome").checked) localStorage.setItem(key, "true");
    overlay.classList.remove("show");
    setTimeout(() => overlay.remove(), 500);
    showToast("Welcome aboard!", "success");
  };
  overlay.querySelector(".welcome-agree").onclick = accept;
  overlay.querySelector(".welcome-close").onclick = accept;
}

// ================= MODAL CONTROL (Notifications) =================
function closeModal() {
  modalOverlay.classList.remove("show");
  modalOverlay.classList.add("hidden");
  document.body.style.overflow = "";
}

// ===== Elements =====
const signOutBtn = document.getElementById("signOutBtn");
const signOutModal = document.getElementById("signOutModal");
const cancelSignOut = document.getElementById("cancelSignOut");
const confirmSignOut = document.getElementById("confirmSignOut");
const spinner = document.getElementById("spinner");
const logoutSound = document.getElementById("logoutSound");
const logoutWave = document.getElementById("logoutWave");

// ===== Open Confirm Modal =====
signOutBtn.onclick = () => {
  signOutModal.classList.add("show");
};

// ===== Cancel Modal =====
cancelSignOut.onclick = () => {
  signOutModal.classList.remove("show");
};

// === DETACH ALL LISTENERS BEFORE SIGN-OUT ===
function detachAll() {
  inboxListener?.();
  insightsListener?.();
  notificationsListener?.();
  inboxListener = insightsListener = notificationsListener = null;
}

// === CONFIRM SIGN-OUT ===
confirmSignOut.onclick = async () => {
  signOutModal.classList.remove("show");
  spinner.style.display = "block";
  
  // Play sound
  logoutSound.currentTime = 0;
  logoutSound.play().catch(() => {});
  
  // Wave animation
  logoutWave.classList.add("wave-active");
  setTimeout(() => logoutWave.classList.remove("wave-active"), 1200);
  
  showToast("Signing out...", "info");
  
  try {
    await signOut(auth);
    
    // Detach all real-time listeners
    detachAll();
    
    showToast("Signed out successfully Checkmark", "success");
    
    setTimeout(() => {
      window.location.href = "/login.html"; // Change to your login page
    }, 1200);
  } catch (e) {
    showToast("Error signing out Cross", "error");
    console.error(e);
  } finally {
    spinner.style.display = "none";
  }
};

// ================= PRELOAD SOUND =================
messageSound.preload = "auto";

// ================= CLEANUP LISTENERS (NO SHADOWING) =================
function cleanupListeners() {
  inboxListener?.();
  insightsListener?.();
  notificationsListener?.();
  inboxListener = insightsListener = notificationsListener = null;
}

// Clean up on page leave
window.addEventListener("beforeunload", cleanupListeners);

// Also clean up when tab is hidden (mobile)
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden") {
    cleanupListeners();
  }
});