import RoomScreen from './src/screens/RoomScreen';
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Button,
  FlatList
} from 'react-native';

export default function RoomScreen({ selectedMatch, user, onBack }: any) {
  const [messages, setMessages] = useState<any[]>([]);
  const [text, setText] = useState('');

  useEffect(() => {
    loadMessages();
  }, []);

  async function loadMessages() {
    // lógica do backend
  }

  async function handleSend() {
    // enviar mensagem
  }

  return (
    <View style={{ flex: 1, padding: 20 }}>
      <Button title="Voltar" onPress={onBack} />

      <Text>Sala: {selectedMatch?.team_home} vs {selectedMatch?.team_away}</Text>

      <FlatList
        data={messages}
        keyExtractor={(item, index) => index.toString()}
        renderItem={({ item }) => <Text>{item.text}</Text>}
      />

      <TextInput
        placeholder="Digite..."
        value={text}
        onChangeText={setText}
      />

      <Button title="Enviar" onPress={handleSend} />
    </View>
  );
}
{currentScreen === 'room' && selectedMatch && (
  <RoomScreen
    selectedMatch={selectedMatch}
    user={user}
    onBack={() => setCurrentScreen('matches')}
  />
)}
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