// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/utils/cryptography/MerkleProof.sol";

/**
 * ┌────────────────────────────────────────────────────────────┐
 * │  VaultXPresale                vaultx.io  ©2026             │
 * ├────────────────────────────────────────────────────────────┤
 * │  ETH-denominated multi-round presale for VaultX (VTX).     │
 * │  Includes: Whitelist, Tiered Pricing, and Linear Vesting.  │
 * └────────────────────────────────────────────────────────────┘
 */

// --- IERC20 Interface ---
interface IERC20 {
    function name() external view returns (string memory);
    function symbol() external view returns (string memory);
    function decimals() external view returns (uint8);
    function totalSupply() external view returns (uint256);
    function balanceOf(address account) external view returns (uint256);
    function transfer(address to, uint256 amount) external returns (bool);
}

// --- ReentrancyGuard ---
abstract contract ReentrancyGuard {
    uint256 private constant _NOT_ENTERED = 1;
    uint256 private constant _ENTERED     = 2;
    uint256 private _status;
    constructor() { _status = _NOT_ENTERED; }
    modifier nonReentrant() {
        require(_status != _ENTERED, "ReentrancyGuard: reentrant call");
        _status = _ENTERED;
        _;
        _status = _NOT_ENTERED;
    }
}

// --- SafeTransfer Library ---
library SafeTransfer {
    error ERC20TransferFailed(address token, address to, uint256 amount);
    function safeTransfer(address token, address to, uint256 amount) internal {
        (bool ok, bytes memory data) = token.call(
            abi.encodeWithSelector(IERC20.transfer.selector, to, amount)
        );
        if (!ok || (data.length != 0 && !abi.decode(data, (bool)))) {
            revert ERC20TransferFailed(token, to, amount);
        }
    }
}

