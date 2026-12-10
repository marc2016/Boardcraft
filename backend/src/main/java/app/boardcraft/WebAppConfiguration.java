package app.boardcraft;

import java.io.IOException;
import java.time.Duration;

import org.springframework.context.annotation.Configuration;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;
import org.springframework.web.servlet.resource.PathResourceResolver;

/**
 * Serves the web app that is packaged into {@code classpath:/static/}.
 *
 * <p>Content-hashed files under {@code /assets/} may be cached forever. Everything
 * else, including the entry page, must be revalidated so that browsers pick up a
 * new deployment. Paths that belong to the web app's own router fall back to the
 * entry page so that deep links survive a reload.
 */
@Configuration(proxyBeanMethods = false)
class WebAppConfiguration implements WebMvcConfigurer {

    private static final String STATIC_LOCATION = "classpath:/static/";

    private static final String ENTRY_PAGE = "index.html";

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        registry.addResourceHandler("/assets/**")
            .addResourceLocations(STATIC_LOCATION + "assets/")
            .setCacheControl(CacheControl.maxAge(Duration.ofDays(365)).cachePublic().immutable());
        registry.addResourceHandler("/**")
            .addResourceLocations(STATIC_LOCATION)
            .setCacheControl(CacheControl.noCache())
            .resourceChain(true)
            .addResolver(new EntryPageFallbackResolver());
    }

    static class EntryPageFallbackResolver extends PathResourceResolver {

        @Override
        protected Resource getResource(String resourcePath, Resource location) throws IOException {
            Resource resource = super.getResource(resourcePath, location);
            if (resource != null) {
                return resource;
            }
            return isClientRoute(resourcePath) ? super.getResource(ENTRY_PAGE, location) : null;
        }

        /**
         * A client route is any path that is neither reserved for the server nor
         * looks like a file. Missing files and unknown API paths stay a 404.
         */
        static boolean isClientRoute(String path) {
            if (isUnder(path, "api") || isUnder(path, "actuator") || isUnder(path, "ws")) {
                return false;
            }
            String lastSegment = path.substring(path.lastIndexOf('/') + 1);
            return !lastSegment.contains(".");
        }

        private static boolean isUnder(String path, String prefix) {
            return path.equals(prefix) || path.startsWith(prefix + "/");
        }
    }
}
