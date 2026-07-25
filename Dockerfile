FROM node:22-alpine

LABEL org.opencontainers.image.title="ICP Scout" \
      org.opencontainers.image.description="Evidence-first company discovery from the public web" \
      org.opencontainers.image.source="https://github.com/GrimmReaper0/icp-scout" \
      org.opencontainers.image.licenses="MIT"

WORKDIR /home/node/app

COPY --chown=node:node package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts --no-audit --no-fund

COPY --chown=node:node . .
RUN mkdir -p /home/node/app/.icpscout/runs && chown -R node:node /home/node/app/.icpscout

USER node
EXPOSE 7331

ENTRYPOINT ["node", "src/cli.mjs"]
CMD ["serve", "--host", "0.0.0.0", "--port", "7331"]
