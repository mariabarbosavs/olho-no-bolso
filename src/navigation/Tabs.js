import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import HomeScreen from '../screens/HomeScreen';
import GastosScreen from '../screens/GastosScreen';
import CalculadoraScreen from '../screens/CalculadoraScreen';

const Tab = createBottomTabNavigator(); // barra de abas embaixo

const ICONES = { // nome da aba -> ícone do Ionicons
  Home: 'home',
  Gastos: 'list',
  Calculadora: 'calculator',
};

export default function Tabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({ // mesma config pra todas as abas
        headerShown: false, // cada tela já tem o próprio título
        tabBarHideOnKeyboard: true, // esconde as abas com o teclado aberto, sobra mais espaço
        tabBarActiveTintColor: '#1b5e20', // verde na aba selecionada
        tabBarIcon: ({ color, size }) => ( // escolhe o ícone pelo nome da rota
          <Ionicons name={ICONES[route.name]} size={size} color={color} />
        ),
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} />{/* o name é o que vai no navigation.navigate */}
      <Tab.Screen name="Gastos" component={GastosScreen} />
      <Tab.Screen name="Calculadora" component={CalculadoraScreen} />
    </Tab.Navigator>
  );
}
