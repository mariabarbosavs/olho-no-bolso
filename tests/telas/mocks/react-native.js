export * from 'react-native-web';
export const alertas = [];
export const Alert = {
  alert: (titulo, msg, botoes) => { alertas.push({ titulo, msg, botoes }); },
};
