import { useQuery } from '@tanstack/react-query';
import { fetchFriendsList } from '../../Apis/appApis';

export function useFetchFriendsList(accessToken) {
  const {
    data: fetchedFriendsListData,
    refetch: refetchFriendsList,
    isLoading: hasFriendListLoaded,
  } = useQuery({
    queryKey: ['friendsList', accessToken],
    queryFn: () => fetchFriendsList(accessToken),
    enabled: Boolean(accessToken),
    refetchOnWindowFocus: false,
  });

  return { fetchedFriendsListData, refetchFriendsList, hasFriendListLoaded };
}
