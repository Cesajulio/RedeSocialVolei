import React, { useEffect, useState } from 'react';
import { 
  StyleSheet, Text, View, TextInput, Button, 
  FlatList, ScrollView, Alert, ActivityIndicator, Image, TouchableOpacity 
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { api } from './src/services/api';

export default function App() {
  // Estados de Autenticação
  const [user, setUser] = useState<any>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(true);

  // Estados do Chat e Jogos
  const [matches, setMatches] = useState<any[]>([]);
  const [selectedMatch, setSelectedMatch] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [text, setText] = useState('');
  const [uploading, setUploading] = useState(false);

  // Estados de Interação (Comentários e Curtidas)
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [commentText, setCommentText] = useState('');

  // 1. Verificar usuário
  useEffect(() => {
    checkUser();
  }, []);

  async function checkUser() {
    const currentUser = await api.getCurrentUser();
    setUser(currentUser);
    setLoading(false);
    if (currentUser) loadMatches();
  }

  async function loadMatches() {
    const data = await api.getMatches();
    setMatches(data);
  }

  // Função para carregar mensagens com os perfis e curtidas
  async function fetchMessages() {
    if (!selectedMatch) return;
    const data = await api.getMessages(selectedMatch.id);
    setMessages(data);
  }

  // --- ESCUTAR MENSAGENS EM TEMPO REAL ---
  useEffect(() => {
    if (!selectedMatch) return;

    fetchMessages(); // Carrega inicial

    const subscription = api.subscribeToMessages(selectedMatch.id, () => {
      // Quando chega uma mensagem nova, recarregamos a lista para trazer os nomes e fotos junto
      fetchMessages();
    });

    return () => { subscription.unsubscribe(); };
  }, [selectedMatch]);

  // 2. Lógica de Login / Registo
  const handleAuth = async () => {
    if (!email || !password) return Alert.alert("Atenção", "Preencha tudo!");
    try {
      if (isLogin) {
        const data = await api.signIn(email, password);
        setUser(data.user);
        loadMatches();
      } else {
        await api.signUp(email, password);
        Alert.alert("Sucesso!", "Conta criada com sucesso.");
      }
    } catch (error: any) {
      Alert.alert("Erro na Autenticação", error.message);
    }
  };

  // 3. Enviar Mensagem Principal
  const handleSend = async () => {
    if (!text.trim()) return;
    await api.sendMessage(selectedMatch.id, user.id, text);
    setText('');
    fetchMessages(); // Atualiza a tela
  };

  // 4. Enviar Comentário (Resposta)
  const handleSendComment = async () => {
    if (!commentText.trim() || !replyingTo) return;
    await api.sendComment(replyingTo, user.id, commentText);
    setCommentText('');
    setReplyingTo(null);
    fetchMessages(); // Atualiza a tela com o comentário novo
  };

  // 5. Curtir / Descurtir
  const handleLike = async (messageId: string) => {
    await api.toggleLike(messageId, user.id);
    fetchMessages(); // Atualiza os corações na tela
  };

  // 6. Selecionar Mídia
  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images', 'videos'],
      allowsEditing: true,
      quality: 0.7,
    });

    if (!result.canceled) {
      const asset = result.assets[0];
      const fileName = asset.uri.split('/').pop() || 'upload.jpg';
      const mediaType = asset.type === 'video' ? 'video' : 'image';
      
      setUploading(true);
      const publicUrl = await api.uploadMedia(asset.uri, fileName);
      
      if (publicUrl) {
        await api.sendMessageWithMedia(selectedMatch.id, user.id, "Mídia enviada", publicUrl, mediaType);
        fetchMessages();
      } else {
        Alert.alert("Erro", "Falha no upload.");
      }
      setUploading(false);
    }
  };

  if (loading) return <View style={styles.container}><ActivityIndicator size="large" /></View>;

  // --- ECRÃ DE ACESSO ---
  if (!user) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>{isLogin ? '🏐 Bem-vindo de volta!' : '🏐 Criar nova conta'}</Text>
        <TextInput style={styles.input} placeholder="E-mail" value={email} onChangeText={setEmail} autoCapitalize="none" />
        <TextInput style={styles.input} placeholder="Senha" value={password} onChangeText={setPassword} secureTextEntry />
        <Button title={isLogin ? "Entrar" : "Registar"} onPress={handleAuth} />
        <Text style={styles.switchText} onPress={() => setIsLogin(!isLogin)}>
          {isLogin ? "Não tem conta? Registe-se aqui" : "Já tem conta? Faça o Login"}
        </Text>
      </View>
    );
  }

  // --- ECRÃ PRINCIPAL ---
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Fórum Vôlei</Text>
        <Button title="Sair" onPress={() => { api.signOut(); setUser(null); }} color="#ff4444" />
      </View>

      {!selectedMatch ? (
        <FlatList 
          data={matches} 
          keyExtractor={(item) => item.id} 
          contentContainerStyle={{ padding: 20 }}
          renderItem={({ item }) => (
            <View style={styles.matchCard}>
              <Text style={styles.matchTeams}>{item.team_home} ✖ {item.team_away}</Text>
              <Text style={styles.matchLeague}>{item.league}</Text>
              <Button title="Entrar no Chat" onPress={() => setSelectedMatch(item)} />
            </View>
          )} 
        />
      ) : (
        <View style={{ flex: 1, width: '100%' }}>
          <View style={styles.chatHeader}>
            <Button title="⬅ Voltar" onPress={() => setSelectedMatch(null)} />
            <Text style={styles.chatTitle}>{selectedMatch.team_home.split(' ')[0]} vs {selectedMatch.team_away.split(' ')[0]}</Text>
          </View>
          
          <ScrollView style={styles.messageList}>
            {messages.map(m => {
              // Verifica se o usuário atual curtiu essa mensagem
              const hasLiked = m.likes?.some((like: any) => like.user_id === user.id);

              return (
                <View key={m.id} style={styles.messageRow}>
                  {/* FOTO DE PERFIL */}
                  <Image 
                    source={{ uri: m.profiles?.avatar_url || 'https://cdn-icons-png.flaticon.com/512/149/149071.png' }} 
                    style={styles.avatar} 
                  />
                  
                  <View style={styles.msgBox}>
                    {/* NOME DO USUÁRIO */}
                    <Text style={styles.msgUser}>{m.profiles?.username || 'Torcedor Anônimo'}</Text>
                    
                    {/* MÍDIA (FOTO/VÍDEO) */}
                    {m.media_url && m.media_type === 'image' && (
                      <Image source={{ uri: m.media_url }} style={styles.mediaImage} />
                    )}
                    {m.media_url && m.media_type === 'video' && (
                      <Text style={styles.mediaVideoText}>🎥 Vídeo partilhado</Text>
                    )}

                    {/* TEXTO DA MENSAGEM */}
                    {m.content !== "Mídia enviada" && (
                      <Text style={styles.msgContent}>{m.content}</Text>
                    )}

                    {/* BARRA DE AÇÕES (Curtir e Comentar) */}
                    <View style={styles.actionRow}>
                      <TouchableOpacity onPress={() => handleLike(m.id)} style={styles.actionBtn}>
                        <Text style={styles.actionText}>{hasLiked ? '❤️' : '🤍'} {m.likes?.length || 0}</Text>
                      </TouchableOpacity>
                      <TouchableOpacity onPress={() => setReplyingTo(m.id)} style={styles.actionBtn}>
                        <Text style={styles.actionText}>💬 {m.comments?.length || 0} Responder</Text>
                      </TouchableOpacity>
                    </View>

                    {/* LISTA DE COMENTÁRIOS DA MENSAGEM */}
                    {m.comments && m.comments.length > 0 && (
                      <View style={styles.commentsContainer}>
                        {m.comments.map((c: any) => (
                          <View key={c.id} style={styles.commentItem}>
                            <Text style={styles.commentUser}>{c.profiles?.username || 'Torcedor'}: </Text>
                            <Text style={styles.commentText}>{c.content}</Text>
                          </View>
                        ))}
                      </View>
                    )}
                  </View>
                </View>
              );
            })}
          </ScrollView>

          {/* ÁREA DE INPUT (Muda se estiver respondendo a alguém) */}
          <View style={styles.inputArea}>
            {replyingTo ? (
              <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center' }}>
                <TouchableOpacity onPress={() => setReplyingTo(null)} style={styles.cancelReplyBtn}>
                  <Text style={{color: '#fff', fontSize: 12}}>✖ Cancelar</Text>
                </TouchableOpacity>
                <TextInput 
                  style={styles.textInput} 
                  value={commentText} 
                  onChangeText={setCommentText} 
                  placeholder="Escreva uma resposta..." 
                />
                <Button title="Responder" onPress={handleSendComment} />
              </View>
            ) : (
              <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center' }}>
                <TouchableOpacity onPress={pickImage} style={styles.attachButton} disabled={uploading}>
                  {uploading ? <ActivityIndicator size="small" color="#1A73E8" /> : <Text style={styles.attachButtonText}>📎</Text>}
                </TouchableOpacity>
                <TextInput 
                  style={styles.textInput} 
                  value={text} 
                  onChangeText={setText} 
                  placeholder="Sua mensagem..." 
                />
                <Button title="Enviar" onPress={handleSend} disabled={uploading} />
              </View>
            )}
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F0F2F5', alignItems: 'center', paddingTop: 60 },
  title: { fontSize: 24, fontWeight: 'bold', marginBottom: 30, color: '#1A73E8' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', width: '90%', marginBottom: 20 },
  headerTitle: { fontSize: 22, fontWeight: 'bold' },
  input: { width: '85%', height: 50, backgroundColor: '#fff', borderRadius: 8, paddingHorizontal: 15, marginBottom: 15, borderWidth: 1, borderColor: '#ddd' },
  switchText: { marginTop: 20, color: '#1A73E8', fontWeight: '500' },
  matchCard: { backgroundColor: '#fff', padding: 20, borderRadius: 12, marginBottom: 15, width: 320, shadowColor: '#000', shadowOpacity: 0.1, elevation: 4 },
  matchTeams: { fontSize: 18, fontWeight: 'bold', textAlign: 'center', marginBottom: 5 },
  matchLeague: { fontSize: 12, color: '#666', textAlign: 'center', marginBottom: 15 },
  
  // CHAT PRINCIPAL
  chatHeader: { flexDirection: 'row', alignItems: 'center', padding: 10, backgroundColor: '#fff', borderBottomWidth: 1, borderColor: '#ddd' },
  chatTitle: { fontSize: 16, fontWeight: 'bold', marginLeft: 20 },
  messageList: { flex: 1, padding: 15 },
  
  // BOLHA DE MENSAGEM COM FOTO
  messageRow: { flexDirection: 'row', marginBottom: 15, maxWidth: '90%' },
  avatar: { width: 40, height: 40, borderRadius: 20, marginRight: 10, backgroundColor: '#ccc' },
  msgBox: { backgroundColor: '#fff', padding: 12, borderRadius: 12, flexShrink: 1, elevation: 1 },
  msgUser: { fontSize: 12, fontWeight: 'bold', color: '#1A73E8', marginBottom: 4 },
  msgContent: { fontSize: 15, color: '#333', marginTop: 5 },
  
  // AÇÕES (Curtidas e Respostas)
  actionRow: { flexDirection: 'row', marginTop: 10, borderTopWidth: 1, borderTopColor: '#f0f0f0', paddingTop: 8 },
  actionBtn: { marginRight: 15, flexDirection: 'row', alignItems: 'center' },
  actionText: { fontSize: 12, color: '#666', fontWeight: 'bold' },
  
  // COMENTÁRIOS ANINHADOS
  commentsContainer: { marginTop: 10, backgroundColor: '#f9f9f9', padding: 8, borderRadius: 8 },
  commentItem: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 4 },
  commentUser: { fontSize: 12, fontWeight: 'bold', color: '#555' },
  commentText: { fontSize: 12, color: '#444' },

  // INPUT
  inputArea: { padding: 10, backgroundColor: '#fff', borderTopWidth: 1, borderColor: '#eee' },
  textInput: { flex: 1, backgroundColor: '#F0F2F5', borderRadius: 20, paddingHorizontal: 15, height: 40, marginRight: 10 },
  attachButton: { marginRight: 10, padding: 5 },
  attachButtonText: { fontSize: 22 },
  cancelReplyBtn: { backgroundColor: '#ff4444', paddingHorizontal: 10, paddingVertical: 8, borderRadius: 15, marginRight: 10 },
  
  // MÍDIA
  mediaImage: { width: 220, height: 220, borderRadius: 8, marginVertical: 5, backgroundColor: '#e1e4e8' },
  mediaVideoText: { fontSize: 14, fontStyle: 'italic', color: '#1A73E8', marginVertical: 5, fontWeight: 'bold' }
});