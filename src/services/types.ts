export interface Match {
  id: string;
  team_home: string;
  team_away: string;
  league: string;
  start_time?: string;
  is_live?: boolean;
}

export interface Message {
  id: string;
  match_id: string;
  user_id: string;
  content: string;
  media_url?: string; 
  media_type?: 'image' | 'video';
  created_at: string;
}