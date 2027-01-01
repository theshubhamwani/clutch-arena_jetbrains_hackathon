
import { supabase } from './supabase';

export type PlayerProfile = {
  id: string;
  username: string;
  created_at: string;
};

export type AuthResult = {
  success: boolean;
  error: string | null;
};

// SIGN UP
export async function signUp(
  email: string,
  password: string,
  username: string
): Promise<AuthResult> {
  const cleanEmail = email.trim().toLowerCase();
  const cleanUsername = username.trim();

  if (!/^[A-Za-z0-9_]{3,20}$/.test(cleanUsername)) {
    return {
      success: false,
      error: 'Username must be 3–20 characters using letters, numbers or underscores.'
    };
  }

  if (password.length < 8) {
    return {
      success: false,
      error: 'Password must contain at least 8 characters.'
    };
  }

  if (!cleanEmail) {
    return {
      success: false,
      error: 'Please enter your email address.'
    };
  }

  const { error } = await supabase.auth.signUp({
    email: cleanEmail,
    password,
    options: {
      data: {
        username: cleanUsername
      }
    }
  });

  if (error) {
    return {
      success: false,
      error: error.message
    };
  }

  return {
    success: true,
    error: null
  };
}

// LOGIN
export async function logIn(
  email: string,
  password: string
): Promise<AuthResult> {
  const { error } = await supabase.auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password
  });

  if (error) {
    return {
      success: false,
      error: error.message
    };
  }

  return {
    success: true,
    error: null
  };
}

// LOGOUT
export async function logOut(): Promise<AuthResult> {
  const { error } = await supabase.auth.signOut();

  if (error) {
    return {
      success: false,
      error: error.message
    };
  }

  return {
    success: true,
    error: null
  };
}

// GET CURRENT PLAYER PROFILE
export async function getPlayerProfile(): Promise<{
  profile: PlayerProfile | null;
  error: string | null;
}> {
  const {
    data: { user },
    error: userError
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return {
      profile: null,
      error: userError?.message ?? 'No user is logged in.'
    };
  }

  const { data, error } = await supabase
    .from('profiles')
    .select('id, username, created_at')
    .eq('id', user.id)
    .maybeSingle();

  if (error) {
    return {
      profile: null,
      error: error.message
    };
  }

  return {
    profile: data as PlayerProfile | null,
    error: null
  };
}

// GET CURRENT PLAYER UID
export async function getPlayerUID(): Promise<string | null> {
  const {
    data: { user },
    error
  } = await supabase.auth.getUser();

  if (error || !user) {
    return null;
  }

  return user.id;
}
