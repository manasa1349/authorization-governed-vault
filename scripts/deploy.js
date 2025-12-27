const hre = require("hardhat");

async function main() {
  const { ethers } = hre;

  const [deployer, signer] = await ethers.getSigners();
  const network = await ethers.provider.getNetwork();

  console.log("Network Chain ID:", network.chainId);
  console.log("Authorized signer:", signer.address);

  // Deploy AuthorizationManager
  const AuthorizationManager = await ethers.getContractFactory(
    "AuthorizationManager"
  );
  const authManager = await AuthorizationManager.deploy(signer.address);
  await authManager.waitForDeployment();

  const authManagerAddress = await authManager.getAddress();
  console.log("AuthorizationManager deployed at:", authManagerAddress);

  // Deploy SecureVault
  const SecureVault = await ethers.getContractFactory("SecureVault");
  const vault = await SecureVault.deploy(authManagerAddress);
  await vault.waitForDeployment();

  const vaultAddress = await vault.getAddress();
  console.log("SecureVault deployed at:", vaultAddress);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
