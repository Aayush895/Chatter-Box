import { Router } from 'express';
import {
  signupController,
  loginController,
  logoutController,
  refreshTokensController,
  fetchUserInformationController,
  updateUserInformationController,
} from '../../../controllers/auth.controller.js';
import { jwtAuthMiddleware } from '../../../middlewares/jwtAuthMiddleware.js';
import { fileUploadMiddleWare } from '../../../middlewares/fileuploadMiddleware.js';

const authRouterInstance = Router();
authRouterInstance.post(
  '/sign-up',
  fileUploadMiddleWare().single('image'),
  signupController
);
authRouterInstance.post('/login', loginController);
authRouterInstance.post('/logout', logoutController);
authRouterInstance.get('/refresh', jwtAuthMiddleware, refreshTokensController);
authRouterInstance.post('/user', jwtAuthMiddleware, fetchUserInformationController);
authRouterInstance.patch(
  '/user',
  jwtAuthMiddleware,
  fileUploadMiddleWare().single('image'),
  updateUserInformationController
);
export { authRouterInstance };
