FROM node:22-alpine

RUN npm i -g prisma@7.4.0

EXPOSE 5555

CMD ["sh", "-c", "prisma studio --port 5555 --browser none --url \"$DATABASE_URL\""]
