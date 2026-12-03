import { useEffect, useRef, useState } from 'react';
import { View, Text, TextInput, Pressable, ScrollView, StyleSheet, Alert, KeyboardAvoidingView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFinancas } from '../context/FinancasContext';
import { CATEGORIAS, gastosDoMes, somar } from '../utils/tetos';
import { parcelaNoMes } from '../utils/gastos';
import { TIPOS_ENTRADA, entradasDoMes, nomeTipoEntrada } from '../utils/entradas';
import { formatarReais } from '../utils/formato';
import BotaoOpcao from '../components/BotaoOpcao';
import Logo from '../components/Logo';

const TIPOS = [ // os 3 grupos da lista
  { id: 'fixo', nome: 'Fixo', titulo: 'Fixos' },
  { id: 'parcelado', nome: 'Parcelado', titulo: 'Parcelados' },
  { id: 'variavel', nome: 'Variável', titulo: 'Variáveis' },
];

export default function GastosScreen({ route }) { // route.params.modo vem dos atalhos da Home
  const {
    gastos, adicionarGasto, editarGasto, removerGasto,
    entradas, adicionarEntrada, editarEntrada, removerEntrada,
  } = useFinancas(); // dados e funções vêm do contexto
  const scrollRef = useRef(null); // pra rolar até o formulário
  const valorRef = useRef(null); // foco no próximo campo pelo Enter do teclado
  const totalParcelasRef = useRef(null);
  const [modo, setModo] = useState(route?.params?.modo === 'entrada' ? 'entrada' : 'gasto'); // o que o formulário lança
  const [editandoId, setEditandoId] = useState(null); // null = registro novo, id = editando
  const salvandoRef = useRef(false); // trava contra toque duplo em Salvar
  const [descricao, setDescricao] = useState(''); // campos do formulário
  const [valor, setValor] = useState('');
  const [tipo, setTipo] = useState('variavel'); // já começa em variável
  const [categoria, setCategoria] = useState('alimentacao');
  const [parcelaAtual, setParcelaAtual] = useState('');
  const [totalParcelas, setTotalParcelas] = useState('');
  const [tipoEntrada, setTipoEntrada] = useState('salario'); // campos só da entrada
  const [recorrente, setRecorrente] = useState(true); // repete todo mês?

  const doMes = gastosDoMes(gastos); // só os que contam neste mês
  const entradasMes = entradasDoMes(entradas);

  // veio da Home por "+ Novo gasto" ou pelo cartão de entradas: troca o formulário
  useEffect(() => {
    if (route?.params?.modo) trocarModo(route.params.modo);
  }, [route?.params]); // eslint-disable-line react-hooks/exhaustive-deps

  function limparFormulario() { // volta pro modo novo registro
    setEditandoId(null);
    setDescricao('');
    setValor('');
    setParcelaAtual('');
    setTotalParcelas('');
  }

  function trocarModo(novo) { // Gasto <-> Entrada
    if (novo !== modo) limparFormulario(); // não leva uma edição pela metade pro outro modo
    setModo(novo);
  }

  function comecarEdicaoEntrada(e) {
    setModo('entrada');
    setEditandoId(e.id);
    setDescricao(e.descricao);
    setValor(String(e.valor).replace('.', ','));
    setTipoEntrada(e.tipo);
    setRecorrente(e.recorrente);
    scrollRef.current?.scrollToEnd({ animated: true });
  }

  // tocou num gasto da lista: joga os dados dele no formulário
  function comecarEdicao(g) {
    setModo('gasto');
    setEditandoId(g.id);
    setDescricao(g.descricao);
    setValor(String(g.valor).replace('.', ',')); // 220.5 -> "220,5"
    setTipo(g.tipo);
    setCategoria(g.categoria || 'alimentacao');
    setParcelaAtual(g.tipo === 'parcelado' ? String(parcelaNoMes(g)) : ''); // parcela de agora, não a do cadastro
    setTotalParcelas(g.totalParcelas ? String(g.totalParcelas) : '');
    scrollRef.current?.scrollToEnd({ animated: true }); // o formulário fica no fim da tela
  }

  async function salvar() {
    if (salvandoRef.current) return; // já está salvando
    salvandoRef.current = true;
    let r;
    if (modo === 'entrada') {
      const dados = { descricao, valor, tipo: tipoEntrada, recorrente };
      r = editandoId ? await editarEntrada(editandoId, dados) : await adicionarEntrada(dados);
    } else {
      const dados = { descricao, valor, tipo, categoria, parcelaAtual, totalParcelas };
      r = editandoId ? await editarGasto(editandoId, dados) : await adicionarGasto(dados); // mesmo botão pra novo e edição
    }
    salvandoRef.current = false;
    if (!r.ok) { // validação recusou
      Alert.alert('Atenção', r.erro);
      return;
    }
    limparFormulario();
  }

  function confirmarExclusao(item, ehEntrada = false) {
    Alert.alert(ehEntrada ? 'Excluir entrada' : 'Excluir gasto', `Excluir "${item.descricao}"?`, [ // pede confirmação antes
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Excluir',
        style: 'destructive',
        onPress: () => {
          if (item.id === editandoId) limparFormulario(); // não deixa editar um registro apagado
          if (ehEntrada) removerEntrada(item.id);
          else removerGasto(item.id);
        },
      },
    ]);
  }

  const tituloFormulario = modo === 'entrada'
    ? (editandoId ? 'Editar entrada' : 'Nova entrada')
    : (editandoId ? 'Editar gasto' : 'Novo gasto');

  return (
    <SafeAreaView style={estilos.tela}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">{/* Android edge-to-edge: a tela não encolhe sozinha com o teclado */}
      <ScrollView ref={scrollRef} contentContainerStyle={estilos.conteudo} keyboardShouldPersistTaps="handled">
        <View style={estilos.cabecalho}>
          <Text style={estilos.titulo}>Gastos e entradas</Text>
          <Logo />
        </View>
        <Text style={estilos.dica}>Toque num item para editar. Segure para excluir.</Text>
        <Text style={estilos.total}>
          Entradas: {formatarReais(somar(entradasMes))} · Gastos: {formatarReais(somar(doMes))}
        </Text>

        <View style={estilos.cartao}>
          <View style={estilos.linha}>
            <Text style={estilos.subtitulo}>Entradas</Text>
            <Text style={estilos.subtitulo}>{formatarReais(somar(entradasMes))}</Text>
          </View>
          {entradasMes.length === 0 && <Text style={estilos.vazio}>Nenhuma entrada</Text>}
          {entradasMes.map((e) => (
            <Pressable
              key={e.id}
              onPress={() => comecarEdicaoEntrada(e)}
              onLongPress={() => confirmarExclusao(e, true)}
              style={[estilos.linha, e.id === editandoId && estilos.linhaEditando]}
            >
              <Text>
                {e.descricao}
                <Text style={estilos.detalhe}> · {nomeTipoEntrada(e.tipo)}{e.recorrente ? ', todo mês' : ''}</Text>
              </Text>
              <Text>{formatarReais(e.valor)}</Text>
            </Pressable>
          ))}
        </View>

        {TIPOS.map((t) => { // um cartão por tipo
          const lista = doMes.filter((g) => g.tipo === t.id); // gastos desse tipo
          return (
            <View key={t.id} style={estilos.cartao}>
              <View style={estilos.linha}>
                <Text style={estilos.subtitulo}>{t.titulo}</Text>
                <Text style={estilos.subtitulo}>{formatarReais(somar(lista))}</Text>
              </View>
              {lista.length === 0 && <Text style={estilos.vazio}>Nenhum gasto</Text>}{/* grupo vazio */}
              {lista.map((g) => ( // tocar edita, segurar exclui
                <Pressable
                  key={g.id}
                  onPress={() => comecarEdicao(g)}
                  onLongPress={() => confirmarExclusao(g)}
                  style={[estilos.linha, g.id === editandoId && estilos.linhaEditando]}
                >
                  <Text>
                    {g.descricao}
                    {g.tipo === 'parcelado' ? ` ${parcelaNoMes(g)}/${g.totalParcelas}` : ''}{/* ex.: Celular 3/10 */}
                  </Text>
                  <Text>{formatarReais(g.valor)}</Text>
                </Pressable>
              ))}
            </View>
          );
        })}

        <View style={estilos.cartao}>
          <View style={estilos.opcoes}>
            <BotaoOpcao texto="Gasto" ativo={modo === 'gasto'} onPress={() => trocarModo('gasto')} />
            <BotaoOpcao texto="Entrada" ativo={modo === 'entrada'} onPress={() => trocarModo('entrada')} />
          </View>
          <Text style={estilos.subtitulo}>{tituloFormulario}</Text>
          <TextInput
            style={estilos.input}
            placeholderTextColor="#9e9e9e" placeholder="Descrição"
            value={descricao}
            onChangeText={setDescricao}
            returnKeyType="next" // Enter pula pro valor
            submitBehavior="submit"
            onSubmitEditing={() => valorRef.current?.focus()}
          />
          <TextInput
            ref={valorRef}
            style={estilos.input}
            placeholderTextColor="#9e9e9e" placeholder="Valor (R$)"
            keyboardType="decimal-pad"
            value={valor}
            onChangeText={setValor}
          />

          {modo === 'entrada' ? ( // campos da entrada
            <>
              <Text style={estilos.rotulo}>Tipo de entrada</Text>
              <View style={estilos.opcoes}>
                {TIPOS_ENTRADA.map((t) => (
                  <BotaoOpcao key={t.id} texto={t.nome} ativo={tipoEntrada === t.id} onPress={() => setTipoEntrada(t.id)} />
                ))}
              </View>
              <Text style={estilos.rotulo}>Frequência</Text>
              <View style={estilos.opcoes}>
                <BotaoOpcao texto="Todo mês" ativo={recorrente} onPress={() => setRecorrente(true)} />
                <BotaoOpcao texto="Só este mês" ativo={!recorrente} onPress={() => setRecorrente(false)} />
              </View>
            </>
          ) : ( // campos do gasto
            <>
              <Text style={estilos.rotulo}>Tipo</Text>
              <View style={estilos.opcoes}>
                {TIPOS.map((t) => ( // botões de tipo
                  <BotaoOpcao key={t.id} texto={t.nome} ativo={tipo === t.id} onPress={() => setTipo(t.id)} />
                ))}
              </View>

              {tipo === 'parcelado' && ( // campos de parcela só pra parcelado
                <View style={estilos.linha}>
                  <TextInput
                    style={[estilos.input, estilos.metade]}
                    placeholderTextColor="#9e9e9e" placeholder="Parcela atual"
                    keyboardType="number-pad"
                    value={parcelaAtual}
                    onChangeText={setParcelaAtual}
                    returnKeyType="next" // Enter pula pro total
                    submitBehavior="submit"
                    onSubmitEditing={() => totalParcelasRef.current?.focus()}
                  />
                  <TextInput
                    ref={totalParcelasRef}
                    style={[estilos.input, estilos.metade]}
                    placeholderTextColor="#9e9e9e" placeholder="Total de parcelas"
                    keyboardType="number-pad"
                    value={totalParcelas}
                    onChangeText={setTotalParcelas}
                  />
                </View>
              )}

              <Text style={estilos.rotulo}>Categoria</Text>
              <View style={estilos.opcoes}>
                {CATEGORIAS.map((c) => ( // botões de categoria
                  <BotaoOpcao key={c.id} texto={c.nome} ativo={categoria === c.id} onPress={() => setCategoria(c.id)} />
                ))}
              </View>
            </>
          )}

          <Pressable style={estilos.botao} onPress={salvar}>
            <Text style={estilos.botaoTexto}>
              {editandoId ? 'Salvar alteração' : modo === 'entrada' ? 'Salvar entrada' : 'Salvar gasto'}
            </Text>
          </Pressable>
          {editandoId && ( // cancelar só aparece editando
            <Pressable style={estilos.botaoSecundario} onPress={limparFormulario}>
              <Text style={estilos.botaoSecundarioTexto}>Cancelar edição</Text>
            </Pressable>
          )}
        </View>
      </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  tela: { flex: 1, backgroundColor: '#f5f5f5' },
  conteudo: { padding: 16, paddingBottom: 40 },
  cabecalho: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, // título à esquerda, logo no canto
  titulo: { fontSize: 24, fontWeight: '700' },
  dica: { color: '#757575', fontSize: 12, marginTop: 2 },
  linhaEditando: { backgroundColor: '#e8f5e9', borderRadius: 6 },
  botaoSecundario: { borderRadius: 8, padding: 12, alignItems: 'center', marginTop: 8, borderWidth: 1, borderColor: '#1b5e20' },
  botaoSecundarioTexto: { color: '#1b5e20', fontWeight: '700' },
  total: { fontSize: 16, marginTop: 4, marginBottom: 12 },
  cartao: { backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 12 },
  linha: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 },
  subtitulo: { fontSize: 16, fontWeight: '600' },
  vazio: { color: '#9e9e9e' },
  detalhe: { fontSize: 12, color: '#757575' },
  input: { borderWidth: 1, borderColor: '#e0e0e0', borderRadius: 8, padding: 10, marginTop: 8 },
  metade: { width: '48%' },
  rotulo: { marginTop: 12, marginBottom: 6, fontWeight: '600' },
  opcoes: { flexDirection: 'row', flexWrap: 'wrap' },
  botao: { backgroundColor: '#1b5e20', borderRadius: 8, padding: 14, alignItems: 'center', marginTop: 12 },
  botaoTexto: { color: '#fff', fontWeight: '700' },
});
