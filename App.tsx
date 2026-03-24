import React, { useEffect, useState } from 'react';
import {
  Text,
  View,
  TextInput,
  Button,
  ActivityIndicator,
  TouchableOpacity,
  FlatList
} from 'react-native';

import RoomScreen from './src/screens/RoomScreen';
import { api } from './src/services/api';

interface Match {
  id: string;
  team_home: string;
  team_away: string;
  league: string;
  start_time: string;
  is_live: boolean;
}

export default function App() {
  const [user, setUser] = useState<any>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(true);

  const [matches, setMatches] = useState<Match[]>([]);
  const [selectedMatch, setSelectedMatch] = useState<Match | null>(null);
  const [currentScreen, setCurrentScreen] = useState<'auth' | 'matches' | 'room'>('auth');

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

  async function loadMatches() {
    const data = await api.getMatches();
    setMatches(data);
  }

  async function handleAuth() {
    if (isLogin) {
      await api.login(email, password);
    } else {
      await api.register(email, password);
    }
    checkUser();
  }

  if (loading) return <ActivityIndicator size="large" />;

  return (
    <View style={{ flex: 1, padding: 20 }}>
      {currentScreen === 'auth' && (
        <>
          <Text>{isLogin ? 'Login' : 'Cadastro'}</Text>

          <TextInput placeholder="Email" value={email} onChangeText={setEmail} />
          <TextInput placeholder="Senha" value={password} onChangeText={setPassword} secureTextEntry />

          <Button title="Entrar" onPress={handleAuth} />

          <TouchableOpacity onPress={() => setIsLogin(!isLogin)}>
            <Text>Trocar modo</Text>
          </TouchableOpacity>
        </>
      )}

      {currentScreen === 'matches' && (
        <>
          <Text>Jogos</Text>

          <FlatList
            data={matches}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <TouchableOpacity
                onPress={() => {
                  setSelectedMatch(item);
                  setCurrentScreen('room');
                }}
              >
                <Text>{item.team_home} vs {item.team_away}</Text>
              </TouchableOpacity>
            )}
          />
        </>
      )}

      {currentScreen === 'room' && selectedMatch && (
        <RoomScreen
          selectedMatch={selectedMatch}
          user={user}
          onBack={() => setCurrentScreen('matches')}
        />
      )}
    </View>
  );
}