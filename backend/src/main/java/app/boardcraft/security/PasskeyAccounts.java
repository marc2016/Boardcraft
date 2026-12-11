package app.boardcraft.security;

import java.util.UUID;

import org.springframework.security.web.webauthn.api.Bytes;
import org.springframework.security.web.webauthn.api.ImmutablePublicKeyCredentialUserEntity;
import org.springframework.security.web.webauthn.api.PublicKeyCredentialUserEntity;
import org.springframework.security.web.webauthn.management.PublicKeyCredentialUserEntityRepository;
import org.springframework.stereotype.Component;

import app.boardcraft.accounts.Account;
import app.boardcraft.accounts.AccountRepository;

/** Presents Boardcraft's accounts the way the passkey standard sees users. */
@Component
class PasskeyAccounts implements PublicKeyCredentialUserEntityRepository {

    private final AccountRepository accounts;

    PasskeyAccounts(AccountRepository accounts) {
        this.accounts = accounts;
    }

    @Override
    public PublicKeyCredentialUserEntity findById(Bytes id) {
        return this.accounts.findById(PasskeyRepository.accountId(id)).map(PasskeyAccounts::userEntity).orElse(null);
    }

    /** The "username" is the name of the signed-in authentication, which is the account's ID. */
    @Override
    public PublicKeyCredentialUserEntity findByUsername(String username) {
        try {
            return this.accounts.findById(UUID.fromString(username)).map(PasskeyAccounts::userEntity).orElse(null);
        }
        catch (IllegalArgumentException ex) {
            return null;
        }
    }

    /** Accounts are created by registration, never as a side effect of a passkey. */
    @Override
    public void save(PublicKeyCredentialUserEntity userEntity) {
    }

    @Override
    public void delete(Bytes id) {
    }

    private static PublicKeyCredentialUserEntity userEntity(Account account) {
        return ImmutablePublicKeyCredentialUserEntity.builder()
            .id(PasskeyRepository.userHandle(account.id()))
            .name(account.email())
            .displayName(account.displayName())
            .build();
    }
}
