import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
const app = initializeApp({
  apiKey: "AIzaSyDcT_WhdVGF74Kqc_NLloEnGAZv53z0UYk",
  authDomain: "fituptogether-app.firebaseapp.com",
  projectId: "fituptogether-app",
  storageBucket: "fituptogether-app.firebasestorage.app",
  messagingSenderId: "30293913345",
  appId: "1:30293913345:web:623c2934d9132ef3acb500",
});
export const auth = getAuth(app);
export const db = getFirestore(app);
