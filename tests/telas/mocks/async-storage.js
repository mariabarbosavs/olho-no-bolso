export const banco = {};
export default {
  getItem: async (k) => (k in banco ? banco[k] : null),
  setItem: async (k, v) => { banco[k] = v; },
};
