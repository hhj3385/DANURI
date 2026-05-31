package io.danuri.itsm.activity;

import io.danuri.itsm.common.ApiResponse;
import io.danuri.itsm.common.TenantContext;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/activity")
@RequiredArgsConstructor
public class ActivityController {

    private final JdbcTemplate jdbc;

    /** 통합 활동 피드: audit_log + ticket_status_log + change_status_log */
    @GetMapping
    public ApiResponse<List<ActivityItem>> feed(@RequestParam(defaultValue = "30") int limit) {
        UUID tenantId = TenantContext.getTenantId();
        // SQL: 세 소스를 UNION ALL — 액터 표시 이름 포함, 최신순
        String sql = """
            select kind, actor, target, message, created_at from (
              select 'audit' as kind,
                     coalesce(u.display_name, '시스템') as actor,
                     coalesce(a.target_type || ':' || a.target_id::text, '') as target,
                     a.action as message,
                     a.created_at
              from audit_log a
              left join users u on u.id = a.actor_id
              where a.tenant_id = ?
              union all
              select case t.status when 'closed' then 'sr_resolved'
                                    when 'resolved' then 'sr_resolved'
                                    when 'assigned' then 'sr_assign'
                                    else 'sr_new' end as kind,
                     u.display_name as actor,
                     t.ticket_no as target,
                     coalesce(l.to_status, '') || ' · ' || t.title as message,
                     l.created_at
              from ticket_status_log l
              join sr_ticket t on t.id = l.ticket_id
              join users u on u.id = l.changed_by
              where t.tenant_id = ?
              union all
              select case c.status when 'approved' then 'change_approved'
                                    when 'closed' then 'change_approved'
                                    else 'change_pending' end as kind,
                     u.display_name as actor,
                     c.change_no as target,
                     coalesce(l.to_status, '') || ' · ' || c.title as message,
                     l.created_at
              from change_status_log l
              join change_request c on c.id = l.change_id
              join users u on u.id = l.changed_by
              where c.tenant_id = ?
            ) feed
            order by created_at desc
            limit ?
            """;
        List<ActivityItem> rows = jdbc.query(sql,
                (rs, i) -> new ActivityItem(
                        UUID.randomUUID().toString(),
                        rs.getString("kind"),
                        rs.getString("actor"),
                        rs.getString("target"),
                        rs.getString("message"),
                        rs.getTimestamp("created_at").toInstant()),
                tenantId, tenantId, tenantId, limit);
        return ApiResponse.ok(rows);
    }

    public record ActivityItem(String id, String kind, String actor, String target,
                               String message, Instant createdAt) {}
}
