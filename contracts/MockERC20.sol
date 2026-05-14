// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";

contract MockERC20 is ERC20 {
    constructor() ERC20("Mock Token", "MTK") {
        // 给部署者铸造 100 万个测试币
        _mint(msg.sender, 1000000 * 10 ** decimals());
    }
}