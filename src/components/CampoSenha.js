import { useState } from 'react';
import { View, TextInput, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

// campo de senha com o "olhinho" pra mostrar/esconder. Aceita as mesmas props do TextInput.
export default function CampoSenha({ ref, style, ...props }) {
  const [visivel, setVisivel] = useState(false);
  const { marginTop, marginBottom, ...estiloCampo } = StyleSheet.flatten(style) ?? {}; // margem vai pra caixa, o resto pro campo

  return (
    <View style={{ marginTop, marginBottom }}>
      <TextInput
        ref={ref}
        {...props}
        style={[estiloCampo, estilos.campo]}
        secureTextEntry={!visivel} // escondido = bolinhas no lugar das letras
        autoCapitalize="none"
        autoCorrect={false}
      />
      <Pressable
        style={estilos.olho}
        onPress={() => setVisivel((v) => !v)}
        hitSlop={8}
        accessibilityLabel={visivel ? 'Esconder senha' : 'Mostrar senha'}
      >
        <Ionicons name={visivel ? 'eye-off-outline' : 'eye-outline'} size={22} color="#757575" />
      </Pressable>
    </View>
  );
}

const estilos = StyleSheet.create({
  campo: { paddingRight: 48, color: '#212121' }, // espaço pro olho não ficar em cima do texto
  olho: { position: 'absolute', right: 12, top: 0, bottom: 0, justifyContent: 'center' },
});
