# NFT Standards Assignment

This module contains two separate NFT contracts:

- `SoulboundVisitCardERC721.sol`: an ERC-721 student visit card that cannot be transferred or approved after minting.
- `GameCharacterCollectionERC1155.sol`: an ERC-1155 game character collection with 10 character token IDs and batch mint/transfer support.

## Contracts

### Soulbound Visit Card ERC-721

The ERC-721 contract uses OpenZeppelin `ERC721` and `Ownable`.

Rules:

- Only the contract owner can mint.
- Each student wallet can receive only one visit card.
- Each token stores student metadata fields on-chain: `studentName`, `studentId`, `course`, `year`, and `metadataURI`.
- `tokenURI(tokenId)` returns the off-chain metadata URI.
- Transfers are blocked by overriding OpenZeppelin v5 `_update`.
- `approve` and `setApprovalForAll` revert, and approval reads always return no approval.

### Game Character ERC-1155

The ERC-1155 contract uses OpenZeppelin `ERC1155` and `Ownable`.

Rules:

- Token IDs `1` through `10` represent 10 distinct characters.
- Each character has a name, image URI, color, speed, strength, rarity, and metadata URI.
- Only the owner can mint.
- Supports single minting and batch minting.
- Keeps normal ERC-1155 approval and transfer behavior.
- `uri(tokenId)` returns a token-specific JSON URI compatible with NFT marketplaces.

## Metadata

Metadata examples are stored locally in:

```text
metadata/erc721/student-visit-card-1.json
metadata/erc1155/1.json ... metadata/erc1155/10.json
```

Before public deployment, upload these JSON files and image files to IPFS, then replace the placeholder URIs:

- ERC-721 metadata: `ipfs://bafyvisitcardmetadata/student-visit-card-1.json`
- ERC-721 image: `ipfs://bafyvisitcardimages/student-visit-card-1.png`
- ERC-1155 metadata: `ipfs://bafycharacterjson/{id}.json`
- ERC-1155 images: `ipfs://bafycharacterimages/*.png`

Example ERC-1155 metadata:

```json
{
  "name": "Astra",
  "description": "ERC-1155 game character #1.",
  "image": "ipfs://bafycharacterimages/astra.png",
  "attributes": [
    { "trait_type": "color", "value": "Blue" },
    { "trait_type": "speed", "value": 92 },
    { "trait_type": "strength", "value": 61 },
    { "trait_type": "rarity", "value": "Rare" }
  ]
}
```

## Usage

Install dependencies and compile:

```bash
npm install
npm run compile
```

Run tests:

```bash
npm test
```

Start a local Hardhat node:

```bash
npx hardhat node
```

Deploy both contracts locally:

```bash
npm run deploy:local
```

Run the full proof demo:

```bash
npm run demo:local
```

The demo:

- Deploys both contracts.
- Mints one soulbound visit card NFT to the student wallet.
- Batch mints 10 ERC-1155 character NFTs, one per token ID.
- Batch transfers character IDs `1` and `2` to the student wallet.
- Prints transaction hashes and balances to the terminal.

Generated local output files are development-only and are not included in this repository.

## Public Proof Checklist

Sepolia lifecycle was executed with `npm run demo:sepolia`.

- Admin: `0xE55B2A96c64296092fcE5eF836085E96210d1fcb`
- Student wallet: `0x34c8517bf71203d4d3E7EBD074E01DE2B9ce2414`
- ERC-721 soulbound visit card contract: https://sepolia.etherscan.io/address/0x5931A386675A53beAd0427582527781ce47ff61b
- ERC-1155 game character contract: https://sepolia.etherscan.io/address/0x783709533918D3c3c61B21E481303e678Ba498B9
- ERC-721 deploy transaction: https://sepolia.etherscan.io/tx/0xba893b32df7535d2434d356c25dcd6c26effaa18fbe52799820c671af73ef50e
- ERC-1155 deploy transaction: https://sepolia.etherscan.io/tx/0x8247d79965fc668bad183087e7ac9eb85ea50564533d510f94a6755732826e57
- ERC-721 visit card mint transaction: https://sepolia.etherscan.io/tx/0x01e42effc1b99977184e766ede2c96dbcd8cf224f83555eec401cd32953f3b44
- ERC-1155 batch mint transaction for 10 character NFTs: https://sepolia.etherscan.io/tx/0xdaad1be0901be8790635700c5b29dfa389be23c2bc4bad49f95922e085c7c8a5
- ERC-1155 batch transfer transaction for character IDs `1` and `2`: https://sepolia.etherscan.io/tx/0xd450fc1f107cf8a55d077b99e62ec5a9eb5a6b993e930b0f022ffa7c7cd14f46
- Visit card owner: `0x34c8517bf71203d4d3E7EBD074E01DE2B9ce2414`
- Visit card token URI: `ipfs://bafyvisitcardmetadata/student-visit-card-1.json`
- Student character #1 balance: `1`
- Student character #2 balance: `1`
- Total game NFTs minted: `10`
- Character #1 URI: `ipfs://bafycharacterjson/1.json`
- Character #2 URI: `ipfs://bafycharacterjson/2.json`

## Screenshots

![Sepolia NFT Demo](./screenshots/sepolia-nft-demo.png)
