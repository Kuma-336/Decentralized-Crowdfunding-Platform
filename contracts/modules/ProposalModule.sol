// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {DAOStorage} from "../core/DAOStorage.sol";

abstract contract ProposalModule is DAOStorage {
    // 创建提案: 收款地址、金额、描述
    function createProposal(
        address recipient,
        uint256 amount,
        string calldata description
    ) external onlyShareholder returns (uint256 proposalId) {
        require(recipient != address(0), "Recipient is zero");
        require(amount > 0, "Amount must be > 0");
        require(bytes(description).length > 0, "Description is empty");

        proposalId = proposalCount;
        proposalCount += 1;

        Proposal storage p = proposals[proposalId];
        p.proposer = msg.sender;
        p.recipient = recipient;
        p.amount = amount;
        p.description = description;
        p.endTime = block.timestamp + votingDuration;

        emit ProposalCreated(
            proposalId,
            msg.sender,
            recipient,
            amount,
            description,
            p.endTime
        );
    }

    // 投票: 按份额加权，禁止重复投票
    function vote(
        uint256 proposalId,
        bool support
    )
        external
        onlyShareholder
        validProposal(proposalId)
        notExecuted(proposalId)
        notVotedYet(proposalId)
    {
        Proposal storage p = proposals[proposalId];
        require(!p.finalized, "Proposal finalized");
        require(block.timestamp < p.endTime, "Voting ended");

        uint256 weight = shares[msg.sender];
        require(weight > 0, "No voting weight");

        hasVoted[proposalId][msg.sender] = true;

        if (support) {
            p.yesVotes += weight;
            uint256 indexPlusOne = proposalId + 1;
            if (indexPlusOne > highestYesVoteIndexPlusOne[msg.sender]) {
                highestYesVoteIndexPlusOne[msg.sender] = indexPlusOne;
            }
        } else {
            p.noVotes += weight;
        }

        emit VoteCast(proposalId, msg.sender, support, weight);
    }

    // 结算提案: 投票结束后可结算，若通过则锁定预算
    function finalizeProposal(uint256 proposalId) public validProposal(proposalId) {
        Proposal storage p = proposals[proposalId];
        require(!p.finalized, "Already finalized");
        require(block.timestamp >= p.endTime, "Voting not ended");

        p.finalized = true;
        p.passed = _proposalPassed(p);

        if (p.passed) {
            reservedFunds += p.amount;
        }

        emit ProposalFinalized(proposalId, p.passed, reservedFunds);
    }

    // 查看提案状态
    function proposalStatus(
        uint256 proposalId
    )
        external
        view
        validProposal(proposalId)
        returns (bool passed, bool executable, bool finalized, bool executed)
    {
        Proposal storage p = proposals[proposalId];
        passed = p.passed;
        executable = p.finalized && p.passed && !p.executed;
        finalized = p.finalized;
        executed = p.executed;
    }
}
