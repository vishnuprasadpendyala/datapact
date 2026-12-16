// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

/// @title DataPact Agreement Registry
/// @notice Records agreement fingerprints and lifecycle decisions, not dataset contents.
/// @dev On-chain state alone does not establish effective backend permission.
/// Wallet addresses and fingerprints are public and may be linkable to off-chain information.
contract AgreementRegistry {
    struct Agreement {
        address receiver;
        bytes32 datasetHash;
        bytes32 termsHash;
        uint256 expiry;
        bool accepted;
        bool revoked;
    }

    address public immutable sender;
    address public immutable receiver;

    mapping(bytes32 => Agreement) private agreements;

    error InvalidWallets();
    error Unauthorised();
    error InvalidParameters();
    error AgreementAlreadyExists();
    error AgreementNotFound();
    error InvalidAgreementState();
    error TermsMismatch();

    event AgreementCreated(
        bytes32 indexed agreementId,
        address indexed receiver,
        bytes32 datasetHash,
        bytes32 termsHash,
        uint256 expiry
    );
    event AgreementAccepted(bytes32 indexed agreementId, address indexed receiver);
    event AgreementRevoked(bytes32 indexed agreementId, address indexed sender);

    /// @notice Configures the two fixed institutional wallet roles.
    /// @param sender_ Address authorised to create and revoke agreements.
    /// @param receiver_ Address authorised to accept agreements.
    constructor(address sender_, address receiver_) {
        if (sender_ == address(0) || receiver_ == address(0) || sender_ == receiver_) {
            revert InvalidWallets();
        }
        sender = sender_;
        receiver = receiver_;
    }

    modifier onlySender() {
        if (msg.sender != sender) revert Unauthorised();
        _;
    }

    /// @notice Creates an agreement for the designated receiver using precomputed SHA-256 fingerprints.
    /// @dev Institutional approval and dataset integrity are verified by the backend, not this function.
    /// @param agreementId Unique non-zero agreement identifier.
    /// @param receiver_ Designated receiver address.
    /// @param datasetHash Non-zero SHA-256 fingerprint of the agreed dataset bytes.
    /// @param termsHash Non-zero SHA-256 fingerprint of the exact off-chain terms.
    /// @param expiry Absolute expiry timestamp in Unix seconds.
    function createAgreement(
        bytes32 agreementId,
        address receiver_,
        bytes32 datasetHash,
        bytes32 termsHash,
        uint256 expiry
    ) external onlySender {
        if (
            agreementId == bytes32(0) || receiver_ != receiver ||
            datasetHash == bytes32(0) || termsHash == bytes32(0) ||
            expiry <= block.timestamp
        ) revert InvalidParameters();

        if (agreements[agreementId].receiver != address(0)) {
            revert AgreementAlreadyExists();
        }

        agreements[agreementId] = Agreement({
            receiver: receiver_,
            datasetHash: datasetHash,
            termsHash: termsHash,
            expiry: expiry,
            accepted: false,
            revoked: false
        });

        emit AgreementCreated(agreementId, receiver_, datasetHash, termsHash, expiry);
    }

    /// @notice Accepts the recorded terms before expiry, using the designated receiver wallet.
    /// @dev Records a wallet action; does not prove that the receiver read or understood the terms.
    /// @param agreementId Identifier of the existing agreement.
    /// @param termsHash Expected fingerprint of the recorded terms.
    function acceptAgreement(bytes32 agreementId, bytes32 termsHash) external {
        Agreement storage agreement = agreements[agreementId];
        if (agreement.receiver == address(0)) revert AgreementNotFound();
        if (msg.sender != agreement.receiver) revert Unauthorised();
        if (agreement.accepted || agreement.revoked || block.timestamp >= agreement.expiry) {
            revert InvalidAgreementState();
        }
        if (termsHash != agreement.termsHash) revert TermsMismatch();

        agreement.accepted = true;
        emit AgreementAccepted(agreementId, msg.sender);
    }

    /// @notice Irreversibly revokes a recorded agreement, including one not yet accepted.
    /// @dev Does not delete historical records or previously released data.
    /// @param agreementId Identifier of the agreement to revoke.
    function revokeAgreement(bytes32 agreementId) external onlySender {
        Agreement storage agreement = agreements[agreementId];
        if (agreement.receiver == address(0)) revert AgreementNotFound();
        if (agreement.revoked) revert InvalidAgreementState();

        agreement.revoked = true;
        emit AgreementRevoked(agreementId, msg.sender);
    }

    /// @notice Returns recorded agreement details; reverts for an unknown identifier.
    /// @param agreementId Identifier of the agreement to retrieve.
    /// @return The stored agreement record, including lifecycle flags.
    function getAgreement(bytes32 agreementId) external view returns (Agreement memory) {
        Agreement memory agreement = agreements[agreementId];
        if (agreement.receiver == address(0)) revert AgreementNotFound();
        return agreement;
    }

    /// @notice Reports only the on-chain conditions for access, not effective backend permission.
    /// @param agreementId Identifier of the agreement to evaluate.
    /// @return True only for an existing, accepted, unrevoked agreement before expiry.
    function isAccessActive(bytes32 agreementId) external view returns (bool) {
        Agreement storage agreement = agreements[agreementId];
        return agreement.receiver != address(0) && agreement.accepted &&
            !agreement.revoked && block.timestamp < agreement.expiry;
    }
}
