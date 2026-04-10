FROM node:22-alpine
WORKDIR /app
COPY package.json package.json
COPY tsconfig.base.json tsconfig.base.json
COPY apps/api/package.json apps/api/package.json
COPY packages/shared/package.json packages/shared/package.json
RUN npm install
COPY . .
RUN npm run build --workspace packages/shared && npm run build --workspace apps/api
EXPOSE 4000
CMD ["npm", "run", "start", "--workspace", "apps/api"]
