package backend.service;

import backend.dto.AllTechDTO;
import backend.dto.InternshipDTO;
import backend.entity.CompanyEntity;
import backend.entity.InternshipEntity;
import backend.mapper.InternshipMapper;
import backend.repository.InternshipRepository;
import backend.specifications.InternshipSpecifications;
import com.aggregator.internship.CompanyInternship;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;

import java.util.*;

@Service
@RequiredArgsConstructor
@Slf4j
public class InternshipService {

    private final InternshipRepository internshipRepository;
    private final CompanyService companyService;
    private final InternshipMapper internshipMapper;

    @Transactional
    public InternshipEntity findOrCreateInternship(CompanyInternship companyInternship) {
        CompanyEntity company = companyService.findOrCreateCompany(companyInternship);

        return internshipRepository.findByCompanyAndPositionName(company, companyInternship.getPositionName())
                .orElseGet(() -> saveNewInternship(companyInternship, company));
    }

    private InternshipEntity saveNewInternship(CompanyInternship ci, CompanyEntity company) {
        InternshipEntity internship = buildInternship(ci, company);

        try {
            return internshipRepository.saveAndFlush(internship);
        } catch (DataIntegrityViolationException e) {
            log.warn("Conflict saving internship {}, fetching existing", ci.getPositionName());
            return internshipRepository.findByCompanyAndPositionName(company, ci.getPositionName())
                    .orElseThrow(() -> new RuntimeException("Conflict resolution failed for " + ci.getPositionName()));
        }
    }

    private InternshipEntity buildInternship(CompanyInternship ci, CompanyEntity company) {
        InternshipEntity internship = new InternshipEntity();
        internship.setPositionName(ci.getPositionName());
        internship.setSourceUrl(ci.getSourceUrl());
        internship.setTechStack(new HashSet<>(ci.getTechStackList()));
        internship.setMinSalary(ci.getMinSalary());
        internship.setLocation(ci.getLocation());
        internship.setInternshipDates(ci.getInternshipDates());
        internship.setSelectionProcess(ci.getSelectionProcess());
        internship.setDescription(ci.getDescription());
        internship.setApplicationDeadline(ci.getApplicationDeadline());
        internship.setContactInfo(ci.getContactInfo());
        internship.setExperienceRequirements(ci.getExperienceRequirements());

        company.addInternship(internship);
        return internship;
    }


    @Transactional
    public List<InternshipEntity> saveBatch(List<CompanyInternship> batch) {

        record Position(String company, String name) {}
        Map<String, CompanyEntity> companies = new HashMap<>();
        Map<Position, InternshipEntity> internships = new LinkedHashMap<>();
        for (CompanyInternship ci : batch) {
            String name = ci.getCompanyName().toUpperCase(Locale.ROOT);
            CompanyEntity company = companies.computeIfAbsent(name, key -> companyService.findOrCreateCompany(ci));
            Position position = new Position(name, ci.getPositionName());
            InternshipEntity internship = internships.computeIfAbsent(position, key ->
                    internshipRepository.findByCompanyAndPositionName(company, key.name())
                            .orElseGet(() -> buildInternship(ci, company)));
            if ((internship.getSourceUrl() == null || internship.getSourceUrl().isBlank()) && !ci.getSourceUrl().isBlank()) {
                internship.setSourceUrl(ci.getSourceUrl());
            }
        }

        return internshipRepository.saveAll(new ArrayList<>(internships.values()));
    }

    @Transactional(readOnly = true)
    public Page<InternshipDTO> getInternships(int page, int size) {
        Pageable pageable = PageRequest.of(page, size, Sort.by("id"));
        return internshipRepository.findAll(pageable).map(internshipMapper::toDTO);
    }

    @Transactional(readOnly = true)
    public Page<InternshipDTO> searchInternships(
            Set<String> tech,
            Integer minSalary,
            String location,
            String companyName,
            int page,
            int size
    ) {
        Pageable pageable = PageRequest.of(page, size, Sort.by("id"));

        Specification<InternshipEntity> specification = Specification.unrestricted();

        if (tech != null && !tech.isEmpty()) {
            specification = specification.and(InternshipSpecifications.hasTechnologies(tech));
        }

        if (minSalary != null) {
            specification = specification.and(InternshipSpecifications.hasMinSalary(minSalary));
        }

        if (location != null && !location.isBlank()) {
            specification = specification.and(InternshipSpecifications.hasLocation(location));
        }

        if (companyName != null && !companyName.isBlank()) {
            specification = specification.and(InternshipSpecifications.hasCompanyName(companyName));
        }

        return internshipRepository.findAll(specification, pageable).map(internshipMapper::toDTO);
    }

    public List<AllTechDTO> getAllTech() {

        log.info("getAllTech complete");

        return internshipRepository.getAllTech().stream()
                .map(AllTechDTO::new)
                .toList();
    }
}