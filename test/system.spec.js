const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("Authorization-Governed Vault System", function () {
  let authManager, vault;
  let signer, depositor, recipient, attacker;

  beforeEach(async () => {
    [signer, depositor, recipient, attacker] = await ethers.getSigners();

    // Deploy AuthorizationManager
    const Auth = await ethers.getContractFactory("AuthorizationManager");
    authManager = await Auth.deploy(signer.address);
    await authManager.waitForDeployment();

    // Deploy SecureVault
    const Vault = await ethers.getContractFactory("SecureVault");
    vault = await Vault.deploy(await authManager.getAddress());
    await vault.waitForDeployment();

    // Deposit 10 ETH into vault
    await depositor.sendTransaction({
      to: await vault.getAddress(),
      value: ethers.parseEther("10")
    });
  });

  /**
   * Requirement: Any address can deposit funds
   */
  it("accepts deposits from any address", async () => {
    const balance = await ethers.provider.getBalance(
      await vault.getAddress()
    );
    expect(balance).to.equal(ethers.parseEther("10"));
  });

  /**
   * Requirement: Withdrawal succeeds only with valid authorization
   */
  it("allows withdrawal with valid authorization exactly once", async () => {
    const amount = ethers.parseEther("2");
    const nonce = 1;

    const hash = ethers.solidityPackedKeccak256(
      ["address", "uint256", "address", "uint256", "uint256"],
      [
        await vault.getAddress(),
        (await ethers.provider.getNetwork()).chainId,
        recipient.address,
        amount,
        nonce
      ]
    );

    const signature = await signer.signMessage(
      ethers.getBytes(hash)
    );

    await expect(
      vault.withdraw(recipient.address, amount, nonce, signature)
    ).to.changeEtherBalances(
      [vault, recipient],
      [-amount, amount]
    );
  });

  /**
   * Requirement: Authorization cannot be reused
   */
  it("rejects reused authorization", async () => {
    const amount = ethers.parseEther("1");
    const nonce = 2;

    const hash = ethers.solidityPackedKeccak256(
      ["address", "uint256", "address", "uint256", "uint256"],
      [
        await vault.getAddress(),
        (await ethers.provider.getNetwork()).chainId,
        recipient.address,
        amount,
        nonce
      ]
    );

    const signature = await signer.signMessage(
      ethers.getBytes(hash)
    );

    await vault.withdraw(recipient.address, amount, nonce, signature);

    await expect(
      vault.withdraw(recipient.address, amount, nonce, signature)
    ).to.be.revertedWith("Authorization already consumed");
  });

  /**
   * Requirement: Authorization is bound to recipient & amount
   */
  it("rejects authorization with modified amount or recipient", async () => {
    const amount = ethers.parseEther("1");
    const nonce = 3;

    const hash = ethers.solidityPackedKeccak256(
      ["address", "uint256", "address", "uint256", "uint256"],
      [
        await vault.getAddress(),
        (await ethers.provider.getNetwork()).chainId,
        recipient.address,
        amount,
        nonce
      ]
    );

    const signature = await signer.signMessage(
      ethers.getBytes(hash)
    );

    await expect(
      vault.withdraw(attacker.address, amount, nonce, signature)
    ).to.be.revertedWith("Invalid authorization");
  });

  /**
   * Requirement: Vault balance never goes negative
   */
  it("rejects withdrawals exceeding vault balance", async () => {
    const amount = ethers.parseEther("50");
    const nonce = 4;

    const hash = ethers.solidityPackedKeccak256(
      ["address", "uint256", "address", "uint256", "uint256"],
      [
        await vault.getAddress(),
        (await ethers.provider.getNetwork()).chainId,
        recipient.address,
        amount,
        nonce
      ]
    );

    const signature = await signer.signMessage(
      ethers.getBytes(hash)
    );

    await expect(
      vault.withdraw(recipient.address, amount, nonce, signature)
    ).to.be.revertedWith("Vault balance too low");
  });

  /**
   * Requirement: Unauthorized callers cannot influence state
   */
  it("rejects forged signatures", async () => {
    const amount = ethers.parseEther("1");
    const nonce = 5;

    const fakeHash = ethers.solidityPackedKeccak256(
      ["string"],
      ["forged authorization"]
    );

    const fakeSig = await attacker.signMessage(
      ethers.getBytes(fakeHash)
    );

    await expect(
      vault.withdraw(recipient.address, amount, nonce, fakeSig)
    ).to.be.reverted;
  });
});