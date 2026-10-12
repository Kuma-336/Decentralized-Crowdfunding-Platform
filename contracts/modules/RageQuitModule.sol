// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {DAOStorage} from "../core/DAOStorage.sol";

abstract contract RageQuitModule is DAOStorage {
    // 检查成员是否满足 rageQuit 条件:
    // 若投过赞成票，则其最高赞成票提案必须 finalized
    function canRageQuit(address member) public view returns (bool) {
        uint256 indexPlusOne = highestYesVoteIndexPlusOne[member];
        if (indexPlusOne == 0) {
            return true;
        }
        return proposals[indexPlusOne - 1].finalized;
    }

    // 预览本次 rageQuit 可退出金额
    function previewRageQuit(
        uint256 sharesToBurn
    ) public view onlyShareholder returns (uint256 payout, uint256 availableTreasury) {
        require(sharesToBurn > 0, "Shares must be > 0");
        require(shares[msg.sender] >= sharesToBurn, "Insufficient shares");
        require(totalShares > 0, "No shares in DAO");

        availableTreasury = _availableTreasury();
        payout = (availableTreasury * sharesToBurn) / totalShares;
    }

    // 退出: 销毁份额并按比例领取未锁定金库
    function rageQuit(uint256 sharesToBurn) external nonReentrant onlyShareholder {
        require(canRageQuit(msg.sender), "Finalize your highest YES proposal first");

        (uint256 payout, ) = previewRageQuit(sharesToBurn);

        shares[msg.sender] -= sharesToBurn;
        totalShares -= sharesToBurn;

        bool ok = contributionToken.transfer(msg.sender, payout);
        require(ok, "Token transfer failed");

        emit RageQuit(msg.sender, sharesToBurn, payout);
    }
}
