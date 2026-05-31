package io.danuri.itsm.tenant;

import io.danuri.itsm.common.exception.BusinessException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class TenantService {

    private final TenantRepository tenantRepository;

    public Tenant getById(UUID tenantId) {
        return tenantRepository.findById(tenantId)
                .orElseThrow(() -> BusinessException.notFound("TENANT_NOT_FOUND", "테넌트를 찾을 수 없습니다."));
    }
}
