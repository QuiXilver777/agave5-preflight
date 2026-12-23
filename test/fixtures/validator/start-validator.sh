#!/usr/bin/env bash
exec agave-validator \
  --identity /home/sol/validator-keypair.json \
  --tower \
  --no-poh-speed-test \
  --require-tower \
  --poh-pinned-cpu-core 5 \
  --bind-address 10.0.0.1 \
  --bind-address 10.0.0.2 \
  --account-index program-id \
  --account-index-include-key 11111111111111111111111111111111 \
  --accounts-index-scan-results-limit-mb 100 \
  --rpc-port 8899 \
  --no-voting
