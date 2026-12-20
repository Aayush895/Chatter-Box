FROM node:22-alpine AS build
WORKDIR /app

# Vite reads these at build time. Pass them with --build-arg or Compose build args.
ARG VITE_BACKEND_ENDPOINT
ARG VITE_SOCKET_ENDPOINT
ARG VITE_PEER_HOST
ARG VITE_PEER_PORT
ARG VITE_LOCAL_PEER_SERVER_PATH

ENV VITE_BACKEND_ENDPOINT=$VITE_BACKEND_ENDPOINT
ENV VITE_SOCKET_ENDPOINT=$VITE_SOCKET_ENDPOINT
ENV VITE_PEER_HOST=$VITE_PEER_HOST
ENV VITE_PEER_PORT=$VITE_PEER_PORT
ENV VITE_LOCAL_PEER_SERVER_PATH=$VITE_LOCAL_PEER_SERVER_PATH

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

FROM nginx:alpine

COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
