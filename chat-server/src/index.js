import express from 'express';
import { createServer } from 'http';
import { PeerServer } from 'peer';
import cors from 'cors';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import sequelize from './config/databaseConfig.js';
import initializeSocketServer from './sockets/socket.js';
import {
  CORSCONFIG,
  LOCAL_PEER_SERVER_PATH,
  LOCAL_PEER_SERVER_PORT,
  PORT,
} from './config/serverConfig.js';
import logger from '../logger.js';
import { v0routerInstance } from './routes/index.route.js';
// Setup a basic express server
const app = express();
const httpServer = createServer(app);

const peerServer = PeerServer({
  port: LOCAL_PEER_SERVER_PORT,
  path: LOCAL_PEER_SERVER_PATH,
});

app.use(cookieParser());
app.use(cors(CORSCONFIG));
// logger configurations
const morganFormat = ':method :url :status :response-time ms';

app.use(
  morgan(morganFormat, {
    stream: {
      write: message => {
        const logObject = {
          method: message.split(' ')[0],
          url: message.split(' ')[1],
          status: message.split(' ')[2],
          responseTime: message.split(' ')[3],
        };
        logger.info(JSON.stringify(logObject));
      },
    },
  })
);

app.use(express.urlencoded({ extended: true }));
app.use(express.json());

const io = initializeSocketServer(httpServer);

// Assign io to the app object as an object property so that socket server instance can be accessed in the controller as well.
app.io = io;
// Routes
app.use('/api', v0routerInstance);

httpServer.listen(PORT, async () => {
  try {
    await sequelize.authenticate();
    console.log('Connection has been established successfully.');
    await sequelize.sync();
  } catch (error) {
    console.error('Unable to connect to the database:', error);
  }

  console.log(`Server is up and running on port: ${PORT}`);
});
