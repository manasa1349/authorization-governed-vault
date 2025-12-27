# Authorization-Governed Vault System

## Overview

This repository contains a secure authorization-governed vault system implemented using Solidity and Hardhat.
The system demonstrates a clean separation between **asset custody** and **permission validation**, a pattern commonly used in production Web3 protocols to reduce risk and improve clarity.

Funds are held in a vault contract, while withdrawals are permitted only after explicit authorization is validated by a separate authorization manager contract.

---

## Architecture

The system consists of two on-chain contracts:

### AuthorizationManager

Responsibilities:

* Validates off-chain generated withdrawal authorizations
* Verifies ECDSA signatures
* Ensures each authorization is used exactly once
* Tracks consumed authorizations to prevent replay

Each authorization is tightly bound to:

* A specific vault contract
* The current blockchain network (chain ID)
* A recipient address
* A withdrawal amount
* A unique nonce

---

### SecureVault

Responsibilities:

* Holds native blockchain currency
* Accepts deposits from any address
* Executes withdrawals only after authorization validation
* Updates internal state before transferring value
* Emits events for deposits and withdrawals

The vault does not perform signature verification and relies exclusively on the AuthorizationManager for permission checks.

---

## Authorization Flow

1. An authorization is generated off-chain by a trusted signer.
2. The authorization encodes:

   * Vault address
   * Chain ID
   * Recipient
   * Amount
   * Nonce
3. The authorization hash is signed using ECDSA.
4. The recipient submits the authorization to the vault.
5. The vault calls the AuthorizationManager to validate it.
6. If valid and unused:

   * The authorization is marked as consumed
   * Funds are transferred
   * Events are emitted

---

## Security Properties

The system enforces the following guarantees:

* Deposits are permissionless
* Withdrawals require valid authorization
* Authorizations cannot be reused
* Authorizations are bound to vault and network context
* Vault balance cannot become negative
* State changes occur before value transfers
* Unauthorized callers cannot influence privileged actions

---

## Repository Structure

```
.
├── contracts/
│   ├── AuthorizationManager.sol
│   └── SecureVault.sol
├── scripts/
│   └── deploy.js
├── test/
│   └── system.spec.js
├── docker/
│   ├── Dockerfile
│   └── entrypoint.sh
├── docker-compose.yml
├── hardhat.config.js
├── package.json
├── .dockerignore
├── .gitignore
└── README.md
```

---

## Running the Project Locally

### Prerequisites

* Docker
* Docker Compose

No additional setup is required.

---

### Build and Run

From the project root:

```
docker-compose up --build
```

This will:

* Install dependencies
* Compile smart contracts
* Start a local Hardhat blockchain
* Run automated tests
* Deploy AuthorizationManager
* Deploy SecureVault
* Expose a JSON-RPC endpoint at `http://localhost:8545`

Deployed contract addresses are printed to the logs.

---

## Automated Tests

Automated tests are included and run automatically when the container starts.

The tests verify:

* Deposits from arbitrary addresses
* Successful withdrawal with valid authorization
* Prevention of authorization replay
* Rejection of modified recipient or amount
* Rejection of withdrawals exceeding vault balance
* Rejection of forged signatures

All tests are located in the `test/` directory.

---

## Reproducibility

The entire system is Dockerized and reproducible.
Running `docker-compose up --build` is sufficient to observe and interact with the deployed system.

No public blockchain deployment is required.

---

## Assumptions and Limitations

* A single trusted signer is used for authorization issuance
* Only native currency transfers are supported
* Off-chain authorization generation is outside the scope of this repository

---

## License

MIT

---
## Conclusion

This project demonstrates a secure authorization-based withdrawal mechanism with clear separation of responsibilities between contracts. The system enforces strict permission scoping, replay protection, and deterministic state transitions while remaining fully reproducible through Docker.