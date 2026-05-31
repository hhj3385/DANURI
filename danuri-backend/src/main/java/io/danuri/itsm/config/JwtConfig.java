package io.danuri.itsm.config;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.context.annotation.Configuration;

@Getter
@Setter
@Configuration
@ConfigurationProperties(prefix = "jwt")
public class JwtConfig {

    private String secret;
    private long accessExpiryMs;
    private long refreshExpiryMs;
    /** 위젯 단기 토큰 만료 (Decision 7 — 기본 10분). */
    private long widgetExpiryMs = 600_000;
}
