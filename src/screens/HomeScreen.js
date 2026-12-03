import { useState } from 'react';
import {
  View, Text, TextInput, Pressable, ScrollView, Modal, ActivityIndicator, StyleSheet, Alert, KeyboardAvoidingView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFinancas } from '../context/FinancasContext';
import {
  CATEGORIAS, PLANOS, PLANO_PADRAO, CORES_STATUS, CORES_TEXTO_STATUS, percentuaisDoPlano, tetoCategoria,
  gastosDoMes, gastoPorCategoria, somar, statusUso,
} from '../utils/tetos';
import { entradasDoMes } from '../utils/entradas';
import { formatarReais } from '../utils/formato';
import BarraProgresso from '../components/BarraProgresso';
import Logo from '../components/Logo';

const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', // getMonth() vai de 0 a 11
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];

export default function HomeScreen({ navigation }) {
  const { perfil, gastos, entradas, carregando, salvarPerfil, sair } = useFinancas(); // dados do contexto
  const [editando, setEditando] = useState(false); // modal do nome aberto ou não
  const [nome, setNome] = useState('');

  if (carregando) {
    return (
      <SafeAreaView style={[estilos.tela, estilos.centro]}>
        <ActivityIndicator size="large" />
      </SafeAreaView>
    );
  }

  // daqui pra baixo é tudo calculado, nada em estado
  const renda = somar(entradasDoMes(entradas)); // tudo o que entrou no mês
  const percentuais = percentuaisDoPlano(perfil); // % de cada área no plano escolhido
  const nomePlano = PLANOS[perfil.plano]?.nome || PLANOS[PLANO_PADRAO].nome;
  const doMes = gastosDoMes(gastos);
  const comprometido = somar(doMes); // total gasto no mês
  const disponivel = renda - comprometido;
  const pctComprometido = renda > 0 ? Math.round((comprometido / renda) * 100) : 0; // evita dividir por zero

  const porTipo = { // cartões do fim da tela
    fixo: somar(doMes.filter((g) => g.tipo === 'fixo')),
    parcelado: somar(doMes.filter((g) => g.tipo === 'parcelado')),
    variavel: somar(doMes.filter((g) => g.tipo === 'variavel')),
  };

  const alertas = renda > 0 // categorias com 80% ou mais do teto
    ? CATEGORIAS.map((c) => {
        const teto = tetoCategoria(renda, percentuais, c.id);
        const gasto = gastoPorCategoria(doMes, c.id);
        return { ...c, teto, gasto, pct: Math.round((gasto / teto) * 100) }; // categoria + os números dela
      })
        .filter((c) => c.pct >= 80) // só as perto do limite
        .sort((a, b) => b.pct - a.pct) // maior primeiro
    : [];

  function abrirPerfil() { // toque no "Olá"
    setNome(perfil.nome);
    setEditando(true);
  }

  async function salvar() {
    if (!nome.trim()) {
      Alert.alert('Atenção', 'Informe seu nome.');
      return;
    }
    await salvarPerfil({ ...perfil, nome: nome.trim() }); // mantém o plano
    setEditando(false);
  }

  return (
    <SafeAreaView style={estilos.tela}>
      <ScrollView contentContainerStyle={estilos.conteudo}>
        <Logo style={estilos.logo} />{/* canto superior direito, em cima do Sair */}
        <View style={estilos.linha}>
          <Pressable onPress={abrirPerfil}>
            <Text style={estilos.ola}>Olá{perfil.nome ? `, ${perfil.nome}` : ''} · editar</Text>
          </Pressable>
          <Pressable onPress={sair}>{/* volta pro login */}
            <Text style={estilos.sair}>Sair</Text>
          </Pressable>
        </View>
        <Text style={estilos.titulo}>Olho no Bolso</Text>

        <Pressable
          style={estilos.cartao}
          onPress={() => navigation.navigate('Gastos', { modo: 'entrada', em: Date.now() })} // abre o formulário já em "Entrada"
        >
          <Text style={estilos.rotulo}>Entradas do mês · toque para adicionar</Text>
          {renda > 0 ? ( // ainda sem entradas mostra o aviso
            <View style={estilos.linha}>
              <Text style={estilos.valorGrande}>{formatarReais(renda)}</Text>
              <Text>Plano {nomePlano}</Text>
            </View>
          ) : (
            <Text style={estilos.aviso}>Cadastre suas entradas para começar</Text>
          )}
        </Pressable>

        <View style={estilos.cartao}>
          <Text style={estilos.rotulo}>Seu mês atual · {MESES[new Date().getMonth()]}</Text>
          <Text style={estilos.valorGrande}>{pctComprometido}% comprometido</Text>
          <BarraProgresso
            percentual={pctComprometido}
            cor={CORES_STATUS[statusUso(pctComprometido)]}
          />
          <View style={[estilos.linha, estilos.espaco]}>
            <View>
              <Text style={estilos.pequeno}>Comprometido</Text>
              <Text style={estilos.negrito}>{formatarReais(comprometido)}</Text>
            </View>
            <View style={estilos.direita}>
              <Text style={estilos.pequeno}>Disponível</Text>
              <Text style={estilos.negrito}>{formatarReais(disponivel)}</Text>
            </View>
          </View>
        </View>

        {alertas.length > 0 && ( // só mostra o cartão se tiver alerta
          <View style={estilos.cartao}>
            <Text style={estilos.rotulo}>Alertas acima de 80%</Text>
            {alertas.map((a) => (
              <View key={a.id} style={estilos.espaco}>
                <View style={estilos.linha}>
                  <Text style={estilos.negrito}>{a.nome}</Text>
                  <Text style={{ color: CORES_TEXTO_STATUS[statusUso(a.pct)] }}>{a.pct}%</Text>
                </View>
                <BarraProgresso percentual={a.pct} cor={CORES_STATUS[statusUso(a.pct)]} />
                <Text style={estilos.pequeno}>{formatarReais(a.gasto)} de {formatarReais(a.teto)}</Text>
              </View>
            ))}
          </View>
        )}

        <View style={[estilos.linha, estilos.tipos]}>
          <CardTipo titulo="Fixos" valor={porTipo.fixo} />
          <CardTipo titulo="Parcelas" valor={porTipo.parcelado} />
          <CardTipo titulo="Variáveis" valor={porTipo.variavel} />
        </View>

        <View style={estilos.linha}>
          <Pressable style={[estilos.botao, estilos.metade]} onPress={() => navigation.navigate('Gastos', { modo: 'gasto', em: Date.now() })}>
            <Text style={estilos.botaoTexto}>+ Novo gasto</Text>
          </Pressable>
          <Pressable
            style={[estilos.botao, estilos.botaoSecundario, estilos.metade]}
            onPress={() => navigation.navigate('Calculadora')}
          >
            <Text style={estilos.botaoTextoSecundario}>Calculadora</Text>
          </Pressable>
        </View>
      </ScrollView>

      <Modal visible={editando} transparent animationType="slide" onRequestClose={() => setEditando(false)}>
        <KeyboardAvoidingView style={estilos.fundoModal} behavior="padding">{/* sobe o cartão junto com o teclado */}
          <View style={estilos.modal}>
            <Text style={estilos.subtitulo}>Seu nome</Text>
            <TextInput style={estilos.input} placeholderTextColor="#9e9e9e" placeholder="Nome" value={nome} onChangeText={setNome} />
            <Pressable style={estilos.botao} onPress={salvar}>
              <Text style={estilos.botaoTexto}>Salvar</Text>
            </Pressable>
            <Pressable onPress={() => setEditando(false)}>
              <Text style={estilos.cancelar}>Cancelar</Text>
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

function CardTipo({ titulo, valor }) { // cartãozinho de total por tipo
  return (
    <View style={estilos.cardTipo}>
      <Text style={estilos.pequeno}>{titulo}</Text>
      <Text style={estilos.negrito}>{formatarReais(valor)}</Text>
    </View>
  );
}

const estilos = StyleSheet.create({
  tela: { flex: 1, backgroundColor: '#f5f5f5' },
  centro: { justifyContent: 'center', alignItems: 'center' },
  conteudo: { padding: 16, paddingBottom: 40 },
  ola: { color: '#757575' },
  logo: { alignSelf: 'flex-end', marginBottom: 4 },
  titulo: { fontSize: 24, fontWeight: '700', marginBottom: 12 },
  cartao: { backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 12 },
  rotulo: { color: '#757575', marginBottom: 6 },
  valorGrande: { fontSize: 20, fontWeight: '700' },
  aviso: { color: '#1b5e20', fontWeight: '600' },
  linha: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  espaco: { marginTop: 10 },
  direita: { alignItems: 'flex-end' },
  negrito: { fontWeight: '600' },
  pequeno: { fontSize: 12, color: '#757575' },
  tipos: { marginBottom: 12 },
  cardTipo: { backgroundColor: '#fff', borderRadius: 12, padding: 12, width: '31%' },
  metade: { width: '48%' },
  botao: { backgroundColor: '#1b5e20', borderRadius: 8, padding: 14, alignItems: 'center', marginTop: 12 },
  botaoSecundario: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#1b5e20' },
  botaoTexto: { color: '#fff', fontWeight: '700' },
  botaoTextoSecundario: { color: '#1b5e20', fontWeight: '700' },
  fundoModal: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.4)' },
  modal: { backgroundColor: '#fff', padding: 24, borderTopLeftRadius: 16, borderTopRightRadius: 16 },
  subtitulo: { fontSize: 18, fontWeight: '700' },
  input: { borderWidth: 1, borderColor: '#e0e0e0', borderRadius: 8, padding: 10, marginTop: 10 },
  cancelar: { textAlign: 'center', marginTop: 14, color: '#757575' },
  sair: { color: '#c62828', fontWeight: '600' },
});
