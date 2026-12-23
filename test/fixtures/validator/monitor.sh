#!/bin/sh
# monitoring script for a validator
solana supply --url http://127.0.0.1:8899
solana total-supply --url http://127.0.0.1:8899
solana largest-accounts
curl -s http://127.0.0.1:8899 -d '{"jsonrpc":"2.0","id":1,"method":"getSupply"}'
