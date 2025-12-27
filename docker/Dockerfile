FROM node:18-alpine

WORKDIR /app

COPY package.json ./
RUN npm install --legacy-peer-deps

COPY . .

RUN chmod +x docker/entrypoint.sh

CMD ["sh", "./docker/entrypoint.sh"]