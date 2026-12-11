package app.boardcraft.config;

import java.time.Clock;

import org.springframework.boot.autoconfigure.condition.ConditionalOnMissingBean;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration(proxyBeanMethods = false)
@EnableConfigurationProperties(BoardcraftProperties.class)
class SettingsConfiguration {

    @Bean
    BoardcraftSettings boardcraftSettings(BoardcraftProperties properties) {
        return BoardcraftSettings.from(properties);
    }

    /** The time, as a bean, so that tests can move it. */
    @Bean
    @ConditionalOnMissingBean
    Clock clock() {
        return Clock.systemUTC();
    }
}
