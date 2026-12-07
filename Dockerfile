FROM oven/bun:debian

WORKDIR /app

COPY package.json package.json

RUN bun install --production

COPY ./resources/ ./resources/
COPY ./src/ ./src/
COPY ./.env ./.env
COPY ./lib/ ./lib/

CMD [ "bun", "src/Main.ts" ]
