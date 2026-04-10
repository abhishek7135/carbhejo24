FROM node:22-alpine
WORKDIR /app
COPY package.json package.json
COPY tsconfig.base.json tsconfig.base.json
COPY apps/web/package.json apps/web/package.json
COPY packages/shared/package.json packages/shared/package.json
RUN npm install
COPY . .
RUN npm run build --workspace packages/shared && npm run build --workspace apps/web
EXPOSE 5173
CMD ["npm", "run", "start", "--workspace", "apps/web"]
