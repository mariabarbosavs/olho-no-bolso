import { useRef, useState } from 'react';
import { View, Text, TextInput, Pressable, StyleSheet, KeyboardAvoidingView, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFinancas } from '../context/FinancasContext';
import Logo from '../components/Logo';
import CampoSenha from '../components/CampoSenha';

// a tela tem 3 modos: 'cadastro' (sem conta salva), 'entrar' e 'recuperar' (esqueci a senha)
export default function LoginScreen() {
  const { usuario, cadastrar, entrar, redefinirSenha } = useFinancas(); // tudo vem do contexto
  const [modo, setModo] = useState(usuario ? 'entrar' : 'cadastro'); // já tem conta? abre no entrar

  const [nome, setNome] = useState(''); // um estado pra cada campo
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [palavra, setPalavra] = useState('');
  const [confirmacao, setConfirmacao] = useState('');
  const [erro, setErro] = useState('');
  const [aviso, setAviso] = useState('');

  const campos = useRef({}); // input de cada campo, pra conseguir dar foco no próximo

  const contaSemPalavra = Boolean(usuario) && !usuario.resposta; // conta antiga, de antes da palavra de segurança

  function trocarModo(novo) { // limpa senha e mensagens ao trocar de modo
    setModo(novo);
    setErro('');
    setAviso('');
    setSenha('');
    setConfirmacao('');
    setPalavra('');
  }

  async function enviar() { // o mesmo botão serve pros 3 modos
    setErro('');
    setAviso('');
    if (!email.trim()) {
      setErro('Preencha o e-mail.');
      return;
    }

    if (modo === 'recuperar') {
      const r = await redefinirSenha(email, palavra, senha, confirmacao); // a regra fica no contexto
      if (!r.ok) {
        setErro(r.erro);
        return;
      }
      trocarModo('entrar'); // volta pro login já com o aviso
      setAviso('Senha alterada. Entre com a nova senha.');
      return;
    }

    if (!senha) {
      setErro('Preencha e-mail e senha.');
      return;
    }

    if (modo === 'cadastro') {
      if (!nome.trim()) {
        setErro('Preencha seu nome.');
        return;
      }
      if (senha.length < 4) {
        setErro('A senha precisa ter pelo menos 4 caracteres.');
        return;
      }
      if (!palavra.trim()) {
        setErro('Escolha uma palavra de segurança. Ela serve para recuperar a senha.');
        return;
      }
      await cadastrar(nome.trim(), email, senha, palavra); // depois disso o Rotas troca pras abas sozinho
    } else {
      const ok = await entrar(email, senha); // true ou false
      if (!ok) setErro('E-mail ou senha incorretos.');
    }
  }

  const titulos = { cadastro: 'Criar conta', entrar: 'Entrar', recuperar: 'Redefinir senha' }; // texto muda conforme o modo
  const botoes = { cadastro: 'Cadastrar e entrar', entrar: 'Entrar', recuperar: 'Salvar nova senha' };

  // ordem dos campos em cada modo: o "Enter" do teclado pula pro próximo, e no último envia
  const ordem = {
    cadastro: ['nome', 'email', 'senha', 'palavra'],
    entrar: ['email', 'senha'],
    recuperar: ['email', 'palavra', 'senha', 'confirmacao'],
  }[modo];

  function teclado(campo) { // props de teclado de cada campo (o Enter fica no avancar)
    const ultimo = campo === ordem[ordem.length - 1];
    if (ultimo) return { returnKeyType: 'done' };
    return { returnKeyType: 'next', submitBehavior: 'submit' }; // não fecha o teclado entre um campo e outro
  }

  function avancar(campo) { // Enter: foca o próximo campo ou envia no último
    const proximo = ordem[ordem.indexOf(campo) + 1];
    if (proximo) campos.current[proximo]?.focus();
    else enviar();
  }

  return (
    <SafeAreaView style={estilos.tela}>
      <KeyboardAvoidingView
        style={estilos.tela}
        behavior="padding" // Android edge-to-edge: sem behavior o teclado tampa os campos
      >
        <ScrollView contentContainerStyle={estilos.centro} keyboardShouldPersistTaps="handled">{/* rola se o cadastro não couber acima do teclado */}
        <Logo tamanho={88} style={estilos.logoImagem} />
        <Text style={estilos.logo}>Olho no Bolso</Text>
        <Text style={estilos.slogan}>Seu salário, sob controle.</Text>

        <View style={estilos.cartao}>
          <Text style={estilos.titulo}>{titulos[modo]}</Text>
          {modo === 'entrar' && <Text style={estilos.ola}>Olá de novo, {usuario.nome}!</Text>}{/* só no modo entrar */}

          {modo === 'cadastro' && ( // nome só no cadastro
            <TextInput
              ref={(input) => { campos.current.nome = input; }}
              style={estilos.input}
              placeholderTextColor="#9e9e9e" placeholder="Nome"
              value={nome}
              onChangeText={setNome}
              {...teclado('nome')}
              onSubmitEditing={() => avancar('nome')}
            />
          )}
          <TextInput
            ref={(input) => { campos.current.email = input; }}
            style={estilos.input}
            placeholderTextColor="#9e9e9e" placeholder="E-mail"
            keyboardType="email-address"
            autoCapitalize="none"
            value={email}
            onChangeText={setEmail}
            {...teclado('email')}
            onSubmitEditing={() => avancar('email')}
          />
          {modo === 'recuperar' && ( // campos extras do esqueci a senha
            <TextInput
              ref={(input) => { campos.current.palavra = input; }}
              style={estilos.input}
              placeholderTextColor="#9e9e9e" placeholder="Palavra de segurança"
              autoCapitalize="none"
              value={palavra}
              onChangeText={setPalavra}
              {...teclado('palavra')}
              onSubmitEditing={() => avancar('palavra')}
            />
          )}
          <CampoSenha
            ref={(input) => { campos.current.senha = input; }}
            style={estilos.input}
            placeholderTextColor="#9e9e9e" placeholder={modo === 'recuperar' ? 'Nova senha' : 'Senha'}
            value={senha}
            onChangeText={setSenha}
            {...teclado('senha')}
            onSubmitEditing={() => avancar('senha')}
          />
          {modo === 'recuperar' && (
            <CampoSenha
              ref={(input) => { campos.current.confirmacao = input; }}
              style={estilos.input}
              placeholderTextColor="#9e9e9e" placeholder="Confirmar nova senha"
              value={confirmacao}
              onChangeText={setConfirmacao}
              {...teclado('confirmacao')}
              onSubmitEditing={() => avancar('confirmacao')}
            />
          )}
          {modo === 'cadastro' && (
            <>
              <TextInput
                ref={(input) => { campos.current.palavra = input; }}
                style={estilos.input}
                placeholderTextColor="#9e9e9e" placeholder="Palavra de segurança"
                autoCapitalize="none"
                value={palavra}
                onChangeText={setPalavra}
                {...teclado('palavra')}
                onSubmitEditing={() => avancar('palavra')}
              />
              <Text style={estilos.dica}>Ex.: nome do primeiro pet. Serve para recuperar a senha.</Text>
            </>
          )}

          {erro ? <Text style={estilos.erro}>{erro}</Text> : null}{/* mensagem vermelha */}
          {aviso ? <Text style={estilos.aviso}>{aviso}</Text> : null}{/* mensagem verde */}

          <Pressable style={estilos.botao} onPress={enviar}>
            <Text style={estilos.botaoTexto}>{botoes[modo]}</Text>
          </Pressable>

          {modo === 'entrar' && ( // link do esqueci a senha
            <Pressable onPress={() => trocarModo('recuperar')}>
              <Text style={estilos.link}>Esqueci a senha</Text>
            </Pressable>
          )}
          {modo === 'recuperar' && contaSemPalavra && ( // só aparece pra conta antiga
            <Pressable onPress={() => trocarModo('cadastro')}>
              <Text style={estilos.link}>Criar nova conta (os gastos salvos continuam)</Text>
            </Pressable>
          )}
          {modo !== 'entrar' && usuario && (
            <Pressable onPress={() => trocarModo('entrar')}>
              <Text style={estilos.link}>Voltar ao login</Text>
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
  centro: { flexGrow: 1, justifyContent: 'center', padding: 24 },
  logoImagem: { alignSelf: 'center', marginBottom: 12 },
  logo: { fontSize: 32, fontWeight: '800', color: '#1b5e20', textAlign: 'center' },
  slogan: { textAlign: 'center', color: '#757575', marginBottom: 24 },
  cartao: { backgroundColor: '#fff', borderRadius: 12, padding: 20 },
  titulo: { fontSize: 20, fontWeight: '700' },
  ola: { color: '#757575', marginTop: 4 },
  input: { borderWidth: 1, borderColor: '#e0e0e0', borderRadius: 8, padding: 12, marginTop: 12 },
  dica: { color: '#757575', fontSize: 12, marginTop: 4 },
  erro: { color: '#c62828', marginTop: 10 },
  aviso: { color: '#1b5e20', marginTop: 10 },
  botao: { backgroundColor: '#1b5e20', borderRadius: 8, padding: 14, alignItems: 'center', marginTop: 16 },
  botaoTexto: { color: '#fff', fontWeight: '700' },
  link: { color: '#1b5e20', textAlign: 'center', marginTop: 14, fontWeight: '600' },
});
