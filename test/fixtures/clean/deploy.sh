#!/bin/bash
# not a validator: uses --tower? no
solana program deploy target/deploy/x.so
solana total-supply
echo "--tower-crane is unrelated"
