// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {ProposalModule} from "./ProposalModule.sol";

abstract contract ExecutionModule is ProposalModule {
    // 执行提案: 需先 finalized 且通过
    function executeProposal(
        uint256 proposalId
    ) external nonReentrant validProposal(proposalId) notExecuted(proposalId) {
        Proposal storage p = proposals[proposalId];

        if (!p.finalized) {
            finalizeProposal(proposalId);
        }

        require(p.finalized, "Proposal not finalized");
        require(p.passed, "Proposal not passed");

        p.executed = true;

        require(reservedFunds >= p.amount, "Reserved funds mismatch");
        reservedFunds -= p.amount;

        require(
            contributionToken.balanceOf(address(this)) >= p.amount,
            "Insufficient treasury balance"
        );
        bool ok = contributionToken.transfer(p.recipient, p.amount);
        require(ok, "Token transfer failed");

        emit ProposalExecuted(proposalId, p.amount);
    }
}
