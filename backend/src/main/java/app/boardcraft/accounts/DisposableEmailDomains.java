package app.boardcraft.accounts;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStream;
import java.io.StringReader;
import java.io.UncheckedIOException;
import java.net.ProxySelector;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Collection;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.Set;
import java.util.concurrent.TimeUnit;
import java.util.regex.Pattern;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * The pool of disposable (throwaway) email domains that new addresses may not use.
 * It is the list bundled with Boardcraft, replaced by a fresh copy from its source
 * once a day, plus the domains an administrator added, minus the ones they allowed.
 * A domain counts with all its subdomains.
 */
@Component
public class DisposableEmailDomains {

    private static final Logger log = LoggerFactory.getLogger(DisposableEmailDomains.class);

    static final String BUNDLED = "/disposable-email-domains.txt";

    /** A fetched list with fewer entries is taken for a broken download and ignored. */
    static final int MIN_FETCHED = 1_000;

    /** The most domains an administrator can add or allow, each. */
    public static final int MAX_OWN_DOMAINS = 1_000;

    private static final int MAX_DOWNLOAD_BYTES = 4 * 1024 * 1024;

    private static final Duration TIMEOUT = Duration.ofSeconds(30);

    private static final Pattern DOMAIN = Pattern
        .compile("(?=.{1,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\\.)+[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?");

    private final InstanceSettings settings;

    private final String source;

    private final HttpClient http = HttpClient.newBuilder()
        .connectTimeout(TIMEOUT)
        .followRedirects(HttpClient.Redirect.NORMAL)
        .proxy(ProxySelector.getDefault())
        .build();

    private volatile Set<String> listed;

    DisposableEmailDomains(InstanceSettings settings, @Value("${boardcraft.disposable-emails.source:"
            + "https://raw.githubusercontent.com/disposable-email-domains/disposable-email-domains/main/disposable_email_blocklist.conf}") String source) {
        this.settings = settings;
        this.source = source.strip();
        this.listed = bundled();
    }

    /** Whether the domain of an address, or a domain above it, is in the pool and not allowed. */
    public boolean blocked(String address) {
        int at = address.lastIndexOf('@');
        if (at < 0) {
            return false;
        }
        String domain = normalized(address.substring(at + 1));
        Set<String> allowed = Set.copyOf(this.settings.allowedEmailDomains());
        Set<String> added = Set.copyOf(this.settings.blockedEmailDomains());
        // The most specific entry wins: an allowed subdomain of a listed domain is allowed.
        for (String candidate = domain; candidate != null; candidate = parent(candidate)) {
            if (allowed.contains(candidate)) {
                return false;
            }
            if (added.contains(candidate) || this.listed.contains(candidate)) {
                return true;
            }
        }
        return false;
    }

    /** How many domains the list from the source holds, without the administrator's own. */
    public int listedCount() {
        return this.listed.size();
    }

    /** Fetches the list from its source once a minute after the start and then daily; keeps the old one on failure. */
    @Scheduled(initialDelay = 1, fixedDelay = 24 * 60, timeUnit = TimeUnit.MINUTES)
    void refresh() {
        if (this.source.isEmpty()) {
            return;
        }
        try {
            HttpResponse<InputStream> response = this.http.send(
                    HttpRequest.newBuilder(URI.create(this.source)).timeout(TIMEOUT).GET().build(),
                    HttpResponse.BodyHandlers.ofInputStream());
            try (InputStream body = response.body()) {
                if (response.statusCode() != 200) {
                    log.warn("The list of disposable email domains could not be fetched from {}: status {}",
                            this.source, response.statusCode());
                    return;
                }
                byte[] bytes = body.readNBytes(MAX_DOWNLOAD_BYTES + 1);
                if (bytes.length > MAX_DOWNLOAD_BYTES) {
                    log.warn("The list of disposable email domains from {} is too large; keeping the old one.",
                            this.source);
                    return;
                }
                Set<String> fetched = parse(new String(bytes, StandardCharsets.UTF_8));
                if (fetched.size() < MIN_FETCHED) {
                    log.warn("The list of disposable email domains from {} has only {} entries; keeping the old one.",
                            this.source, fetched.size());
                    return;
                }
                this.listed = fetched;
                log.info("Fetched {} disposable email domains from {}", fetched.size(), this.source);
            }
        }
        catch (IOException | IllegalArgumentException ex) {
            log.warn("The list of disposable email domains could not be fetched from {}: {}", this.source,
                    ex.toString());
        }
        catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
        }
    }

    /**
     * Checks and normalizes domains an administrator entered: lower case, without a
     * leading {@code @} or {@code *.}, each once.
     * @return the domains, or empty if one of them is not a domain or there are too many
     */
    public static Optional<List<String>> checkedDomains(Collection<String> entries) {
        Set<String> domains = new LinkedHashSet<>();
        for (String entry : entries) {
            if (entry == null || entry.isBlank()) {
                continue;
            }
            String domain = normalized(entry);
            if (domain.startsWith("@")) {
                domain = domain.substring(1);
            }
            else if (domain.startsWith("*.")) {
                domain = domain.substring(2);
            }
            if (!DOMAIN.matcher(domain).matches()) {
                return Optional.empty();
            }
            domains.add(domain);
        }
        if (domains.size() > MAX_OWN_DOMAINS) {
            return Optional.empty();
        }
        return Optional.of(List.copyOf(domains));
    }

    static Set<String> parse(String text) {
        Set<String> domains = new HashSet<>();
        try (BufferedReader reader = new BufferedReader(new StringReader(text))) {
            for (String line = reader.readLine(); line != null; line = reader.readLine()) {
                String domain = normalized(line);
                if (!domain.isEmpty() && !domain.startsWith("#") && DOMAIN.matcher(domain).matches()) {
                    domains.add(domain);
                }
            }
        }
        catch (IOException ex) {
            throw new UncheckedIOException(ex);
        }
        return Set.copyOf(domains);
    }

    private static Set<String> bundled() {
        try (InputStream in = DisposableEmailDomains.class.getResourceAsStream(BUNDLED)) {
            if (in == null) {
                throw new IllegalStateException("The bundled list " + BUNDLED + " is missing");
            }
            return parse(new String(in.readAllBytes(), StandardCharsets.UTF_8));
        }
        catch (IOException ex) {
            throw new UncheckedIOException(ex);
        }
    }

    private static String normalized(String domain) {
        String result = domain.strip().toLowerCase(Locale.ROOT);
        while (result.endsWith(".")) {
            result = result.substring(0, result.length() - 1);
        }
        return result;
    }

    private static String parent(String domain) {
        int dot = domain.indexOf('.');
        return dot < 0 ? null : domain.substring(dot + 1);
    }
}
