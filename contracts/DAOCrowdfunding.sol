// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;
// ERC20 最小接口
interface IERC20 {
    function transfer(address to, uint256 amount) external returns (bool);
    function transferFrom(address from, address to, uint256 amount) external returns (bool);
    function balanceOf(address account) external view returns (uint256);
}

contract DAOCrowdfunding {
    IERC20 public immutable contributionToken;
    uint256 public immutable votingDuration;

    uint256 public totalShares;
    uint256 public totalContributed;
    uint256 public proposalCount;

    // 出资份额: 1 token = 1 share, 只累计不可转让
    mapping(address => uint256) public shares;
    // 记录某提案下某地址是否已投票
    mapping(uint256 => mapping(address => bool)) public hasVoted;

    struct Proposal {
        address proposer;
        address recipient;
        uint256 amount;
        string description;
        uint256 yesVotes;
        uint256 noVotes;
        uint256 endTime;
        bool executed;
    }

    mapping(uint256 => Proposal) public proposals;

    bool private _locked;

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
    event ProposalExecuted(uint256 indexed proposalId, bool passed, uint256 amountTransferred);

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

    constructor(address tokenAddress, uint256 proposalVotingDuration) {
        require(tokenAddress != address(0), "Token address is zero");
        require(proposalVotingDuration > 0, "Voting duration is zero");
        contributionToken = IERC20(tokenAddress);
        votingDuration = proposalVotingDuration;
    }

    // 贡献 ERC20 代币, 按 1:1 获得份额
    function contribute(uint256 amount) external nonReentrant {
        require(amount > 0, "Amount must be > 0");

        // 先转账再记账, 避免未到账就增加份额
        bool ok = contributionToken.transferFrom(msg.sender, address(this), amount);
        require(ok, "Token transferFrom failed");

        shares[msg.sender] += amount;
        totalShares += amount;
        totalContributed += amount;

        emit Contributed(msg.sender, amount, shares[msg.sender]);
    }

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

        emit ProposalCreated(proposalId, msg.sender, recipient, amount, description, p.endTime);
    }

    // 对提案投票, 按份额加权(yes/no)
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
        require(block.timestamp < p.endTime, "Voting ended");

        uint256 weight = shares[msg.sender];
        require(weight > 0, "No voting weight");

        // 先标记已投票, 防止重复投票
        hasVoted[proposalId][msg.sender] = true;

        if (support) {
            p.yesVotes += weight;
        } else {
            p.noVotes += weight;
        }

        emit VoteCast(proposalId, msg.sender, support, weight);
    }

    // 执行提案: 到期后且赞成票大于反对票时通过
    function executeProposal(
        uint256 proposalId
    ) external validProposal(proposalId) notExecuted(proposalId) nonReentrant {
        Proposal storage p = proposals[proposalId];
        require(block.timestamp >= p.endTime, "Voting not ended");

        bool passed = p.yesVotes > p.noVotes;

        // 先更新状态再做外部调用(CEI)
        p.executed = true;

        uint256 transferred = 0;
        if (passed) {
            require(
                contributionToken.balanceOf(address(this)) >= p.amount,
                "Insufficient treasury balance"
            );
            bool ok = contributionToken.transfer(p.recipient, p.amount);
            require(ok, "Token transfer failed");
            transferred = p.amount;
        }

        emit ProposalExecuted(proposalId, passed, transferred);
    }

    // 查看提案是否通过和是否可执行
    function proposalStatus(
        uint256 proposalId
    ) external view validProposal(proposalId) returns (bool passed, bool executable) {
        Proposal storage p = proposals[proposalId];
        passed = p.yesVotes > p.noVotes;
        executable = !p.executed && block.timestamp >= p.endTime;
    }

    // 显式声明: 份额不可转让
    function transferShares(address, uint256) external pure {
        revert("Shares are non-transferable");
    }
}
