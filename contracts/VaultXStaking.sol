// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

contract VaultXStaking is Ownable, ReentrancyGuard {
    IERC20 public stakingToken;
    address public treasury;

    struct Position {
        uint256 amount;
        uint256 startTime;
        uint256 lockPeriod; // 30, 90, 180 gün (saniye cinsinden)
        uint256 lastRewardBlock;
        uint256 multiplier; // 100 (1x), 150 (1.5x), 200 (2x)
        bool isActive;
    }

    // Kullanıcı adresi -> Pozisyon listesi
    mapping(address => Position[]) public userPositions;
    
    uint256 public constant REWARD_PER_BLOCK = 1e15; // Örnek: Blok başına 0.001 token
    uint256 public constant PENALTY_RATE = 10; // %10

    event Staked(address indexed user, uint256 amount, uint256 period);
    event Unstaked(address indexed user, uint256 amount, uint256 penalty);
    event RewardClaimed(address indexed user, uint256 reward);

    constructor(address _token, address _treasury) Ownable(msg.sender) {
        stakingToken = IERC20(_token);
        treasury = _treasury;
    }

    function stake(uint256 _amount, uint256 _period) external nonReentrant {
        require(_amount > 0, "Miktar 0 olamaz");
        uint256 multiplier = _getMultiplier(_period);
        require(multiplier > 0, "Gecersiz kilit suresi");

        stakingToken.transferFrom(msg.sender, address(this), _amount);

        userPositions[msg.sender].push(Position({
            amount: _amount,
            startTime: block.timestamp,
            lockPeriod: _period,
            lastRewardBlock: block.number,
            multiplier: multiplier,
            isActive: true
        }));

        emit Staked(msg.sender, _amount, _period);
    }

    function _getMultiplier(uint256 _period) internal pure returns (uint256) {
        if (_period == 30 days) return 100;
        if (_period == 90 days) return 150;
        if (_period == 180 days) return 200;
        return 0;
    }

    // Görevde istenen "Per-block reward accrual" mantığı
    function calculatePendingRewards(address _user, uint256 _pid) public view returns (uint256) {
        Position storage pos = userPositions[_user][_pid];
        if (!pos.isActive) return 0;

        uint256 blocksPassed = block.number - pos.lastRewardBlock;
        // Ödül = (Blok sayısı * Blok başı ödül * APY Çarpanı) / 100
        return (blocksPassed * REWARD_PER_BLOCK * pos.multiplier) / 100;
    }

    function unstake(uint256 _pid) external nonReentrant {
        Position storage pos = userPositions[msg.sender][_pid];
        require(pos.isActive, "Pozisyon aktif degil");
        
        uint256 amountToReturn = pos.amount;
        uint256 penalty = 0;

        // Erken çıkış kontrolü
        if (block.timestamp < pos.startTime + pos.lockPeriod) {
            penalty = (amountToReturn * PENALTY_RATE) / 100;
            amountToReturn -= penalty;
            stakingToken.transfer(treasury, penalty);
        }

        pos.isActive = false;
        stakingToken.transfer(msg.sender, amountToReturn);
        
        emit Unstaked(msg.sender, amountToReturn, penalty);
    }
}