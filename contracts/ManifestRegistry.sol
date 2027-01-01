// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @notice Records a digest under the submitting address. No identity claims.
contract ManifestRegistry {
    mapping(address => mapping(bytes32 => uint32)) public versions;
    event Registered(address indexed author, bytes32 indexed digest, uint32 version);

    function register(bytes32 digest, uint32 version) external {
        require(digest != bytes32(0) && version != 0, "Empty input");
        require(versions[msg.sender][digest] == 0, "Already recorded");
        versions[msg.sender][digest] = version;
        emit Registered(msg.sender, digest, version);
    }
}
