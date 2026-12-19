import { useQuery } from '@tanstack/react-query';
import { fetchUserInformation } from '../../Apis/authApi';

export function useFetchUserInformation(userInformation) {
  const {
    data: userProfileInformation,
    refetch: refetchUserProfileInfo,
    isFetching,
    isError,
    error,
  } = useQuery({
    queryKey: ['userProfileInfo', userInformation],
    queryFn: () => fetchUserInformation(userInformation),
    refetchOnWindowFocus: false,
    enabled: false,
  });

  return { userProfileInformation, refetchUserProfileInfo, isFetching, isError, error };
}