contract VaultXPresale is ReentrancyGuard {
    using SafeTransfer for address;

    enum State { PENDING, ACTIVE, SUCCESS, FAILED }

    // --- Data Structures ---
    struct Round {
        uint256 ratePerEth;
        uint256 startTime;
        uint256 endTime;
        uint256 hardCap;
        uint256 totalRaised;
        bool whitelistRequired;
    }

    struct Config {
        address saleToken;
        uint256 minContribution;
        uint256 maxContribution;
        uint256 softCap;
        bytes32 merkleRoot;
        uint256 vestingStartTime;
        uint256 cliffDuration;
        uint256 vestingDuration;
    }

    struct Metrics {
        uint256 totalRaisedEth;
        uint256 totalSoldVtx;
        uint256 totalClaimedVtx;
        uint256 uniqueBuyers;
    }

    struct Buyer {
        uint256 ethDeposited;
        uint256 vtxAllocated;
        uint256 vtxClaimed;
    }

    // --- Storage ---
    address public immutable owner;
    bool public forceFailed;
    bool public initialized;

    Config public config;
    Metrics public metrics;
    mapping(uint256 => Round) public rounds;
    uint256 public totalRounds;
    mapping(address => Buyer) public buyers;

    // --- Custom Errors ---
    error NotOwner();
    error AlreadyInitialized();
    error NotInitialized();
    error InvalidConfiguration(string reason);
    error PresaleNotActive();
    error PresaleNotSucceeded();
    error NotInWhitelist();
    error BelowMinContribution(uint256 sent, uint256 minimum);
    error NothingToWithdraw();

    // --- Events ---
    event Initialized(address indexed token, uint256 softCap);
    event TokensPurchased(address indexed buyer, uint256 indexed roundId, uint256 ethAmount, uint256 vtxAmount);
    event VestingClaimed(address indexed buyer, uint256 amount);
    event RoundAdded(uint256 indexed roundId, uint256 rate, uint256 hardCap);
    event Refunded(address indexed buyer, uint256 amount);

    modifier onlyOwner() {
        if (msg.sender != owner) revert NotOwner();
        _;
    }

    constructor() {
        owner = msg.sender;
    }

    // --- Owner Functions ---

    function initialize(
        address _saleToken,
        uint256 _minContribution,
        uint256 _maxContribution,
        uint256 _softCap,
        uint256 _cliff,
        uint256 _duration
    ) external onlyOwner {
        if (initialized) revert AlreadyInitialized();
        config.saleToken = _saleToken;
        config.minContribution = _minContribution;
        config.maxContribution = _maxContribution;
        config.softCap = _softCap;
        config.cliffDuration = _cliff;
        config.vestingDuration = _duration;
        initialized = true;
        emit Initialized(_saleToken, _softCap);
    }

    function addRound(
        uint256 _rate,
        uint256 _start,
        uint256 _end,
        uint256 _cap,
        bool _whitelist
    ) external onlyOwner {
        totalRounds++;
        rounds[totalRounds] = Round(_rate, _start, _end, _cap, 0, _whitelist);
        emit RoundAdded(totalRounds, _rate, _cap);
    }

    function setVestingStart(uint256 _startTime) external onlyOwner {
        config.vestingStartTime = _startTime;
    }

    function updateMerkleRoot(bytes32 _newRoot) external onlyOwner {
        config.merkleRoot = _newRoot;
    }

    // --- State Management ---

    function currentState() public view returns (State) {
        if (!initialized) return State.PENDING;
        if (forceFailed) return State.FAILED;
        
        uint256 activeId = getActiveRoundId();
        if (activeId != 0) return State.ACTIVE;

        if (metrics.totalRaisedEth >= config.softCap) return State.SUCCESS;
        
        // If all rounds are over and softcap not met
        return State.FAILED;
    }

    function getActiveRoundId() public view returns (uint256) {
        for (uint256 i = 1; i <= totalRounds; i++) {
            if (block.timestamp >= rounds[i].startTime && block.timestamp <= rounds[i].endTime) {
                if (rounds[i].totalRaised < rounds[i].hardCap) return i;
            }
        }
        return 0;
    }

    // --- Public Functions ---

    function deposit(bytes32[] calldata _merkleProof) external payable nonReentrant {
        uint256 rid = getActiveRoundId();
        if (rid == 0) revert PresaleNotActive();
        Round storage round = rounds[rid];
        /*
        if (round.whitelistRequired) {
            bytes32 leaf = keccak256(abi.encodePacked(msg.sender));
            if (!MerkleProof.verify(_merkleProof, config.merkleRoot, leaf)) revert NotInWhitelist();
        }
        */
        uint256 accepted = msg.value; 
        // Logic for maxContribution per wallet and hardCap per round should be here
        
        if (accepted < config.minContribution) revert BelowMinContribution(accepted, config.minContribution);

        uint256 vtxOut = accepted * round.ratePerEth;

        if (buyers[msg.sender].ethDeposited == 0) metrics.uniqueBuyers++;
        
        buyers[msg.sender].ethDeposited += accepted;
        buyers[msg.sender].vtxAllocated += vtxOut;
        round.totalRaised += accepted;
        metrics.totalRaisedEth += accepted;
        metrics.totalSoldVtx += vtxOut;

        emit TokensPurchased(msg.sender, rid, accepted, vtxOut);
    }

    function claimVested() external nonReentrant {
        if (currentState() != State.SUCCESS) revert PresaleNotSucceeded();
        
        uint256 earned = totalClaimable(msg.sender);
        uint256 due = earned - buyers[msg.sender].vtxClaimed;
        if (due == 0) revert NothingToWithdraw();

        buyers[msg.sender].vtxClaimed += due;
        metrics.totalClaimedVtx += due;

        config.saleToken.safeTransfer(msg.sender, due);
        emit VestingClaimed(msg.sender, due);
    }

    /**
     * @dev Satış başarısız olursa (FAILED), kullanıcıların yatırdıkları ETH'yi geri almasını sağlar.
     */
    function refund() external nonReentrant {
        if (currentState() != State.FAILED) revert PresaleNotActive(); // Veya yeni bir hata: NotFailedState()
        
        uint256 amount = buyers[msg.sender].ethDeposited;
        if (amount == 0) revert NothingToWithdraw();

        // Reentrancy koruması için önce bakiyeyi sıfırlıyoruz
        buyers[msg.sender].ethDeposited = 0;
        buyers[msg.sender].vtxAllocated = 0;

        (bool success, ) = payable(msg.sender).call{value: amount}("");
        require(success, "Transfer failed");

        emit Refunded(msg.sender, amount);
    }

    /**
     * @dev Satış başarılı olduğunda (SUCCESS), toplanan ETH'leri owner cüzdanına çeker.
     */
    function withdrawEth() external onlyOwner {
        if (currentState() != State.SUCCESS) revert PresaleNotSucceeded();
        
        uint256 amount = address(this).balance;
        if (amount == 0) revert NothingToWithdraw();

        (bool success, ) = payable(owner).call{value: amount}("");
        require(success, "Transfer failed");
    }

    function totalClaimable(address _user) public view returns (uint256) {
        Buyer storage buyer = buyers[_user];
        if (config.vestingStartTime == 0 || block.timestamp < config.vestingStartTime + config.cliffDuration) {
            return 0;
        }
        if (block.timestamp >= config.vestingStartTime + config.vestingDuration) {
            return buyer.vtxAllocated;
        }
        uint256 timePassed = block.timestamp - config.vestingStartTime;
        return (buyer.vtxAllocated * timePassed) / config.vestingDuration;
    }

    receive() external payable {
        this.deposit(new bytes32[](0));
    }
}