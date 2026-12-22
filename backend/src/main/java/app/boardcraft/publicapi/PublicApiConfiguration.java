package app.boardcraft.publicapi;

import java.time.Duration;
import java.util.List;

import org.springframework.boot.web.servlet.FilterRegistrationBean;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.annotation.Order;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.context.NullSecurityContextRepository;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import app.boardcraft.accounts.InstanceSettings;
import app.boardcraft.mcp.AccessTokens;
import app.boardcraft.mcp.TokenCalls;

/**
 * The public API under {@code /api/v1}: no session, no CSRF token, no cookie.
 * The bearer token is checked by {@link PublicApiFilter}.
 */
@Configuration(proxyBeanMethods = false)
class PublicApiConfiguration {

    static final String PREFIX = "/api/v1";

    @Bean
    @Order(2)
    SecurityFilterChain publicApiSecurity(HttpSecurity http) throws Exception {
        http.securityMatcher(PREFIX, PREFIX + "/**");
        http.authorizeHttpRequests((requests) -> requests.anyRequest().permitAll());
        http.csrf((csrf) -> csrf.disable());
        http.sessionManagement((sessions) -> sessions.sessionCreationPolicy(SessionCreationPolicy.STATELESS));
        http.securityContext((context) -> context.securityContextRepository(new NullSecurityContextRepository()));
        http.requestCache((cache) -> cache.disable());
        http.anonymous((anonymous) -> anonymous.disable());
        http.cors((cors) -> cors.configurationSource(cors()));
        return http.build();
    }

    @Bean
    FilterRegistrationBean<PublicApiFilter> publicApiFilter(AccessTokens tokens, InstanceSettings instance,
            TokenCalls calls) {
        FilterRegistrationBean<PublicApiFilter> registration = new FilterRegistrationBean<>(
                new PublicApiFilter(tokens, instance, calls));
        registration.addUrlPatterns(PREFIX, PREFIX + "/*");
        return registration;
    }

    /** Pages on other sites may call the API with a token; no cookie is ever involved. */
    private static UrlBasedCorsConfigurationSource cors() {
        CorsConfiguration open = new CorsConfiguration();
        open.addAllowedOrigin("*");
        open.setAllowedMethods(List.of("GET", "POST", "PATCH", "DELETE"));
        open.setAllowedHeaders(List.of("Authorization", "Content-Type"));
        open.setExposedHeaders(List.of("Retry-After", "Location"));
        open.setAllowCredentials(false);
        open.setMaxAge(Duration.ofHours(1));
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration(PREFIX + "/**", open);
        return source;
    }
}
