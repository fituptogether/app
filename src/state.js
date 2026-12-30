// O que a app sabe neste momento. Os ecrãs leem daqui.
export const S = { user: null, me: null, sub: null, logs: [], friends: [], groups: [], day: null, profiles: {} };
export let store;
export const setStore = (s) => { store = s; };
export const KEY = "FITUPTOGETHER";
export const PRICE = "3,99 €";
export const PRIVACY = "https://a22505924.islagaia.tech/politica-de-privacidade/";
export const mem = {
  get: (k, d = null) => { try { return JSON.parse(localStorage.getItem("fut-" + k)) ?? d; } catch { return d; } },
  set: (k, v) => { try { localStorage.setItem("fut-" + k, JSON.stringify(v)); } catch { /* modo privado */ } },
};
