// firebase.js — FINAL & FULLY WORKING (v12.4.0)
import { initializeApp, getApps } from "https://www.gstatic.com/firebasejs/12.4.0/firebase-app.js";
import {
  getAuth,
  setPersistence,
  browserLocalPersistence,
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/12.4.0/firebase-auth.js";

import {
  getDatabase,
  ref,
  push,
  set,
  get,
  onValue,
  update
} from "https://www.gstatic.com/firebasejs/12.4.0/firebase-database.js";

import {
  getFirestore,
  doc,
  getDoc,
  setDoc
} from "https://www.gstatic.com/firebasejs/12.4.0/firebase-firestore.js";

import {
  getMessaging,
  getToken
} from "https://www.gstatic.com/firebasejs/12.4.0/firebase-messaging.js";

// ================= CONFIG =================
export const firebaseConfig = {
  apiKey: "AIzaSyChfpT3BU8J2XKm9NrhppWUMd4d8o3j4HQ",
  authDomain: "anonconnect-f25c0.firebaseapp.com",
  databaseURL: "https://anonconnect-f25c0-default-rtdb.firebaseio.com",
  projectId: "anonconnect-f25c0",
  storageBucket: "anonconnect-f25c0.firebasestorage.app",
  messagingSenderId: "160270594223",
  appId: "1:160270594223:web:73c29f516522b72953a45a",
  measurementId: "G-03TNCJ6242"
};

// ================= INITIALIZE APP =================
const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);

// ================= SERVICES =================
export const auth = getAuth(app);
export const rtdb = getDatabase(app);
export const firestore = getFirestore(app); // ← Fixed: was `db`
export const messaging = getMessaging(app);
// In firebase.js — ADD THIS LINE
export const db = getDatabase(app); // ← RTDB

// ================= PERSISTENCE =================
setPersistence(auth, browserLocalPersistence).catch(err =>
  console.warn("Auth persistence failed:", err)
);

// ================= EXPORT ALL FUNCTIONS =================
export {
  // Auth
  onAuthStateChanged,
  signOut,
  
  // Realtime Database
  ref,
  push,
  set,
  get,
  onValue,
  update,
  
  // Firestore
  doc,
  getDoc,
  setDoc,
  
  // Messaging
  getToken
};

// ================= GLOBAL ACCESS (for modules & debugging) =================
window.firebase = {
  auth,
  db,
  firestore, // ← Fixed: was `db`
  messaging,
  ref,
  push,
  set,
  get,
  onValue,
  update,
  doc,
  getDoc,
  setDoc,
  getToken
};