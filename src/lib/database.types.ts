export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          username: string;
          full_name: string;
          avatar_url: string;
          cover_url: string;
          bio: string;
          location: string;
          website: string;
          created_at: string;
        };
        Insert: {
          id: string;
          username: string;
          full_name?: string;
          avatar_url?: string;
          cover_url?: string;
          bio?: string;
          location?: string;
          website?: string;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['profiles']['Insert']>;
      };
      posts: {
        Row: {
          id: string;
          user_id: string;
          content: string;
          privacy: 'public' | 'friends' | 'private';
          shared_from_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          content?: string;
          privacy?: 'public' | 'friends' | 'private';
          shared_from_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database['public']['Tables']['posts']['Insert']>;
      };
      media: {
        Row: { id: string; post_id: string; type: 'image' | 'video'; url: string; created_at: string };
        Insert: { id?: string; post_id: string; type: 'image' | 'video'; url: string; created_at?: string };
        Update: Partial<Database['public']['Tables']['media']['Insert']>;
      };
      comments: {
        Row: {
          id: string;
          post_id: string;
          user_id: string;
          content: string;
          parent_comment_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          post_id: string;
          user_id: string;
          content: string;
          parent_comment_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database['public']['Tables']['comments']['Insert']>;
      };
      reactions: {
        Row: {
          id: string;
          user_id: string;
          target_id: string;
          target_type: 'post' | 'comment';
          reaction_type: 'like' | 'love' | 'haha' | 'wow' | 'sad' | 'angry';
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          target_id: string;
          target_type: 'post' | 'comment';
          reaction_type: 'like' | 'love' | 'haha' | 'wow' | 'sad' | 'angry';
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['reactions']['Insert']>;
      };
      friendships: {
        Row: {
          id: string;
          requester_id: string;
          addressee_id: string;
          status: 'pending' | 'accepted' | 'declined';
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          requester_id: string;
          addressee_id: string;
          status?: 'pending' | 'accepted' | 'declined';
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database['public']['Tables']['friendships']['Insert']>;
      };
      messages: {
        Row: {
          id: string;
          sender_id: string;
          receiver_id: string;
          content: string;
          is_read: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          sender_id: string;
          receiver_id: string;
          content: string;
          is_read?: boolean;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['messages']['Insert']>;
      };
      notifications: {
        Row: {
          id: string;
          user_id: string;
          actor_id: string;
          type: 'friend_request' | 'friend_accept' | 'reaction' | 'comment' | 'mention' | 'share';
          target_id: string | null;
          target_type: 'post' | 'comment' | 'friendship' | null;
          is_read: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          actor_id: string;
          type: 'friend_request' | 'friend_accept' | 'reaction' | 'comment' | 'mention' | 'share';
          target_id?: string | null;
          target_type?: 'post' | 'comment' | 'friendship' | null;
          is_read?: boolean;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['notifications']['Insert']>;
      };
    };
  };
}

// App-level enriched types
export type Profile = Database['public']['Tables']['profiles']['Row'];
export type Post = Database['public']['Tables']['posts']['Row'];
export type MediaItem = Database['public']['Tables']['media']['Row'];
export type Comment = Database['public']['Tables']['comments']['Row'];
export type Reaction = Database['public']['Tables']['reactions']['Row'];
export type Friendship = Database['public']['Tables']['friendships']['Row'];
export type Message = Database['public']['Tables']['messages']['Row'];
export type Notification = Database['public']['Tables']['notifications']['Row'];

export type ReactionType = 'like' | 'love' | 'haha' | 'wow' | 'sad' | 'angry';
export type PrivacyType = 'public' | 'friends' | 'private';

export interface EnrichedPost extends Post {
  profile: Profile;
  media: MediaItem[];
  reaction_counts: Record<ReactionType, number>;
  total_reactions: number;
  comment_count: number;
  user_reaction: ReactionType | null;
  shared_post?: EnrichedPost | null;
}

export interface EnrichedComment extends Comment {
  profile: Profile;
  replies?: EnrichedComment[];
  reaction_counts: Record<ReactionType, number>;
  user_reaction: ReactionType | null;
}

export interface Conversation {
  partner: Profile;
  last_message: Message | null;
  unread_count: number;
}
