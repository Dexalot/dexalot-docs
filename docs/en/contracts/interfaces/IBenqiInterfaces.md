---
headerDepth: 4
---

# IBenqiComptroller

**IBenqiComptroller**

Minimal interface for BENQI Comptroller liquidity-mining reward claims

## Methods

### External

#### claimReward

```solidity:no-line-numbers
function claimReward(uint8 rewardType, address holder) external
```

#### claimReward

```solidity:no-line-numbers
function claimReward(uint8 rewardType, address holder, address[] qiTokens) external
```

# IQiToken

**IQiToken**

Minimal interface for BENQI ERC-20 lending markets (Compound v2 fork)

## Methods

### External

#### mint

```solidity:no-line-numbers
function mint(uint256 mintAmount) external returns (uint256)
```

#### redeemUnderlying

```solidity:no-line-numbers
function redeemUnderlying(uint256 redeemAmount) external returns (uint256)
```

#### underlying

```solidity:no-line-numbers
function underlying() external view returns (address)
```

#### balanceOfUnderlying

```solidity:no-line-numbers
function balanceOfUnderlying(address owner) external returns (uint256)
```

#### getCash

```solidity:no-line-numbers
function getCash() external view returns (uint256)
```

# IQiAvax

**IQiAvax**

Minimal interface for BENQI's native AVAX lending market (`qiAVAX`)

## Methods

### External

#### mint

```solidity:no-line-numbers
function mint() external payable
```

