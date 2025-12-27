// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";
import "@openzeppelin/contracts/utils/cryptography/MessageHashUtils.sol";

contract AuthorizationManager {
    using ECDSA for bytes32;
    using MessageHashUtils for bytes32;

    address public immutable authorizedSigner;

    mapping(bytes32 => bool) private usedAuthorizations;

    event AuthorizationUsed(bytes32 indexed authorizationHash);

    constructor(address _authorizedSigner) {
        require(_authorizedSigner != address(0), "Invalid signer");
        authorizedSigner = _authorizedSigner;
    }

    function verifyAuthorization(
        address vault,
        address recipient,
        uint256 amount,
        uint256 nonce,
        bytes calldata signature
    ) external returns (bool) {
        bytes32 authHash = keccak256(
            abi.encodePacked(
                vault,
                block.chainid,
                recipient,
                amount,
                nonce
            )
        );

        require(!usedAuthorizations[authHash], "Authorization already consumed");

        bytes32 signedHash = authHash.toEthSignedMessageHash();
        address recoveredSigner = signedHash.recover(signature);

        require(recoveredSigner == authorizedSigner, "Invalid authorization");

        usedAuthorizations[authHash] = true;
        emit AuthorizationUsed(authHash);

        return true;
    }

    function isAuthorizationUsed(bytes32 authHash) external view returns (bool) {
        return usedAuthorizations[authHash];
    }
}