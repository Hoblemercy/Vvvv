// firebase-messaging-sw.js
importScripts('https://www.gstatic.com/firebasejs/12.4.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/12.4.0/firebase-messaging-compat.js');

firebase.initializeApp({
  apiKey: "AIzaSyChfpT3BU8J2XKm9NrhppWUMd4d8o3j4HQ",
  authDomain: "anonconnect-f25c0.firebaseapp.com",
  databaseURL: "https://anonconnect-f25c0-default-rtdb.firebaseio.com",
  projectId: "anonconnect-f25c0",
  storageBucket: "anonconnect-f25c0.firebasestorage.app",
  messagingSenderId: "160270594223",
  appId: "1:160270594223:web:73c29f516522b72953a45a",
  measurementId: "G-03TNCJ6242"
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  const title = payload.notification?.title || 'Anon Alert';
  const options = {
    body: payload.notification?.body || 'Tap to view',
    icon: '/icon-192.png',
    badge: '/badge-72.png',
    tag: 'anon-chat',
    renotify: true,
    data: payload.data || {},
    actions: [
      { action: 'open', title: 'Open Dashboard' },
      { action: 'later', title: 'Later' }
    ]
  };
  
  self.registration.showNotification(title, options);
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = event.action === 'open' ? '/dashboard.html' : '/';
  event.waitUntil(clients.openWindow(url));
});