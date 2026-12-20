import { useMutation } from '@tanstack/react-query';
import { toast, Slide } from 'react-toastify';
import { uploadDocument } from '../../Apis/chatApis';
import { getErrorMessage } from '../../../utitlity';

export function useFileUploadMutation() {
  const fileUploadMutation = useMutation({
    mutationFn: async function ({ accessToken, formData }) {
      const response = await uploadDocument(accessToken, formData);
      return response;
    },
    onError: (error) => {
      const { status, description } = getErrorMessage(error);
      toast.error(`${status}: ${description}`, {
        position: 'top-right',
        autoClose: 2000,
        closeOnClick: true,
        pauseOnHover: true,
        theme: 'dark',
        transition: Slide,
      });
    },
  });

  return fileUploadMutation;
}
