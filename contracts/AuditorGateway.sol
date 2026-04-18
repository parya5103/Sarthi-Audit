// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title AuditorGateway
 * @dev Handles payments in Sarthi (BEP-20) and stores immutable report hashes on-chain.
 */

interface IERC20 {
    function transferFrom(address sender, address recipient, uint226 amount) external returns (bool);
    function balanceOf(address account) external view returns (uint256);
}

contract AuditorGateway {
    address public owner;
    IERC20 public sarthiToken; // The Sarthi BEP-20 Token
    uint256 public auditFee = 10 * 10**18; // Default fee: 10 Sarthi

    struct AuditRecord {
        bytes32 reportHash;
        uint256 timestamp;
        string targetUrl;
    }

    mapping(address => AuditRecord[]) public userAudits;

    event AuditRegistered(address indexed user, string targetUrl, bytes32 reportHash);
    event FeeUpdated(uint256 newFee);

    modifier onlyOwner() {
        require(msg.sender == owner, "Not owner");
        _;
    }

    constructor(address _sarthiToken) {
        owner = msg.sender;
        sarthiToken = IERC20(_sarthiToken);
    }

    function setAuditFee(uint256 _newFee) external onlyOwner {
        auditFee = _newFee;
        emit FeeUpdated(_newFee);
    }

    /**
     * @dev Register an audit after off-chain analysis. 
     * The frontend calls this after the AI generates the hash.
     * Requires token approval first.
     */
    function registerAudit(string memory _targetUrl, bytes32 _reportHash) external {
        // Collect fee
        require(sarthiToken.transferFrom(msg.sender, address(this), auditFee), "Payment failed");

        userAudits[msg.sender].push(AuditRecord({
            reportHash: _reportHash,
            timestamp: block.timestamp,
            targetUrl: _targetUrl
        }));

        emit AuditRegistered(msg.sender, _targetUrl, _reportHash);
    }

    function withdrawTokens() external onlyOwner {
        uint256 balance = sarthiToken.balanceOf(address(this));
        sarthiToken.transferFrom(address(this), owner, balance);
    }
}
