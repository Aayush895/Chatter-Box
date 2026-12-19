import { useContext } from 'react';
import { useMutation } from '@tanstack/react-query';
import UserContext from '../../Context/UserContext';
import { registerUser } from '../../Apis/authApi';

export function useRegisterUserMutation(userInformation, avatarFile) {
  const { userInfo, setUserInfo } = useContext(UserContext);
  const mutation = useMutation({
    mutationFn: async function () {
      if (userInformation.password !== userInformation.confirmPassword) {
        throw new Error('Passwords do not match');
      }

      const formData = new FormData();
      formData.append('userName', userInformation.userName);
      formData.append('email', userInformation.email);
      formData.append('password', userInformation.password);
      formData.append('confirmPassword', userInformation.confirmPassword);

      if (avatarFile) {
        formData.append('image', avatarFile);
      }

      const userResponse = await registerUser(formData);
      return userResponse;
    },
    onSuccess: (data) => {
      setUserInfo({
        ...userInfo,
        userName: data.data.userName,
        email: data.data.email,
        avatarUrl: data.data.avatarUrl,
      });
    },
  });

  return mutation;
}
