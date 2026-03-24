import { supabase } from './supabase';
import { Match, Message } from './types';

export const api = {
  // --- JOGOS E MENSAGENS ---
  async getMatches(): Promise<Match[]> {
    try {
      const { data, error } = await supabase
        .from('matches')
        .select('*')
        .order('start_time', { ascending: true });
      if (error) return [];
      return data || [];
    } catch { return []; }
  },

async getMessages(matchId: string): Promise<any[]> {
    try {
      // O Supabase entende os relacionamentos! Ele traz a mensagem e "puxa" os dados relacionados.
      const { data, error } = await supabase
        .from('messages')
        .select(`
          *,
          profiles!messages_user_id_fkey (username, avatar_url),
          likes (user_id),
          comments (
            id, content, created_at,
            profiles!comments_user_id_fkey (username, avatar_url)
          )
        `)
        .eq('match_id', matchId)
        .order('created_at', { ascending: true });
        
      if (error) {
        // Agora, se der qualquer erro, o console vai te mostrar o texto exato e a dica
        console.error("🚨 ERRO NO JOIN:", error.message, "\n💡 DICA DO BANCO:", error.hint);
        return [];
      }
      
      return data || [];
    } catch (err) { 
      console.error("🚨 ERRO GERAL:", err);
      return []; 
    }
  },
  async sendMessage(matchId: string, userId: string, content: string): Promise<Message | null> {
    try {
      const validUUID = 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
        const r = Math.random() * 16 | 0;
        const v = c === 'x' ? r : (r & 0x3 | 0x8);
        return v.toString(16);
      });

      const { data, error } = await supabase
        .from('messages')
        .insert([{ 
          id: validUUID,
          match_id: matchId, 
          user_id: userId, 
          content: content 
        }])
        .select()
        .single();
      
      if (error) {
        console.error("🚨 MOTIVO EXATO:", error);
        return null;
      }
      
      return data as Message;
    } catch (err) { 
      console.error("🚨 ERRO GERAL:", err);
      return null; 
    }
  },

  
// --- UPLOAD DE MÍDIA ---
  async uploadMedia(fileUri: string, fileName: string): Promise<string | null> {
    try {
      const response = await fetch(fileUri);
      const blob = await response.blob();

      const { data, error } = await supabase.storage
        // MUDANÇA AQUI ⬇️ (traço por underline)
        .from('forum_media') 
        .upload(`chat/${Date.now()}_${fileName}`, blob);

      if (error) throw error;

      const { data: { publicUrl } } = supabase.storage
        // MUDANÇA AQUI ⬇️ (traço por underline)
        .from('forum_media')
        .getPublicUrl(data.path);

      return publicUrl;
    } catch (error) {
      console.error("Erro no upload:", error);
      return null;
    }
  },
  async sendMessageWithMedia(matchId: string, userId: string, content: string, mediaUrl?: string, mediaType?: 'image' | 'video'): Promise<Message | null> {
    try {
      const validUUID = 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
        const r = Math.random() * 16 | 0;
        const v = c === 'x' ? r : (r & 0x3 | 0x8);
        return v.toString(16);
      });

      const { data, error } = await supabase
        .from('messages')
        .insert([{ 
          id: validUUID,
          match_id: matchId, 
          user_id: userId, 
          content: content,
          media_url: mediaUrl,
          media_type: mediaType
        }])
        .select()
        .single();
      
      if (error) throw error;
      return data as Message;
    } catch (error) {
      console.error("Erro ao enviar mensagem:", error);
      return null;
    }
  },

  // --- TEMPO REAL (REALTIME) ---
  subscribeToMessages(matchId: string, callback: (newMessage: Message) => void) {
    const channel = supabase
      .channel(`chat-jogo-${matchId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `match_id=eq.${matchId}`
        },
        (payload) => {
          callback(payload.new as Message);
        }
      )
      .subscribe();

    return channel;
  },

  // --- AUTENTICAÇÃO ---
  async signUp(email: string, pass: string) {
    const { data, error } = await supabase.auth.signUp({ email, password: pass });
    if (error) throw error;
    return data;
  },

  async signIn(email: string, pass: string) {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password: pass });
    if (error) throw error;
    return data;
  },

  async getCurrentUser() {
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error) return null;
    return user;
  },

  async signOut() {
    await supabase.auth.signOut();
  },
  // --- CURTIDAS ---
  async toggleLike(messageId: string, userId: string) {
    try {
      // Verifica se já curtiu
      const { data } = await supabase.from('likes').select('id').match({ message_id: messageId, user_id: userId }).single();
      
      if (data) {
        // Se já curtiu, remove a curtida
        await supabase.from('likes').delete().match({ message_id: messageId, user_id: userId });
      } else {
        // Se não curtiu, adiciona
        await supabase.from('likes').insert([{ message_id: messageId, user_id: userId }]);
      }
    } catch (error) {
      console.error("Erro na curtida:", error);
    }
  },

  // --- COMENTÁRIOS ---
  async sendComment(messageId: string, userId: string, content: string) {
    try {
      const { error } = await supabase.from('comments').insert([{ 
        message_id: messageId, 
        user_id: userId, 
        content 
      }]);
      if (error) throw error;
    } catch (error) {
      console.error("Erro ao comentar:", error);
    }
  },
  // --- PERFIL ---
  async updateProfile(userId: string, username: string, avatarUrl?: string) {
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ username: username, avatar_url: avatarUrl })
        .eq('id', userId);
        
      if (error) {
        console.error("Erro ao atualizar perfil:", error);
        return false;
      }
      return true;
    } catch (err) {
      return false;
    }
  },
  async getProfile(userId: string) {
    const { data } = await supabase.from('profiles').select('*').eq('id', userId).single();
    return data;
  },
};
 // <--- O objeto 'api' só fecha aqui no final de tudo!