import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { Platform } from 'react-native';

const supabaseUrl = 'https://wqpunmtonzgaztlrdmra.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndxcHVubXRvbnpnYXp0bHJkbXJhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzMyMjczNTAsImV4cCI6MjA4ODgwMzM1MH0.n2_4L6awX250digq_A7bp2VIET28sfQNdzykUoqy4b8';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    // Se estiver no navegador, usa o armazenamento da Web. Se for no app, usa o AsyncStorage.
    storage: Platform.OS === 'web' ? window.localStorage : AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
  // ISSO AQUI RESOLVE O ERRO DA API KEY: Força a chave a ir em todas as requisições do banco
  global: {
    headers: {
      'apikey': supabaseAnonKey,
    },
  },
});