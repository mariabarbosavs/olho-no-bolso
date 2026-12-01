import { View, ActivityIndicator } from 'react-native';
import { useFinancas } from '../context/FinancasContext';
import LoginScreen from '../screens/LoginScreen';
import Tabs from './Tabs';

// Decide o que mostrar: carregando, login ou o app
export default function Rotas() {
  const { carregando, logado } = useFinancas(); // vem do contexto

  if (carregando) { // ainda lendo os dados do celular
    return (
      <View style={{ flex: 1, justifyContent: 'center' }}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return logado ? <Tabs /> : <LoginScreen />; // sem rota de login: só troca o que aparece
}
