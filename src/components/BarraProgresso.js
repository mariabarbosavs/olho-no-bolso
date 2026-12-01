import { View, StyleSheet } from 'react-native';

export default function BarraProgresso({ percentual, cor }) { // usada na Home e na Calculadora
  const largura = Math.min(percentual, 100); // nunca passa de 100% da largura
  return (
    <View style={estilos.fundo}> {/* fundo cinza */}
      <View style={[estilos.preenchido, { width: `${largura}%`, backgroundColor: cor }]} />
    </View>
  );
}

const estilos = StyleSheet.create({
  fundo: { height: 8, backgroundColor: '#e0e0e0', borderRadius: 4, overflow: 'hidden', marginTop: 6 },
  preenchido: { height: '100%' },
});
