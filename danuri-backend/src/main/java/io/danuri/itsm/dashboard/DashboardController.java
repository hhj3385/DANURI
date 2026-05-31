package io.danuri.itsm.dashboard;

import io.danuri.itsm.common.ApiResponse;
import io.danuri.itsm.common.TenantContext;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.sql.Timestamp;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/dashboard")
@RequiredArgsConstructor
public class DashboardController {

    private final JdbcTemplate jdbc;

    @GetMapping("/kpis")
    public ApiResponse<List<Kpi>> kpis() {
        UUID tenantId = TenantContext.getTenantId();
        Timestamp since24h = Timestamp.from(Instant.now().minus(1, ChronoUnit.DAYS));
        Timestamp since7d  = Timestamp.from(Instant.now().minus(7, ChronoUnit.DAYS));

        Long newToday = jdbc.queryForObject(
                "select count(*) from sr_ticket where tenant_id=? and created_at >= ?",
                Long.class, tenantId, since24h);
        Long newWeek = jdbc.queryForObject(
                "select count(*) from sr_ticket where tenant_id=? and created_at >= ?",
                Long.class, tenantId, since7d);
        Long inProgress = jdbc.queryForObject(
                "select count(*) from sr_ticket where tenant_id=? and status in ('assigned','in_progress','reassign')",
                Long.class, tenantId);
        Long unassigned = jdbc.queryForObject(
                "select count(*) from sr_ticket where tenant_id=? and status='new' and handler_id is null",
                Long.class, tenantId);
        Long slaBreached = jdbc.queryForObject(
                "select count(*) from sr_ticket where tenant_id=? and sla_breached = true",
                Long.class, tenantId);
        Long slaImminent = jdbc.queryForObject(
                "select count(*) from sr_ticket where tenant_id=? and sla_breached=false and due_at between now() and now() + interval '4 hours' and status not in ('closed','resolved')",
                Long.class, tenantId);
        Long cabPending = jdbc.queryForObject(
                "select count(*) from cab_session s join change_request c on c.id=s.change_id where c.tenant_id=? and s.status='pending' and s.board_type='CAB'",
                Long.class, tenantId);
        Long ecabPending = jdbc.queryForObject(
                "select count(*) from cab_session s join change_request c on c.id=s.change_id where c.tenant_id=? and s.status='pending' and s.board_type='ECAB'",
                Long.class, tenantId);

        long newSr = nz(newToday);
        long ip   = nz(inProgress);
        long sla  = nz(slaBreached) + nz(slaImminent);
        long cab  = nz(cabPending) + nz(ecabPending);

        return ApiResponse.ok(List.of(
                new Kpi("newSr",      "신규 SR",         newSr, "당일 / 주간 " + nz(newWeek), "navy"),
                new Kpi("inProgress", "처리 중 SR",      ip,    "미지정 " + nz(unassigned),  "slate"),
                new Kpi("slaRisk",    "SLA 임박 / 초과", sla,   "초과 " + nz(slaBreached) + " · 임박 " + nz(slaImminent), "danger"),
                new Kpi("cabPending", "CAB / ECAB 대기", cab,   "CAB " + nz(cabPending) + " · ECAB " + nz(ecabPending),  "warn")
        ));
    }

    @GetMapping("/cab-pending")
    public ApiResponse<List<Map<String, Object>>> cabPending() {
        UUID tenantId = TenantContext.getTenantId();
        String sql = """
            select c.id, c.change_no, c.title, s.board_type as board,
                   u.display_name as requester,
                   greatest(0, extract(day from (now() - s.created_at))::int) as wait_days,
                   coalesce(c.impact_level, 'medium') as risk
            from cab_session s
            join change_request c on c.id = s.change_id
            join users u on u.id = c.requester_id
            where c.tenant_id = ? and s.status = 'pending'
            order by s.created_at asc
            """;
        return ApiResponse.ok(jdbc.queryForList(sql, tenantId));
    }

    @GetMapping("/change-schedule")
    public ApiResponse<List<Map<String, Object>>> changeSchedule() {
        UUID tenantId = TenantContext.getTenantId();
        String sql = """
            select c.id, c.change_no, c.title,
                   to_char(c.planned_start_at, 'HH24:MI') || ' ~ ' || to_char(c.planned_end_at, 'HH24:MI') as window,
                   to_char(c.planned_start_at, 'Dy') as weekday,
                   u.display_name as owner,
                   coalesce(c.impact_level, 'medium') as risk,
                   c.status
            from change_request c
            join users u on u.id = c.requester_id
            where c.tenant_id = ? and c.planned_start_at is not null
              and c.status not in ('cancelled', 'closed')
            order by c.planned_start_at asc
            limit 20
            """;
        return ApiResponse.ok(jdbc.queryForList(sql, tenantId));
    }

    private static long nz(Long v) { return v == null ? 0 : v; }

    public record Kpi(String key, String label, long value, String sub, String tone) {}
}
