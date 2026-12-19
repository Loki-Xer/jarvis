FROM lokixer/runtime:latest
WORKDIR /jarvis

#temp
RUN apt-get update && apt-get install -y curl ca-certificates \
    && curl -fsSL https://deb.nodesource.com/setup_24.x | bash - \
    && apt-get install -y nodejs \
    && node -v \
    && npm -v \
    && rm -rf /var/lib/apt/lists/*

RUN git clone https://github.com/Loki-Xer/jarvis.git .
RUN yarn install --network-concurrency 1
CMD ["npm", "start"]
