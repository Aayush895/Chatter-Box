import { useQuery } from '@tanstack/react-query';
import { fetchUsers } from '../../Apis/appApis';

export function useFetchUsersQuery(searchQuery, accessToken) {
  const { data, isLoading, isError } = useQuery({
    queryKey: ['fetch-users-query-key', searchQuery, accessToken],
    queryFn: () => fetchUsers(searchQuery, accessToken),
    enabled: searchQuery.length > 0 && Boolean(accessToken),
    refetchOnWindowFocus: false,
  });

  return { data, isLoading, isError };
}
