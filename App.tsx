import React, { useEffect, useState } from 'react';
import {
  StyleSheet, Text, View, TextInput, Button,
  ScrollView, Alert, ActivityIndicator, Image, TouchableOpacity
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { api } from './src/services/api';

// --- INTERFACES TYPESCRIPT (A grande vantagem sobre o JS puro do seu grupo) ---
interface Match {
  id: string;
  team_home: string;
  team_away: string;
  league: string;
  start_time: string;
  is_live: boolean; // <- O detalhe novo que seu grupo adicionou!
}

export default function App() {
  // Telas: 'auth', 'matches', 'room' (Exatamente como o grupo fez nas functions showScreen)
  const [currentScreen, setCurrentScreen] = useState<'auth' | 'matches' | 'room'>('auth');

  // Estados de Autenticação
  const [user, setUser] = useState<any>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoginMode, setIsLoginMode] = useState(true);
  const [loading, setLoading] = useState(true);

  // Estados dos Jogos
  const [matches, setMatches] = useState<Match[]>([]);
  const [selectedMatch, setSelectedMatch] = useState<Match | null>(null);

  // Estados da Sala (Room)
  const [messages, setMessages] = useState<any[]>([]);
  const [text, setText] = useState('');
  const [uploading, setUploading] = useState(false);
  const [activeCommentBox, setActiveCommentBox] = useState<string | null>(null);
  const [commentText, setCommentText] = useState('');

  // 1. INICIALIZAÇÃO (Equivalente ao init() do grupo)
  useEffect(() => {
    checkUser();
  }, []);

  async function checkUser() {
    const currentUser = await api.getCurrentUser();
    setUser(currentUser);
    if (currentUser) {
      await loadMatches();
      setCurrentScreen('matches');
    } else {
      setCurrentScreen('auth');
    }
    setLoading(false);
  }

  // 2. JOGOS
  async function loadMatches() {
    const data = await api.getMatches();
    setMatches(data as Match[]);
  }

  // 3. MENSAGENS E TEMPO REAL
  async function loadMessages() {
    if (!selectedMatch) return;
    const data = await api.getMessages(selectedMatch.id);
    setMessages(data);
  }

  useEffect(() => {
    if (currentScreen !== 'room' || !selectedMatch) return;
    loadMessages();
    const subscription = api.subscribeToMessages(selectedMatch.id, () => {
      loadMessages();
    });
    return () => { subscription.unsubscribe(); };
  }, [selectedMatch, currentScreen]);

  // --- AÇÕES (Equivalentes aos EventListeners do grupo) ---
  const handleAuth = async () => {
    if (!email || !password) return Alert.alert("Atenção", "Preencha email e senha.");
    try {
      if (isLoginMode) {
        const data = await api.signIn(email, password);
        setUser(data.user);
        await loadMatches();
        setCurrentScreen('matches');
      } else {
        await api.signUp(email, password);
        Alert.alert("Sucesso", "Conta criada. Agora faça login.");
        setIsLoginMode(true);
      }
    } catch (error: any) { Alert.alert("Erro", error.message); }
  };

  const handleSignOut = async () => {
    await api.signOut();
    setUser(null);
    setSelectedMatch(null);
    setCurrentScreen('auth');
  };

  const handleSend = async () => {
    if (!text.trim() || !selectedMatch) return;
    await api.sendMessage(selectedMatch.id, user.id, text);
    setText('');
    loadMessages();
  };

  const pickMedia = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images', 'videos'], allowsEditing: true, quality: 0.7 });
    if (!result.canceled && selectedMatch) {
      setUploading(true);
      const asset = result.assets[0];
      const publicUrl = await api.uploadMedia(asset.uri, asset.uri.split('/').pop() || 'media');
      if (publicUrl) {
        await api.sendMessageWithMedia(selectedMatch.id, user.id, "", publicUrl, asset.type === 'video' ? 'video' : 'image');
        loadMessages();
      }
      setUploading(false);
    }
  };

  // ================= RENDERIZAÇÃO DAS TELAS =================
  if (loading) return <View style={styles.container}><ActivityIndicator size="large" color="#2563eb" /></View>;

  return (
    <View style={styles.container}>
      {/* TOPBAR (Inspirada no visual do grupo) */}
      <View style={styles.topbar}>
        <Text style={styles.topbarTitle}>🏐 Rede Social do Vôlei</Text>
        {user && (
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <TouchableOpacity onPress={() => { loadMatches(); setCurrentScreen('matches'); }}><Text style={styles.btnSmall}>Jogos</Text></TouchableOpacity>
            <TouchableOpacity onPress={handleSignOut}><Text style={styles.btnDanger}>Sair</Text></TouchableOpacity>
          </View>
        )}
      </View>

      <ScrollView contentContainerStyle={{ padding: 16 }}>

        {/* TELA: AUTH */}
        {currentScreen === 'auth' && (
          <View style={styles.card}>
            <Text style={styles.title}>{isLoginMode ? 'Entrar' : 'Criar conta'}</Text>
            <Text style={styles.muted}>{isLoginMode ? 'Faça login para acessar as salas dos jogos.' : 'Cadastre um usuário para usar a plataforma.'}</Text>

            <Text style={styles.label}>Email</Text>
            <TextInput style={styles.input} value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />

            <Text style={styles.label}>Senha</Text>
            <TextInput style={styles.input} value={password} onChangeText={setPassword} secureTextEntry />

            <TouchableOpacity style={styles.btnPrimary} onPress={handleAuth}>
              <Text style={styles.btnTextWhite}>{isLoginMode ? 'Entrar' : 'Cadastrar'}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.btnSecondary, { marginTop: 10 }]} onPress={() => setIsLoginMode(!isLoginMode)}>
              <Text style={styles.btnTextDark}>{isLoginMode ? 'Criar conta' : 'Já tenho conta'}</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* TELA: JOGOS */}
        {currentScreen === 'matches' && (
          <View style={styles.card}>
            <Text style={styles.title}>Jogos disponíveis</Text>
            <Text style={styles.muted}>Escolha uma partida para entrar na sala e comentar.</Text>

            {matches.length === 0 ? <Text>Nenhum jogo encontrado.</Text> : matches.map(match => (
              <View key={match.id} style={styles.matchCard}>
                <View style={[styles.badge, match.is_live && styles.badgeLive]}>
                  <Text style={[styles.badgeText, match.is_live && styles.badgeTextLive]}>{match.is_live ? 'Ao vivo' : 'Agendado'}</Text>
                </View>
                <Text style={styles.matchTeams}>{match.team_home} x {match.team_away}</Text>
                <Text style={styles.muted}>{match.league || 'Partida de vôlei'}</Text>
                <Text style={{ marginBottom: 14 }}>{new Date(match.start_time).toLocaleString('pt-BR')}</Text>

                <TouchableOpacity
                  style={[styles.btnPrimary, { alignSelf: 'flex-start', paddingHorizontal: 24 }]}
                  onPress={() => { setSelectedMatch(match); setCurrentScreen('room'); }}
                >
                  <Text style={styles.btnTextWhite}>Entrar na sala</Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}

        {/* TELA: SALA DO JOGO (ROOM) */}
        {currentScreen === 'room' && selectedMatch && (
          <View>
            <View style={styles.roomHeader}>
              <View>
                <Text style={styles.title}>{selectedMatch.team_home} x {selectedMatch.team_away}</Text>
                <Text style={styles.muted}>{selectedMatch.league}</Text>
              </View>
              <TouchableOpacity style={styles.btnSecondary} onPress={() => setCurrentScreen('matches')}>
                <Text style={styles.btnTextDark}>← Voltar</Text>
              </TouchableOpacity>
            </View>

            {/* Composer (Escrever mensagem) */}
            <View style={[styles.card, { marginBottom: 18 }]}>
              <TextInput style={[styles.input, { height: 80 }]} multiline placeholder="Escreva sua mensagem..." value={text} onChangeText={setText} />
              <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
                <TouchableOpacity style={styles.btnSecondary} onPress={pickMedia} disabled={uploading}>
                  {uploading ? <ActivityIndicator size="small" /> : <Text style={styles.btnTextDark}>📎 Anexar Mídia</Text>}
                </TouchableOpacity>
                <TouchableOpacity style={[styles.btnPrimary, { flex: 1 }]} onPress={handleSend}>
                  <Text style={styles.btnTextWhite}>Enviar mensagem</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Lista de Mensagens */}
            {messages.map(m => (
              <View key={m.id} style={styles.messageBox}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Text style={{ fontWeight: 'bold' }}>{m.profiles?.username || 'Usuário'}</Text>
                  <Text style={styles.muted}>{new Date(m.created_at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</Text>
                </View>

                {m.content ? <Text style={{ marginVertical: 10 }}>{m.content}</Text> : null}
                {m.media_url && m.media_type === 'image' && <Image source={{ uri: m.media_url }} style={styles.mediaImage} />}

                {/* Botões de Ação */}
                <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
                  <TouchableOpacity style={styles.btnSmall} onPress={() => { api.toggleLike(m.id, user.id); loadMessages(); }}>
                    <Text>❤️ {m.likes?.length || 0}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.btnSmall} onPress={() => setActiveCommentBox(activeCommentBox === m.id ? null : m.id)}>
                    <Text>💬 Comentar</Text>
                  </TouchableOpacity>
                </View>

                {/* Comentários da Mensagem */}
                <View style={styles.commentsArea}>
                  {m.comments?.map((c: any) => (
                    <View key={c.id} style={styles.commentItem}>
                      <Text style={{ fontWeight: 'bold', fontSize: 13 }}>{c.profiles?.username || 'Usuário'}</Text>
                      <Text style={{ fontSize: 14 }}>{c.content}</Text>
                    </View>
                  ))}

                  {activeCommentBox === m.id && (
                    <View style={{ flexDirection: 'row', marginTop: 10, gap: 8 }}>
                      <TextInput style={[styles.input, { flex: 1 }]} placeholder="Digite..." value={commentText} onChangeText={setCommentText} />
                      <TouchableOpacity style={styles.btnPrimary} onPress={async () => {
                        await api.sendComment(m.id, user.id, commentText);
                        setCommentText(''); setActiveCommentBox(null); loadMessages();
                      }}>
                        <Text style={styles.btnTextWhite}>Ok</Text>
                      </TouchableOpacity>
                    </View>
                  )}
                </View>

              </View>
            ))}
          </View>
        )}

      </ScrollView>
    </View>
  );
}

// ================= ESTILOS (Traduzidos do CSS do seu grupo) =================
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f3f6fb', paddingTop: 40 },
  topbar: { backgroundColor: '#0f4c81', padding: 18, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  topbarTitle: { color: 'white', fontSize: 18, fontWeight: 'bold' },
  card: { backgroundColor: 'white', borderRadius: 16, padding: 22, elevation: 3, marginBottom: 20 },
  title: { fontSize: 22, fontWeight: 'bold', marginBottom: 8 },
  muted: { color: '#6b7280', marginBottom: 18 },
  label: { fontWeight: 'bold', marginBottom: 6 },
  input: { borderWidth: 1, borderColor: '#d1d5db', borderRadius: 10, padding: 12, marginBottom: 14, backgroundColor: '#fff' },
  btnPrimary: { backgroundColor: '#2563eb', padding: 12, borderRadius: 10, alignItems: 'center' },
  btnSecondary: { backgroundColor: '#e5e7eb', padding: 12, borderRadius: 10, alignItems: 'center' },
  btnDanger: { backgroundColor: '#ef4444', padding: 8, borderRadius: 10 },
  btnSmall: { backgroundColor: '#e5e7eb', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, fontWeight: 'bold' },
  btnTextWhite: { color: 'white', fontWeight: 'bold' },
  btnTextDark: { color: '#111827', fontWeight: 'bold' },

  matchCard: { borderWidth: 1, borderColor: '#e5e7eb', padding: 18, borderRadius: 16, marginBottom: 15 },
  matchTeams: { fontSize: 18, fontWeight: 'bold', marginBottom: 8 },
  badge: { backgroundColor: '#dbeafe', alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 20, marginBottom: 10 },
  badgeText: { color: '#1d4ed8', fontSize: 12, fontWeight: 'bold' },
  badgeLive: { backgroundColor: '#fee2e2' },
  badgeTextLive: { color: '#b91c1c' },

  roomHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 },
  messageBox: { backgroundColor: 'white', borderRadius: 14, padding: 16, borderLeftWidth: 4, borderLeftColor: '#2563eb', marginBottom: 14, elevation: 1 },
  mediaImage: { width: '100%', height: 200, borderRadius: 12, marginVertical: 10 },
  commentsArea: { marginTop: 12, backgroundColor: '#f9fafb', borderRadius: 12, padding: 12, borderWidth: 1, borderColor: '#e5e7eb' },
  commentItem: { borderBottomWidth: 1, borderBottomColor: '#e5e7eb', paddingVertical: 8 }
});