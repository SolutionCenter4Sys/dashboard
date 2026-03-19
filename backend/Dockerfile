FROM node:20-alpine

WORKDIR /app

# Instalar dependências
COPY package*.json ./
RUN npm install

# Copiar os arquivos do projeto
COPY . .

# Fazer o build (TypeScript para dist/)
RUN npm run build

# Expor a porta que a aplicação usa
EXPOSE 3001

# Iniciar o servidor com a build gerada
CMD ["npm", "start"]
