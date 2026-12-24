package backend.repository;

import backend.entity.CompanyEntity;
import backend.entity.InternshipEntity;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface InternshipRepository extends JpaRepository<InternshipEntity, UUID>,
        JpaSpecificationExecutor<InternshipEntity> {

    Optional<InternshipEntity> findByCompanyAndPositionName(
            CompanyEntity company,
            String positionName
    );

    Page<InternshipEntity> findAll(Pageable pageable);

    // Each index lookup skips all internships with the same technology.
    @Query(value = """
            WITH RECURSIVE tech(name) AS (
                SELECT min(technology) FROM internship_tech_stack
                UNION ALL
                SELECT (SELECT min(technology) FROM internship_tech_stack WHERE technology > tech.name)
                FROM tech WHERE name IS NOT NULL
            )
            SELECT name FROM tech WHERE name IS NOT NULL
            UNION ALL
            SELECT NULL WHERE EXISTS (SELECT 1 FROM internship_tech_stack WHERE technology IS NULL)
            ORDER BY name
            """, nativeQuery = true)
    List<String> getAllTech();

}