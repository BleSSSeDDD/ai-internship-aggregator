package backend.service;

import backend.entity.CompanyEntity;
import backend.entity.InternshipEntity;
import backend.mapper.InternshipMapper;
import backend.repository.InternshipRepository;
import com.aggregator.internship.CompanyInternship;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class InternshipServiceTest {
    private final InternshipRepository repository = mock(InternshipRepository.class);
    private final CompanyService companies = mock(CompanyService.class);
    private final InternshipService service = new InternshipService(repository, companies, mock(InternshipMapper.class));

    private CompanyInternship internship(String company, String position) {
        return CompanyInternship.newBuilder()
                .setCompanyName(company)
                .setPositionName(position)
                .setSourceUrl("https://example.test/" + position)
                .build();
    }

    @Test
    void skipsDuplicatesWithinBatchAndKeepsDifferentPositions() {
        CompanyEntity company = new CompanyEntity();
        when(companies.findOrCreateCompany(any())).thenReturn(company);
        when(repository.saveAll(anyList())).thenAnswer(call -> call.getArgument(0));

        var jobs = service.saveBatch(List.of(
                internship("Acme", "Go"),
                internship("ACME", "Go"),
                internship("Acme", "QA")
        ));

        assertEquals(List.of("Go", "QA"), jobs.stream().map(InternshipEntity::getPositionName).toList());
        assertEquals("https://example.test/Go", jobs.get(0).getSourceUrl());
        assertEquals("https://example.test/QA", jobs.get(1).getSourceUrl());
        verify(companies, times(1)).findOrCreateCompany(any());
        verify(repository, times(1)).findByCompanyAndPositionName(company, "Go");
    }

    @Test
    void reusesExistingPositionOnRedelivery() {
        CompanyEntity company = new CompanyEntity();
        InternshipEntity saved = new InternshipEntity();
        when(companies.findOrCreateCompany(any())).thenReturn(company);
        when(repository.findByCompanyAndPositionName(company, "Go")).thenReturn(Optional.of(saved));
        when(repository.saveAll(anyList())).thenAnswer(call -> call.getArgument(0));

        var jobs = service.saveBatch(List.of(internship("Acme", "Go")));
        assertSame(saved, jobs.getFirst());
        assertEquals("https://example.test/Go", saved.getSourceUrl());
    }
}
