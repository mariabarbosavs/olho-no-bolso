import { Pressable, Text, StyleSheet } from 'react-native';

export default function BotaoOpcao({ texto, ativo, onPress }) { // botão de escolha (tipo e categoria)
  return (
    <Pressable onPress={onPress} style={[estilos.opcao, ativo && estilos.ativa]}>
      <Text style={ativo ? estilos.textoAtivo : estilos.texto}>{texto}</Text>
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  opcao: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#bdbdbd',
    marginRight: 8,
    marginBottom: 8,
  },
  ativa: { backgroundColor: '#1b5e20', borderColor: '#1b5e20' },
  texto: { color: '#333' },
  textoAtivo: { color: '#fff', fontWeight: '600' },
});
