import { apiRequest } from '@/services/apiClient';
import type { BookmarkItem } from '@/types';

export async function fetchBookmarkIds(token: string): Promise<string[]> {
  const data = await apiRequest<{ questionIds: string[] }>('/bookmarks/ids', { token });
  return data.questionIds;
}

export async function fetchBookmarks(
  token: string,
  page = 1,
  limit = 20,
): Promise<{ items: BookmarkItem[]; total: number }> {
  const items = await apiRequest<BookmarkItem[]>(`/bookmarks?page=${page}&limit=${limit}`, { token });
  // meta is on response but apiRequest only returns data - need to fix or use separate call
  // For now return items length as approximate total for page 1
  return { items, total: items.length };
}

export async function addBookmark(token: string, questionId: string): Promise<void> {
  await apiRequest<{ questionId: string; bookmarked: boolean }>(`/bookmarks/${questionId}`, {
    method: 'POST',
    token,
  });
}

export async function removeBookmark(token: string, questionId: string): Promise<void> {
  await apiRequest<{ questionId: string; bookmarked: boolean }>(`/bookmarks/${questionId}`, {
    method: 'DELETE',
    token,
  });
}

export async function toggleBookmark(
  token: string,
  questionId: string,
  currentlyBookmarked: boolean,
): Promise<boolean> {
  if (currentlyBookmarked) {
    await removeBookmark(token, questionId);
    return false;
  }
  await addBookmark(token, questionId);
  return true;
}
