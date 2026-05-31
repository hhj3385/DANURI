package io.danuri.itsm.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
public class WebConfig implements WebMvcConfigurer {

    @Value("${cors.allowed-origins:http://localhost:5173,http://localhost:3000}")
    private String allowedOrigins;

    @Override
    public void addCorsMappings(CorsRegistry registry) {
        // 위젯 임베딩: 모든 Origin 허용
        registry.addMapping("/api/v1/portal/**")
                .allowedOrigins("*")
                .allowedMethods("GET", "POST", "OPTIONS")
                .allowedHeaders("*");

        // 인증 엔드포인트: 모든 Origin 허용 (위젯 로그인 지원)
        registry.addMapping("/api/v1/auth/**")
                .allowedOrigins("*")
                .allowedMethods("POST", "OPTIONS")
                .allowedHeaders("*");

        // 나머지 API: 설정된 허용 도메인만 (SR GET/PATCH 포함; 위젯 POST는 별도 처리 안 함 - 동일 origin 허용 도메인에서)
        registry.addMapping("/api/v1/**")
                .allowedOriginPatterns(allowedOrigins.split(","))
                .allowedMethods("GET", "POST", "PATCH", "DELETE", "OPTIONS")
                .allowedHeaders("*")
                .allowCredentials(true);
    }
}
