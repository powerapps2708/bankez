import { apiRequest } from '@/services/apiClient';

export type FriendListItem = {
  friendshipId: string;
  userId: string;
  displayName: string;
  level: number;
  status: 'accepted' | 'pending_incoming' | 'pending_outgoing';
  createdAt: string;
};

export async function fetchFriends(token: string): Promise<FriendListItem[]> {
  const data = await apiRequest<{ friends: FriendListItem[] }>('/friends', { token });
  return data.friends;
}

export async function requestFriend(token: string, friendId: string) {
  return apiRequest<{ friendshipId: string; status: string }>('/friends/request', {
    method: 'POST',
    token,
    body: { friendId },
  });
}

export async function acceptFriend(token: string, friendshipId: string) {
  return apiRequest<{ friendshipId: string; status: string }>(`/friends/${friendshipId}/accept`, {
    method: 'POST',
    token,
  });
}

export async function removeFriend(token: string, friendshipId: string) {
  return apiRequest<{ removed: string }>(`/friends/${friendshipId}`, {
    method: 'DELETE',
    token,
  });
}
