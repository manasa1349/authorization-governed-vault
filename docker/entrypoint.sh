#!/bin/sh
set -e

echo "Hardhat version (local):"
./node_modules/.bin/hardhat --version

echo "Compiling contracts..."
./node_modules/.bin/hardhat compile

echo "Starting local Hardhat node..."
./node_modules/.bin/hardhat node &
sleep 5

echo "Running automated tests..."
./node_modules/.bin/hardhat test

echo "Deploying contracts..."
./node_modules/.bin/hardhat run scripts/deploy.js --network localhost

echo "System ready on http://localhost:8545"
tail -f /dev/null