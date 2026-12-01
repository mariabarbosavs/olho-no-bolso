import { NavigationContainer } from '@react-navigation/native'; // guarda em qual tela o usuário está
import { SafeAreaProvider } from 'react-native-safe-area-context'; // notch / barra do celular
import { StatusBar } from 'expo-status-bar';
import { FinancasProvider } from './src/context/FinancasContext'; // nosso contexto com os dados
import Rotas from './src/navigation/Rotas';

export default function App() { // só junta as peças do app
  return (
    <SafeAreaProvider>
      <FinancasProvider> {/* fica por fora pra todas as telas (até o login) acessarem os dados */}
        <NavigationContainer>
          <Rotas /> {/* decide entre login e abas */}
          <StatusBar style="dark" /> {/* ícones da barra de cima escuros */}
        </NavigationContainer>
      </FinancasProvider>
    </SafeAreaProvider>
  );
}
