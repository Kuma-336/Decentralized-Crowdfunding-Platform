// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {ContributionModule} from "./modules/ContributionModule.sol";
import {ExecutionModule} from "./modules/ExecutionModule.sol";
import {RageQuitModule} from "./modules/RageQuitModule.sol";
import {DAOStorage} from "./core/DAOStorage.sol";

contract DAOCrowdfunding is ContributionModule, ExecutionModule, RageQuitModule {
    constructor(address tokenAddress, uint256 proposalVotingDuration) DAOStorage(tokenAddress, proposalVotingDuration) {}
}
