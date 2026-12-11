// Auth provider holding the current session, login and logout.
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { bffGet, bffPost, bffDelete } from './bffClient';
import { AuthContext } from './useAuth';

const ME_QUERY_KEY = ['auth', 'me'];
const SIGNED_IN_HINT_KEY = 'signed-in-hint';

// Remembers, on this device only, whether someone was signed in the last time the console was open.
// It holds no credentials. It only decides whether opening the console waits for the session check.
function readSignedInHint() {
  try {
    return localStorage.getItem(SIGNED_IN_HINT_KEY) === '1';
  } catch {
    return false;
  }
}

function writeSignedInHint(isSignedIn) {
  try {
    if (isSignedIn) {
      localStorage.setItem(SIGNED_IN_HINT_KEY, '1');
    } else {
      localStorage.removeItem(SIGNED_IN_HINT_KEY);
    }
  } catch {
  }
}

async function fetchCurrentUser() {
  try {
    const user = await bffGet('/auth/me');
    writeSignedInHint(true);
    return user;
  } catch (error) {
    writeSignedInHint(false);
    throw error;
  }
}

export function AuthProvider({ children }) {
  const queryClient = useQueryClient();
  const [wasSignedIn] = useState(readSignedInHint);

  const meQuery = useQuery({
    queryKey: ME_QUERY_KEY,
    queryFn: fetchCurrentUser,
    retry: false,
  });

  const loginMutation = useMutation({
    mutationFn: ({ username, password }) => bffPost('/auth/login', { username, password }),
  });

  const logoutMutation = useMutation({
    mutationFn: () => bffDelete('/auth/logout'),
    onSuccess: () => {
      writeSignedInHint(false);
      queryClient.setQueryData(ME_QUERY_KEY, null);
    },
  });

  const login = async (credentials) => {
    const result = await loginMutation.mutateAsync(credentials);
    await queryClient.invalidateQueries({ queryKey: ME_QUERY_KEY });
    return result;
  };

  const value = {
    user: meQuery.data ?? null,
    isAuthenticated: Boolean(meQuery.data),
    // Someone who was not signed in goes straight to the sign-in screen while the servers wake up.
    isLoading: meQuery.isLoading && wasSignedIn,
    login,
    logout: logoutMutation.mutateAsync,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
