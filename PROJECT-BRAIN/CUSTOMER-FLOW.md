# OneFidel — Customer Flow

## Customer Journey Overview

```
Scan/Tap Merchant Stand (NFC or QR)
      ↓
Access Merchant's OneFidel Joining Flow
      ↓
Authenticate (Phone + OTP)
      ↓
Join Merchant Loyalty Program
      ↓
Make Purchases → Collect Stamps
      ↓
Reach Reward Threshold → Redeem Reward
```

## Onboarding Flow

1. Customer encounters a merchant's physical stand (NFC + QR)
2. Customer scans QR code or taps NFC
3. Customer is directed to the merchant's OneFidel joining flow
4. Customer authenticates with phone number + OTP
5. Customer is enrolled in the merchant's loyalty program

### Onboarding Details

**TODO / NOT DEFINED YET**

Questions:
- What information is collected during onboarding (name, email, etc.)?
- Is the customer auto-enrolled upon first authentication?
- Can a customer join multiple merchant loyalty programs?

## Stamp Collection Flow

1. Customer makes a purchase at the merchant
2. Merchant initiates stamp process (from Merchant Dashboard)
3. Temporary QR is generated
4. Customer scans the QR
5. Customer is identified
6. Merchant enters purchase amount
7. Backend calculates stamps earned
8. Customer confirms the transaction
9. Stamps are added to customer's balance

## Reward Redemption Flow

**TODO / NOT DEFINED YET**

## Customer Dashboard Features

**TODO / NOT DEFINED YET**

Expected features (to be confirmed):
- View active loyalty programs
- View stamp balances per merchant
- View transaction history
- View available rewards
- Redeem rewards

## Session Management

- Customer maintains a persistent web session
- Customer should not need to re-authenticate frequently
- Session duration and renewal rules: TODO / NOT DEFINED YET

## Implementation Status

**No customer flows have been implemented yet.**
