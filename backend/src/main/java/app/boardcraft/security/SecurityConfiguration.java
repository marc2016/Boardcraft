package app.boardcraft.security;

import java.time.Duration;

import jakarta.servlet.http.HttpServletResponse;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpStatus;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.crypto.factory.PasswordEncoderFactories;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;
import org.springframework.security.web.csrf.CsrfTokenRepository;
import org.springframework.session.web.http.CookieSerializer;
import org.springframework.session.web.http.DefaultCookieSerializer;

import app.boardcraft.config.BoardcraftSettings;
import app.boardcraft.web.ApiError;

/**
 * Who may call what. The API under {@code /api} needs a signed-in user, except
 * what a person needs before signing in. Everything outside {@code /api} is not
 * protected: it is the health endpoint or does not exist.
 */
@Configuration(proxyBeanMethods = false)
class SecurityConfiguration {

    static final String SESSION_COOKIE = "BOARDCRAFT_SESSION";

    /** How long a browser keeps the session cookie; the session itself ends after the same time without use. */
    private static final Duration SESSION_COOKIE_LIFETIME = Duration.ofDays(30);

    @Bean
    SecurityFilterChain securityFilterChain(HttpSecurity http, AccountSecurityContextRepository contexts,
            CsrfTokenRepository csrfTokens, OidcSignIn oidc) throws Exception {
        http.authorizeHttpRequests((requests) -> requests
            // Joining a guest link with the account (#307) needs one; the rest of a guest link does not.
            .requestMatchers("/api/guest/boards/*/join-account")
            .authenticated()
            .requestMatchers("/api/info", "/api/session", "/api/auth/**", "/api/guest/**", "/ws/guest/**")
            .permitAll()
            .requestMatchers("/api/admin/**")
            .hasRole("ADMIN")
            .requestMatchers("/api/**", "/ws/**")
            .authenticated()
            .anyRequest()
            .permitAll());
        http.securityContext((context) -> context.securityContextRepository(contexts));
        // The token travels in a cookie the web app can read and comes back in a header.
        http.csrf((csrf) -> csrf.spa().csrfTokenRepository(csrfTokens));
        http.logout((logout) -> logout.logoutUrl("/api/auth/sign-out")
            .logoutSuccessHandler((request, response, authentication) -> response
                .setStatus(HttpServletResponse.SC_NO_CONTENT)));
        http.exceptionHandling((exceptions) -> exceptions
            .authenticationEntryPoint((request, response, ex) -> ApiError.write(response, HttpStatus.UNAUTHORIZED,
                    "not_signed_in", "You are not signed in."))
            .accessDeniedHandler((request, response, ex) -> ApiError.write(response, HttpStatus.FORBIDDEN,
                    "forbidden", "You are not allowed to do this.")));
        // Nothing is remembered for after a sign-in; the web app does that itself.
        http.requestCache((cache) -> cache.disable());
        oidc.configure(http);
        return http.build();
    }

    @Bean
    CsrfTokenRepository csrfTokenRepository(BoardcraftSettings settings) {
        CookieCsrfTokenRepository repository = CookieCsrfTokenRepository.withHttpOnlyFalse();
        repository.setCookiePath("/");
        repository.setCookieCustomizer((cookie) -> cookie.secure(settings.secure()).sameSite("Lax"));
        return repository;
    }

    /** The session cookie: not readable by scripts, not sent along by other sites' forms, HTTPS only where possible. */
    @Bean
    CookieSerializer cookieSerializer(BoardcraftSettings settings) {
        DefaultCookieSerializer serializer = new DefaultCookieSerializer();
        serializer.setCookieName(SESSION_COOKIE);
        serializer.setCookiePath("/");
        serializer.setUseHttpOnlyCookie(true);
        serializer.setSameSite("Lax");
        serializer.setUseSecureCookie(settings.secure());
        serializer.setCookieMaxAge((int) SESSION_COOKIE_LIFETIME.toSeconds());
        return serializer;
    }

    @Bean
    PasswordEncoder passwordEncoder() {
        return PasswordEncoderFactories.createDelegatingPasswordEncoder();
    }
}
