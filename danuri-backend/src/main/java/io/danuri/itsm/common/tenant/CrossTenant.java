package io.danuri.itsm.common.tenant;

import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/**
 * 의도적으로 테넌트 스코프를 벗어나는 Repository 메서드 표시.
 *
 * 테넌트 컬럼을 가진 엔티티의 Repository 메서드는 기본적으로 메서드명에 `TenantId`를
 * 포함해야 한다(ArchUnit `TenantIsolationArchTest`로 강제). 로그인(이메일 조회)·위젯 키
 * 조회·시스템 스케줄러·시퀀스처럼 전역 접근이 정당한 경우에만 이 애너테이션으로 예외 처리한다.
 *
 * 사용 시 반드시 사유를 남길 것.
 */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
public @interface CrossTenant {

    /** 전역 접근이 정당한 이유 (감사·리뷰용). */
    String reason();
}
