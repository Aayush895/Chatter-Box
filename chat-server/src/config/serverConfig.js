import dotenv from 'dotenv';
dotenv.config();

export const PORT = process.env.PORT || 3000;
export const CLIENT_ENDPOINT = process.env.CLIENT_ENDPOINT;
export const CORSCONFIG = {
  origin: CLIENT_ENDPOINT,
  methods: ['GET', 'PUT', 'PATCH', 'POST', 'DELETE'],
  optionsSuccessStatus: 200,
  credentials: true,
  exposedHeaders: ['x-access-token'],
};
export const DB_URI = process.env.DB_URI;
export const JWT_SECRET = process.env.JWT_SECRET;
export const JWT_OPTIONS_FOR_REFRESH_TOKEN = {
  expiresIn: '30d',
};

export const JWT_OPTIONS_FOR_ACCESS_TOKEN = {
  expiresIn: '15m',
};

export const JWT_ACC_SECRET = process.env.JWT_ACC_SECRET;
export const LOCAL_PEER_SERVER_PORT = process.env.PEER_SERVER_PORT;
export const LOCAL_PEER_SERVER_PATH = process.env.PEER_SERVER_PATH;
