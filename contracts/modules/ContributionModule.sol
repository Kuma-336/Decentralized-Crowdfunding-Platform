// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {DAOStorage} from "../core/DAOStorage.sol";
import {IERC20PermitMinimal} from "../interfaces/IERC20PermitMinimal.sol";

abstract contract ContributionModule is DAOStorage {
    // 贡献 ERC20 代币，按 1:1 增加不可转让份额
    function contribute(uint256 amount) external nonReentrant {
        require(amount > 0, "Amount must be > 0");

        bool ok = contributionToken.transferFrom(msg.sender, address(this), amount);
        require(ok, "Token transferFrom failed");

        _recordContribution(msg.sender, amount);
    }

    // 通过 EIP-2612 签名授权一次性完成贡献，无需单独发起 approve 交易
    function contributeWithPermit(
        uint256 amount,
        uint256 deadline,
        uint8 v,
        bytes32 r,
        bytes32 s
    ) external nonReentrant {
        require(amount > 0, "Amount must be > 0");

        IERC20PermitMinimal(address(contributionToken)).permit(
            msg.sender,
            address(this),
            amount,
            deadline,
            v,
            r,
            s
        );

        bool ok = contributionToken.transferFrom(msg.sender, address(this), amount);
        require(ok, "Token transferFrom failed");

        _recordContribution(msg.sender, amount);
    }

    function _recordContribution(address contributor, uint256 amount) private {
        shares[contributor] += amount;
        totalShares += amount;
        totalContributed += amount;

        emit Contributed(contributor, amount, shares[contributor]);
    }
}
