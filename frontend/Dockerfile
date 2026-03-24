ARG NODE_VERSION=22-alpine

FROM node:${NODE_VERSION} AS build

WORKDIR /app

COPY package.json tsconfig.json vite.config.ts index.html ./
COPY src ./src

RUN npm install
RUN npm run build

FROM nginx:1.29-alpine

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
