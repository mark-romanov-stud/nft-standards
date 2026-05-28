// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {ERC1155} from "@openzeppelin/contracts/token/ERC1155/ERC1155.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {Strings} from "@openzeppelin/contracts/utils/Strings.sol";

contract GameCharacterCollectionERC1155 is ERC1155, Ownable {
    using Strings for uint256;

    struct Character {
        string name;
        string imageURI;
        string color;
        uint256 speed;
        uint256 strength;
        string rarity;
        string metadataURI;
    }

    uint256 public constant CHARACTER_COUNT = 10;
    uint256 public totalMinted;

    event CharacterMinted(address indexed to, uint256 indexed tokenId, uint256 amount);
    event CharacterBatchMinted(address indexed to, uint256[] tokenIds, uint256[] amounts);

    constructor(address initialOwner) ERC1155("") Ownable(initialOwner) {}

    function character(uint256 tokenId) external pure returns (Character memory) {
        _requireKnownToken(tokenId);
        (string memory name_, string memory imageName, string memory color, uint256 speed, uint256 strength, string memory rarity) =
            _characterData(tokenId);

        return Character({
            name: name_,
            imageURI: string.concat("ipfs://bafycharacterimages/", imageName, ".png"),
            color: color,
            speed: speed,
            strength: strength,
            rarity: rarity,
            metadataURI: string.concat("ipfs://bafycharacterjson/", tokenId.toString(), ".json")
        });
    }

    function uri(uint256 tokenId) public pure override returns (string memory) {
        _requireKnownToken(tokenId);
        return string.concat("ipfs://bafycharacterjson/", tokenId.toString(), ".json");
    }

    function mintCharacter(address to, uint256 tokenId, uint256 amount, bytes calldata data) external onlyOwner {
        _requireKnownToken(tokenId);
        require(amount > 0, "GameCharacters: amount is zero");

        totalMinted += amount;
        _mint(to, tokenId, amount, data);

        emit CharacterMinted(to, tokenId, amount);
    }

    function batchMintCharacters(
        address to,
        uint256[] calldata tokenIds,
        uint256[] calldata amounts,
        bytes calldata data
    ) external onlyOwner {
        require(tokenIds.length == amounts.length, "GameCharacters: length mismatch");

        uint256 mintedAmount;
        for (uint256 i = 0; i < tokenIds.length; i++) {
            _requireKnownToken(tokenIds[i]);
            require(amounts[i] > 0, "GameCharacters: amount is zero");
            mintedAmount += amounts[i];
        }

        totalMinted += mintedAmount;
        _mintBatch(to, tokenIds, amounts, data);

        emit CharacterBatchMinted(to, tokenIds, amounts);
    }

    function characterConfigured(uint256 tokenId) external pure returns (bool) {
        return tokenId >= 1 && tokenId <= CHARACTER_COUNT;
    }

    function _requireKnownToken(uint256 tokenId) private pure {
        require(tokenId >= 1 && tokenId <= CHARACTER_COUNT, "GameCharacters: unknown token id");
    }

    function _characterData(uint256 tokenId)
        private
        pure
        returns (string memory name_, string memory imageName, string memory color, uint256 speed, uint256 strength, string memory rarity)
    {
        if (tokenId == 1) return ("Astra", "astra", "Blue", 92, 61, "Rare");
        if (tokenId == 2) return ("Blaze", "blaze", "Red", 76, 88, "Epic");
        if (tokenId == 3) return ("Cipher", "cipher", "Black", 84, 70, "Rare");
        if (tokenId == 4) return ("Dune", "dune", "Gold", 58, 95, "Legendary");
        if (tokenId == 5) return ("Echo", "echo", "Violet", 99, 52, "Epic");
        if (tokenId == 6) return ("Frost", "frost", "White", 67, 82, "Uncommon");
        if (tokenId == 7) return ("Glitch", "glitch", "Green", 91, 66, "Rare");
        if (tokenId == 8) return ("Helix", "helix", "Silver", 73, 79, "Uncommon");
        if (tokenId == 9) return ("Ion", "ion", "Yellow", 87, 74, "Epic");
        return ("Jade", "jade", "Emerald", 64, 90, "Legendary");
    }
}
