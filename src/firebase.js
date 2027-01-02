import { initializeApp } from "firebase/app";
import {
  getAuth, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, signInWithPopup,
  signInWithRedirect, GoogleAuthProvider, sendEmailVerification, sendPasswordResetEmail, signOut, deleteUser,
} from "firebase/auth";
import {
  initializeFirestore, persistentLocalCache, persistentMultipleTabManager, doc, collection, getDoc, getDocs, setDoc,
  updateDoc, addDoc, deleteDoc, query, where, orderBy, limit, onSnapshot, serverTimestamp, arrayUnion, arrayRemove,
  Timestamp, writeBatch, deleteField,
} from "firebase/firestore";

// Estas chaves são públicas por natureza: quem protege os dados são as regras do Firestore.
const app = initializeApp({
  apiKey: "AIzaSyDcT_WhdVGF74Kqc_NLloEnGAZv53z0UYk",
  authDomain: "fituptogether-app.firebaseapp.com",
  projectId: "fituptogether-app",
  storageBucket: "fituptogether-app.firebasestorage.app",
  messagingSenderId: "30293913345",
  appId: "1:30293913345:web:623c2934d9132ef3acb500",
});
const auth = getAuth(app);
auth.languageCode = "pt";
const db = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) });

const plain = (v) => {
  if (v instanceof Timestamp) return v.toMillis();
  if (Array.isArray(v)) return v.map(plain);
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, plain(x)]));
  return v;
};
const row = (d) => ({ id: d.id, ...plain(d.data({ serverTimestamps: "estimate" })) });
const build = (path, o = {}) => query(
  collection(db, path),
  ...(o.where || []).map((w) => where(...w)),
  ...(o.order ? [orderBy(...o.order)] : []),
  ...(o.limit ? [limit(o.limit)] : []),
);
const user = (u) => u && {
  uid: u.uid, email: u.email, name: u.displayName, verified: u.emailVerified,
  password: u.providerData.some((p) => p.providerId === "password"),
};

export const store = {
  demo: false,
  now: () => serverTimestamp(),
  union: (...v) => arrayUnion(...v),
  remove: (...v) => arrayRemove(...v),
  gone: () => deleteField(),
  onUser: (cb) => onAuthStateChanged(auth, (u) => cb(user(u))),
  google: async () => {
    const p = new GoogleAuthProvider();
    try { await signInWithPopup(auth, p); }
    catch (e) { if (e.code === "auth/popup-blocked") return signInWithRedirect(auth, p); throw e; }
  },
  signIn: (e, p) => signInWithEmailAndPassword(auth, e, p),
  signUp: async (e, p) => { const c = await createUserWithEmailAndPassword(auth, e, p); sendEmailVerification(c.user).catch(() => {}); },
  reset: (e) => sendPasswordResetEmail(auth, e),
  signOut: () => signOut(auth),
  deleteUser: () => deleteUser(auth.currentUser),
  get: async (path) => { const s = await getDoc(doc(db, path)); return s.exists() ? row(s) : null; },
  list: async (path, o) => (await getDocs(build(path, o))).docs.map(row),
  set: (path, data, merge = false) => setDoc(doc(db, path), data, { merge }),
  update: (path, data) => updateDoc(doc(db, path), data),
  add: async (path, data) => (await addDoc(collection(db, path), data)).id,
  newId: () => doc(collection(db, "x")).id,
  /** Escreve em conjunto com a marca do limite de pedidos. As regras do Firestore recusam se for cedo demais. */
  limited: (kind, me, writes) => {
    const b = writeBatch(db);
    b.set(doc(db, `limits/${me}`), { [kind]: serverTimestamp() }, { merge: true });
    writes.forEach(([p, d]) => b.set(doc(db, p), d));
    return b.commit();
  },
  /** Troca o @ de uma só vez: reserva o novo, liberta o antigo e atualiza o perfil. As regras só deixam de 7 em 7 dias. */
  rename: (me, from, to) => {
    const b = writeBatch(db), d = { username: to, handleAt: serverTimestamp() };
    b.set(doc(db, `usernames/${to}`), { uid: me }); b.delete(doc(db, `usernames/${from}`));
    b.update(doc(db, `profiles/${me}`), d); b.update(doc(db, `users/${me}`), d);
    return b.commit();
  },
  del: (path) => deleteDoc(doc(db, path)),
  watch: (path, o, cb, err) => onSnapshot(build(path, o), (s) => cb(s.docs.map(row)), err || console.warn),
  watchDoc: (path, cb, err) => onSnapshot(doc(db, path), (s) => cb(s.exists() ? row(s) : null), err || console.warn),
  delMany: async (paths) => {
    for (let i = 0; i < paths.length; i += 400) {
      const b = writeBatch(db);
      paths.slice(i, i + 400).forEach((p) => b.delete(doc(db, p)));
      await b.commit();
    }
  },
};
