import axiosInstance from './axiosConfig';

export async function registerUser(userInformation) {
  const serverResponse = await axiosInstance.post('/sign-up', userInformation);

  return serverResponse.data;
}

export async function loginUser(userInfo) {
  const serverResponse = await axiosInstance.post('/login', userInfo);

  return serverResponse.data;
}

export async function logoutUser() {
  const serverResponse = await axiosInstance.post('/logout');

  return serverResponse.data;
}

export async function refreshAccessToken() {
  const serverResponse = await axiosInstance.get('/refresh');

  return serverResponse.data;
}
