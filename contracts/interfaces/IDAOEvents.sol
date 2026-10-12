// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

interface IDAOEvents {
    event Contributed(address indexed contributor, uint256 amount, uint256 newShares);
    event ProposalCreated(
        uint256 indexed proposalId,
        address indexed proposer,
        address indexed recipient,
        uint256 amount,
        string description,
        uint256 endTime
    );
    event VoteCast(uint256 indexed proposalId, address indexed voter, bool support, uint256 weight);
    event ProposalFinalized(uint256 indexed proposalId, bool passed, uint256 reservedFundsAfter);
    event ProposalExecuted(uint256 indexed proposalId, uint256 amountTransferred);
    event RageQuit(address indexed member, uint256 burnedShares, uint256 payout);
}
