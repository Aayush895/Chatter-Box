import { useQuery } from '@tanstack/react-query';
import { fetchChats } from '../../Apis/chatApis';

export function useFetchChats(accessToken, senderId, receiverId) {
  const {
    data: userChats,
    isLoading: areChatsLoading,
    refetch: refetchReceiverChats,
  } = useQuery({
    queryKey: ['chats', accessToken, senderId, receiverId],
    queryFn: () => fetchChats(accessToken, senderId, receiverId),
    enabled: Boolean(accessToken && senderId && receiverId),
    refetchOnWindowFocus: false,
  });

  return { userChats, areChatsLoading, refetchReceiverChats };
}
