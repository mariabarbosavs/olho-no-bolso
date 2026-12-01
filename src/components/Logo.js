import { Image } from 'react-native';

const LOGO = require('../../assets/logo.png'); // rosca 50/30/20, fundo transparente

export default function Logo({ tamanho = 28, style }) { // usada no login (grande) e nos cantos das telas (pequena)
  return (
    <Image
      source={LOGO}
      style={[{ width: tamanho, height: tamanho }, style]}
      resizeMode="contain"
      accessibilityLabel="Logo do Olho no Bolso"
    />
  );
}
