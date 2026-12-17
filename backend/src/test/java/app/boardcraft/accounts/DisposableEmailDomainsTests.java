package app.boardcraft.accounts;

import java.util.ArrayList;
import java.util.List;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class DisposableEmailDomainsTests {

    private final List<String> blocked = new ArrayList<>();

    private final List<String> allowed = new ArrayList<>();

    private final DisposableEmailDomains domains = new DisposableEmailDomains(new InstanceSettings(null) {

        @Override
        public List<String> blockedEmailDomains() {
            return DisposableEmailDomainsTests.this.blocked;
        }

        @Override
        public List<String> allowedEmailDomains() {
            return DisposableEmailDomainsTests.this.allowed;
        }
    }, "");

    @Test
    void theBundledListBlocksKnownServicesWhateverTheLetterCase() {
        assertThat(this.domains.listedCount()).isGreaterThan(DisposableEmailDomains.MIN_FETCHED);
        assertThat(this.domains.blocked("someone@mailinator.com")).isTrue();
        assertThat(this.domains.blocked("Someone@YopMail.COM")).isTrue();
        assertThat(this.domains.blocked("someone@yopmail.com.")).isTrue();
    }

    @Test
    void regularAddressesPass() {
        assertThat(this.domains.blocked("ada@example.com")).isFalse();
        assertThat(this.domains.blocked("ada@gmail.com")).isFalse();
        assertThat(this.domains.blocked("ada@posteo.de")).isFalse();
    }

    @Test
    void subdomainsOfAListedDomainAreBlockedToo() {
        assertThat(this.domains.blocked("someone@inbox.mailinator.com")).isTrue();
        assertThat(this.domains.blocked("someone@notreallymailinator.com")).isFalse();
    }

    @Test
    void administratorsAddDomainsAndAllowExceptions() {
        this.blocked.add("spam.example");
        this.allowed.add("mailinator.com");

        assertThat(this.domains.blocked("someone@spam.example")).isTrue();
        assertThat(this.domains.blocked("someone@team.spam.example")).isTrue();
        assertThat(this.domains.blocked("someone@mailinator.com")).isFalse();
        assertThat(this.domains.blocked("someone@inbox.mailinator.com")).isFalse();
    }

    @Test
    void theMostSpecificEntryWins() {
        this.blocked.add("example.org");
        this.allowed.add("staff.example.org");

        assertThat(this.domains.blocked("ada@staff.example.org")).isFalse();
        assertThat(this.domains.blocked("ada@example.org")).isTrue();
    }

    @Test
    void domainsOfAdministratorsAreNormalizedAndChecked() {
        assertThat(DisposableEmailDomains.checkedDomains(List.of(" Spam.Example ", "@junk.example", "*.trash.example",
                "", "spam.example")))
            .contains(List.of("spam.example", "junk.example", "trash.example"));
        assertThat(DisposableEmailDomains.checkedDomains(List.of("not a domain"))).isEmpty();
        assertThat(DisposableEmailDomains.checkedDomains(List.of("localhost"))).isEmpty();
        assertThat(DisposableEmailDomains.checkedDomains(List.of("ada@example.com"))).isEmpty();
    }

    @Test
    void aListIsReadWithoutCommentsAndInvalidLines() {
        assertThat(DisposableEmailDomains.parse("# comment\n\nTrash.Example\nnot a domain\nother.example\n"))
            .containsExactlyInAnyOrder("trash.example", "other.example");
    }

}
