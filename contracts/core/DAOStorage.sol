// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {IERC20Minimal} from "../interfaces/IERC20Minimal.sol";
import {IDAOEvents} from "../interfaces/IDAOEvents.sol";

abstract contract DAOStorage is IDAOEvents {
    IERC20Minimal public immutable contributionToken;
    uint256 public immutable votingDuration;

    uint256 public totalShares;
    uint256 public totalContributed;
    uint256 public proposalCount;
    uint256 public reservedFunds;

    // 1 token = 1 share，份额仅支持累计和销毁，不支持转让
    mapping(address => uint256) public shares;
    // 提案投票去重: proposalId => voter => voted
    mapping(uint256 => mapping(address => bool)) public hasVoted;
    // 记录成员投过赞成票的最高提案索引 + 1，用于 rageQuit 约束
    mapping(address => uint256) public highestYesVoteIndexPlusOne;

    struct Proposal {
        address proposer;
        address recipient;
        uint256 amount;
        string description;
        uint256 yesVotes;
        uint256 noVotes;
        uint256 endTime;
        bool finalized;
        bool passed;
        bool executed;
    }

    mapping(uint256 => Proposal) public proposals;

    bool private _locked;

    constructor(address tokenAddress, uint256 proposalVotingDuration) {
        require(tokenAddress != address(0), "Token address is zero");
        require(proposalVotingDuration > 0, "Voting duration is zero");
        contributionToken = IERC20Minimal(tokenAddress);
        votingDuration = proposalVotingDuration;
    }

    modifier nonReentrant() {
        require(!_locked, "Reentrancy blocked");
        _locked = true;
        _;
        _locked = false;
    }

    modifier onlyShareholder() {
        require(shares[msg.sender] > 0, "Not shareholder");
        _;
    }

    modifier validProposal(uint256 proposalId) {
        require(proposalId < proposalCount, "Invalid proposal");
        _;
    }

    modifier notExecuted(uint256 proposalId) {
        require(!proposals[proposalId].executed, "Proposal already executed");
        _;
    }

    modifier notVotedYet(uint256 proposalId) {
        require(!hasVoted[proposalId][msg.sender], "Already voted");
        _;
    }

    function _proposalPassed(Proposal storage p) internal view returns (bool) {
        return p.yesVotes > p.noVotes;
    }

    function _availableTreasury() internal view returns (uint256) {
        uint256 treasuryBalance = contributionToken.balanceOf(address(this));
        require(treasuryBalance >= reservedFunds, "Reserved exceeds treasury");
        return treasuryBalance - reservedFunds;
    }

    function transferShares(address, uint256) external pure {
        revert("Shares are non-transferable");
    }
}
