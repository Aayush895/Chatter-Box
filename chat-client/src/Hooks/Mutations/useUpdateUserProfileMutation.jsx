import { useContext } from 'react';
import { useMutation } from '@tanstack/react-query';
import { updateUserInformation } from '../../Apis/authApi';
import UserContext from '../../Context/UserContext';

export function useUpdateUserProfileMutation() {
  const { userInfo, setUserInfo } = useContext(UserContext);

  return useMutation({
    mutationFn: async function ({ accessToken, profileData, avatarFile }) {
      const formData = new FormData();
      formData.append('userName', profileData.userName ?? '');
      formData.append('email', profileData.email ?? '');

      if (profileData.newPassword) {
        formData.append('currentPassword', profileData.currentPassword ?? '');
        formData.append('newPassword', profileData.newPassword);
      }

      if (avatarFile) {
        formData.append('image', avatarFile);
      }

      const response = await updateUserInformation(formData, accessToken);
      return response;
    },
    onSuccess: (response) => {
      const updatedUser = response?.data || {};

      setUserInfo({
        ...userInfo,
        userName: updatedUser.userName || userInfo.userName,
        email: updatedUser.email || userInfo.email,
        avatarUrl: updatedUser.avatarUrl || userInfo.avatarUrl,
      });
    },
  });
}
