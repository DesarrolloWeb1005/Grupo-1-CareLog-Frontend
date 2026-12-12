FROM node:22-bookworm-slim

WORKDIR /app

# Instalar dependencias
COPY package*.json ./

RUN npm ci

# Copiar proyecto
COPY . .

EXPOSE 5173

CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]
