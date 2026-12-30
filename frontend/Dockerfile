FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci --no-audit --no-fund
COPY . .
ENV VITE_API_URL=/api/afisha VITE_CDN_URL=/content/afisha
RUN npm run build

FROM alpine:3.22
COPY --from=build /app/dist/ /dist/
CMD ["sh", "-ec", "mkdir -p /site; for entry in /dist/*; do if [ \"$entry\" != /dist/index.html ]; then cp -R \"$entry\" /site/; fi; done; cp /dist/index.html /site/index.html.next; mv /site/index.html.next /site/index.html"]
