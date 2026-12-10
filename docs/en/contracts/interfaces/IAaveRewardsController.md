---
headerDepth: 4
---

# IAaveRewardsController

## Methods

### External

#### claimAllRewards

Claims all rewards for a user across all given `aToken` assets and sends them to `to`

```solidity:no-line-numbers
function claimAllRewards(address[] assets, address to) external returns (address[] rewardsList, uint256[] claimedAmounts)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| assets | address[] | Array of `aToken` addresses to claim incentives from |
| to | address | Destination address receiving the claimed rewards |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| rewardsList | address[] | List of reward token addresses claimed |
| claimedAmounts | uint256[] | Corresponding amounts claimed for each reward token |

#### claimRewards

```solidity:no-line-numbers
function claimRewards(address[] assets, uint256 amount, address to, address reward) external returns (uint256)
```

