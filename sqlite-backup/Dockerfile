FROM alpine:3
RUN apk add --no-cache sqlite
COPY backup.sh /backup.sh
ENTRYPOINT ["sh", "/backup.sh"]
