import { useState } from 'react';
import { View, Text, TextInput, Pressable, ScrollView, StyleSheet, Alert, KeyboardAvoidingView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFinancas } from '../context/FinancasContext';
import {
  AREAS, CATEGORIAS, PLANOS, PLANO_PADRAO, CORES_STATUS, CORES_TEXTO_STATUS, NOME_STATUS,
  percentuaisDoPlano, percentualCategoria, tetoCategoria,
  gastosDoMes, gastosDaCategoria, somar, statusUso,
} from '../utils/tetos';
import { parcelaNoMes } from '../utils/gastos';
import { entradasDoMes } from '../utils/entradas';
import { formatarReais, formatarPercentual } from '../utils/formato';
import BarraProgresso from '../components/BarraProgresso';
import BotaoOpcao from '../components/BotaoOpcao';
import Logo from '../components/Logo';

const NOME_TIPO = { fixo: 'fixo', parcelado: 'parcelado', variavel: 'variável' };

export default function CalculadoraScreen({ navigation }) { // navigation vem do Tab Navigator
  const { perfil, gastos, entradas, salvarPlano } = useFinancas();
  const [editandoPersonalizado, setEditandoPersonalizado] = useState(false); // mostra os 3 campos de %
  const [campos, setCampos] = useState({ necessidades: '', estilo: '', futuro: '' }); // % digitados, ainda texto
  const [abertas, setAbertas] = useState({}); // categorias com a lista de gastos aberta, ex.: { moradia: true }

  const renda = somar(entradasDoMes(entradas)); // base de todos os tetos
  const planoAtual = PLANOS[perfil.plano] ? perfil.plano : PLANO_PADRAO;
  const percentuais = percentuaisDoPlano(perfil); // ex.: { necessidades: 50, estilo: 30, futuro: 20 }
  const doMes = gastosDoMes(gastos); // só o que conta neste mês
  const planoMarcado = editandoPersonalizado ? 'personalizado' : planoAtual; // botão aceso

  async function escolherPlano(id) {
    if (id === 'personalizado') { // abre os campos já com os % de agora
      setCampos({
        necessidades: String(percentuais.necessidades),
        estilo: String(percentuais.estilo),
        futuro: String(percentuais.futuro),
      });
      setEditandoPersonalizado(true);
      return;
    }
    setEditandoPersonalizado(false);
    await salvarPlano(id); // Equilibrado e Orçamento apertado já têm os % prontos
  }

  async function salvarPersonalizado() {
    const r = await salvarPlano('personalizado', campos); // valida: inteiros, mínimo 1% e soma 100
    if (!r.ok) {
      Alert.alert('Atenção', r.erro);
      return;
    }
    setEditandoPersonalizado(false);
  }

  function alternarCategoria(id) { // toque abre/fecha a lista de gastos da categoria
    setAbertas((atual) => ({ ...atual, [id]: !atual[id] }));
  }

  return (
    <SafeAreaView style={estilos.tela}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">{/* Android edge-to-edge: a tela não encolhe sozinha com o teclado */}
      <ScrollView contentContainerStyle={estilos.conteudo} keyboardShouldPersistTaps="handled">
        <View style={estilos.topo}>{/* Voltar à esquerda, logo no canto */}
          <Pressable onPress={() => navigation.navigate('Home')}>
            <Text style={estilos.voltar}>‹ Voltar</Text>
          </Pressable>
          <Logo />
        </View>
        <Text style={estilos.titulo}>Calculadora de Tetos</Text>

        <View style={estilos.cartao}>
          <Text>Entradas do mês</Text>
          <Text style={estilos.renda}>{formatarReais(renda)}</Text>

          <Text style={estilos.rotulo}>Plano de divisão</Text>
          <View style={estilos.opcoes}>
            {Object.entries(PLANOS).map(([id, plano]) => (
              <BotaoOpcao key={id} texto={plano.nome} ativo={planoMarcado === id} onPress={() => escolherPlano(id)} />
            ))}
          </View>

          {editandoPersonalizado ? ( // 3 campos, um por área
            <View>
              {AREAS.map((area) => (
                <View key={area.id} style={[estilos.linha, estilos.campoLinha]}>
                  <Text>{area.nome} (%)</Text>
                  <TextInput
                    style={estilos.input}
                    placeholderTextColor="#9e9e9e" placeholder={area.nome}
                    keyboardType="number-pad"
                    value={campos[area.id]}
                    onChangeText={(texto) => setCampos({ ...campos, [area.id]: texto })}
                  />
                </View>
              ))}
              <Text style={estilos.dica}>Os três precisam somar 100%.</Text>
              <Pressable style={estilos.botao} onPress={salvarPersonalizado}>
                <Text style={estilos.botaoTexto}>Salvar percentuais</Text>
              </Pressable>
            </View>
          ) : (
            <Text style={estilos.dica}>
              {percentuais.necessidades}% básico · {percentuais.estilo}% estilo de vida · {percentuais.futuro}% futuro
            </Text>
          )}
        </View>

        {renda <= 0 ? ( // sem entradas não tem como calcular
          <Text style={estilos.vazio}>Cadastre suas entradas na tela de Gastos para ver os tetos.</Text>
        ) : (
          AREAS.map((area) => { // um cartão por área
            const pctArea = percentuais[area.id];
            const categorias = CATEGORIAS.filter((c) => c.area === area.id); // categorias dessa área
            return (
              <View key={area.id} style={estilos.cartao}>
                <View style={estilos.linha}>
                  <Text style={estilos.subtitulo}>{area.nome} ({pctArea}%)</Text>
                  <Text style={estilos.subtitulo}>{formatarReais((renda * pctArea) / 100)}</Text>
                </View>

                {categorias.map((c) => { // uma linha por categoria
                  const teto = tetoCategoria(renda, percentuais, c.id);
                  const lista = gastosDaCategoria(doMes, c.id); // gastos do mês nessa categoria
                  const gasto = somar(lista);
                  const pct = teto > 0 ? Math.round((gasto / teto) * 100) : 0; // evita dividir por zero
                  const status = statusUso(pct); // ok / atencao / acima
                  const aberta = !!abertas[c.id];
                  return (
                    <Pressable key={c.id} style={estilos.categoria} onPress={() => alternarCategoria(c.id)}>
                      <View style={estilos.linha}>
                        <Text>{aberta ? '▾' : '▸'} {c.nome} ({formatarPercentual(percentualCategoria(percentuais, c.id))})</Text>
                        <Text>{formatarReais(teto)}</Text>
                      </View>
                      {gasto > 0 && ( // barra só se tiver gasto
                        <>
                          <BarraProgresso percentual={pct} cor={CORES_STATUS[status]} />
                          <Text style={[estilos.detalhe, { color: CORES_TEXTO_STATUS[status] }]}>
                            Gasto: {formatarReais(gasto)} · {pct}% · {NOME_STATUS[status]}
                          </Text>
                        </>
                      )}
                      {aberta && ( // lista dos gastos que somam nessa categoria
                        <View style={estilos.listaGastos}>
                          {lista.length === 0 ? (
                            <Text style={estilos.dica}>Nenhum gasto nesta categoria este mês.</Text>
                          ) : (
                            lista.map((g) => (
                              <View key={g.id} style={[estilos.linha, estilos.itemGasto]}>
                                <Text style={estilos.itemDescricao} numberOfLines={1}>
                                  {g.descricao}
                                  {g.tipo === 'parcelado' ? ` ${parcelaNoMes(g)}/${g.totalParcelas}` : ''}
                                  <Text style={estilos.dica}> · {NOME_TIPO[g.tipo]}</Text>
                                </Text>
                                <Text>{formatarReais(g.valor)}</Text>
                              </View>
                            ))
                          )}
                        </View>
                      )}
                    </Pressable>
                  );
                })}
              </View>
            );
          })
        )}

        <Text style={estilos.legenda}>Toque numa categoria para ver os gastos</Text>
        <Text style={estilos.legenda}>OK até 80% · Atenção de 80% a 100% · Acima do teto</Text>
      </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  tela: { flex: 1, backgroundColor: '#f5f5f5' },
  conteudo: { padding: 16, paddingBottom: 40 },
  topo: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  voltar: { color: '#1b5e20', fontSize: 16 },
  titulo: { fontSize: 24, fontWeight: '700', marginBottom: 12 },
  cartao: { backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 12 },
  renda: { fontSize: 22, fontWeight: '700', marginVertical: 4 },
  rotulo: { marginTop: 12, marginBottom: 6, fontWeight: '600' },
  opcoes: { flexDirection: 'row', flexWrap: 'wrap' },
  campoLinha: { alignItems: 'center', marginTop: 8 },
  input: { borderWidth: 1, borderColor: '#e0e0e0', borderRadius: 8, padding: 8, width: 80, textAlign: 'center' },
  dica: { fontSize: 12, color: '#757575', marginTop: 6 },
  botao: { backgroundColor: '#1b5e20', borderRadius: 8, padding: 12, alignItems: 'center', marginTop: 12 },
  botaoTexto: { color: '#fff', fontWeight: '700' },
  vazio: { textAlign: 'center', color: '#757575', marginVertical: 24 },
  linha: { flexDirection: 'row', justifyContent: 'space-between' },
  subtitulo: { fontSize: 16, fontWeight: '600', marginBottom: 8 },
  categoria: { paddingVertical: 8, borderTopWidth: 1, borderTopColor: '#eee' },
  detalhe: { fontSize: 12, marginTop: 4 },
  listaGastos: { marginTop: 8, paddingLeft: 12, borderLeftWidth: 2, borderLeftColor: '#eee' },
  itemGasto: { paddingVertical: 4 },
  itemDescricao: { flex: 1, marginRight: 8 },
  legenda: { fontSize: 12, color: '#757575', textAlign: 'center' },
});
